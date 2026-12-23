/**
 * Les matériaux des cubes. La glace est le matériau de base ; les autres remplacent sa couleur et sa lumière.
 *
 *   { type:'colonnes', valeurs:[3, 5, 2], materiau:'bois' }              toute la page
 *   groupes:[{ matrice:'###/###', materiau:'metal', couleur:'#c33' }]    un groupe, avec sa couleur
 *   colorier:[{ cubes:[0, 10], materiau:'verre' }]                       une plage de cubes
 *   h.materiau('marbre', { glsl:'…', couleur:'#eee' })                   le tien (voir surface.glsl pour ce que `s` contient)
 *
 * Tout ce qu'un cube de glace sait faire marche avec eux : se casser, fondre, chauffer, givrer, passer d'un matériau à l'autre.
 */
import { suggestion } from '../outils/messages';

export interface Materiau {
  /** corps GLSL de `vec4 f(Surface s)` : rend la couleur et l'opacité */ glsl: string;
  /** couleur d'un cube qui n'en a pas */ couleur: string;
  /** irrégularité de la surface : 0 lisse, 1 comme la glace */ relief?: number;
  /** rayon des arêtes (.05) ; la glace est à .11 */ arrondi?: number;
  /** la cassure : grain (taille des aspérités selon x, y, z ; grand = fin) et leur profondeur. Sans elle : lisse, comme la glace */ cassure?: {
    grain: [number, number, number];
    force: number;
  };
  /** on voit à travers : la lib calcule l'épaisseur et la déviation du fond (plus lent) */ transparent?: boolean;
}

/**
 * Un métal : il reflète le studio, teinté par sa couleur. `relief` : GLSL qui donne `vec3 b` (la normale déviée) et `float usure` (0 à 1).
 * La cassure est un métal arraché : grenu, mat et plus clair.
 */
const metal = (relief: string) => /* glsl */ `
  vec3 b;
  float usure = 0.;
  ${relief}
  vec3 n = normalize(s.wn + s.bombe * .55 + b), r = reflect(-s.wv, n), e = studio(r);
  float F = fresnel(s, 4.);
  vec3 c = mix(s.albedo * mix(s.albedo, vec3(1.), .35) * .62, s.albedo * 1.08, smoothstep(.25, .88, e.g)) +
           max(e - .95, 0.) * mix(s.albedo, vec3(1.), .5) * .85;
  c = mix(c, e, F * .4);
  c += s.albedo * .20 * smoothstep(.05, .015, s.arete) * (1. - s.coupe);
  vec3 z = s.p * 15. + s.graine * 9.;
  float g = noise(z) * .7 + noise(z * 2.6) * .3;
  vec3 dg = vec3(g, noise(z + 4.), noise(z + 8.)) - .5;
  c = mix(c, s.albedo * (.74 + .30 * g) * (jour(normalize(s.wn + dg * .7)) + .16), s.coupe * .85);
  float k = s.chaud * (1.15 - .35 * smoothstep(0., .3, s.arete));
  c = mix(c, incandescence(k) + c * .12, smoothstep(.05, .5, k));
  return vec4(givrer(s, c), 1.);`;

/** Le bord d'une brûlure qui avance avec la chaleur : `brule` (0 à 1) et sa ligne de braise. */
const brulure = (echelle: string) => /* glsl */ `
  float brule = smoothstep(-.02, .28, s.chaud * 1.05 - .05 - noise(s.p * ${echelle} + s.graine * 9.) * .95) *
                step(.001, s.chaud);
  c = mix(c, vec3(.075, .058, .05) * (.7 + .6 * noise(s.p * 30.)), brule);
  c += vec3(1., .40, .09) * brule * (1. - brule) * 3.2 * (.6 + .4 * noise(s.p * 14. + uTime * .6));`;

export const MATERIAUX: Record<string, Materiau> = {
  /* Verre épais : la tranche verte, les parois du fond visibles à travers, des ondes dans la cassure. */
  verre: {
    couleur: '#d3f0e6',
    relief: 0.04,
    arrondi: 0.05,
    transparent: true,
    glsl: /* glsl */ `
      float F = fresnel(s, 3.), k = 1. - exp(-s.T * 1.3), b = smoothstep(.07, .0, s.arete);
      vec3 v = mix(vec3(1.), s.albedo, .4 + .6 * k), c = fond(s.uv + s.dv * 1.6) * v;
      vec3 dedans = studio(reflect(-s.wv, s.wn2));
      c = mix(c, dedans * v, .34);
      c = mix(c, uInk, nombre(s.uv + s.dv) * .6);
      c = mix(c, s.albedo * mix(vec3(.36, .66, .60), vec3(.75, 1., .95), smoothstep(.2, .9, s.wn2.y * .5 + .5)), b * .5);
      float onde = .5 + .5 * sin(length(s.p - vec3(.5, .5, .5)) * 34. + noise(s.p * 5.) * 6.);
      c = mix(c, mix(s.albedo * .88, vec3(1.), onde * onde), s.coupe * .38);
      vec3 r = studio(reflect(-s.wv, normalize(s.wn + s.bombe * .35)));
      c = mix(c, r, F * .6 + .05);
      c += max(r - .9, 0.) * 1.1;
      c = mix(c, incandescence(s.chaud), smoothstep(.15, 1., s.chaud) * .7);
      return vec4(
          givrer(s, c),
          clamp(.56 + k * .22 + F * .4 + b * .3 + s.coupe * .25 + s.givre * .3 + s.chaud * .3 + max(r.g - .85, 0.), 0., 1.));`,
  },
  /* Gelée : plus claire là où elle est mince, la lumière la traverse. Elle se coupe net, sans grain. */
  gelee: {
    couleur: '#ff4f86',
    relief: 0.3,
    arrondi: 0.2,
    transparent: true,
    glsl: /* glsl */ `
      float k = 1. - exp(-s.T * 1.9), F = fresnel(s, 2.4);
      vec3 clair = mix(s.albedo, vec3(1.), .42), c = mix(fond(s.uv + s.dv) * clair, clair, .45);
      c = mix(c, s.albedo * (.70 + .34 * jour(s.wn)), k);
      c += clair * .34 * pow(clamp(dot(s.wn2, LAMPE1) * -.5 + .5, 0., 1.), 3.) * (1. - k * .5);
      float bulle = smoothstep(.80, .84, noise(s.p * 15. + s.wv * 1.4 + s.graine * 40.));
      c = mix(c, clair, bulle * .5);
      c = mix(c, clair, F * .55 + s.coupe * .18);
      vec3 r = ciel(reflect(-s.wv, normalize(s.wn + s.bombe * .2)), .04);
      c += max(r - .72, 0.) * 1.1;
      c = mix(c, incandescence(s.chaud), s.chaud * .6);
      return vec4(givrer(s, c), clamp(.76 + k * .24 + F * .2, 0., 1.));`,
  },
  /* Acier brossé : de fines rayures dans un seul sens. */
  metal: {
    couleur: '#cfd6de',
    relief: 0.02,
    arrondi: 0.04,
    cassure: { grain: [9, 9, 9], force: 0.05 },
    glsl: metal(/* glsl */ `
      float ray = noise(s.p * vec3(1.1, 90., 90.) + s.graine * 30.) * .5 + noise(s.p * vec3(.5, 34., 34.) + 7.) * .5 - .5;
      b = ray * vec3(.05, .15, .05);`),
  },
  /* Or martelé : de petites cuvettes, chacune avec son reflet. */
  or: {
    couleur: '#ffc53d',
    relief: 0.12,
    arrondi: 0.075,
    cassure: { grain: [6, 6, 6], force: 0.05 },
    glsl: metal(/* glsl */ `
      vec3 q = s.p * 6.5 + s.graine * 17.;
      b = (vec3(noise(q), noise(q + 5.2), noise(q + 9.7)) - .5) * .55;`),
  },
  /* Cuivre : poli sur les arêtes, vert-de-gris dans les creux. */
  cuivre: {
    couleur: '#e8895a',
    relief: 0.06,
    arrondi: 0.05,
    cassure: { grain: [9, 9, 9], force: 0.05 },
    glsl: metal(/* glsl */ `
      vec3 q = s.p * 3. + s.graine * 13.;
      b = (vec3(noise(q * 2.), noise(q * 2. + 5.), noise(q * 2. + 9.)) - .5) * .22;
      usure = smoothstep(.50, .66, fbm(q) + .10 * noise(s.p * 26.) - .10 * smoothstep(.09, 0., s.arete)) * (1. - s.coupe) *
              (1. - s.chaud);`).replace(
      'return vec4',
      'c=mix(c,mix(vec3(.25,.56,.49),vec3(.50,.76,.67),noise(s.p*13.))*(jour(s.wn)+.08),usure*.8);return vec4',
    ),
  },
  /* Bois : des cernes autour d'un cœur, coupés en bout sur les côtés. Il casse en échardes, dans le sens du fil. */
  bois: {
    couleur: '#d9a066',
    relief: 0.05,
    arrondi: 0.035,
    cassure: { grain: [1.6, 15, 15], force: 0.17 },
    glsl: /* glsl */ `
      float g = s.graine;
      vec2 coeur = vec2(.62 + g * .3, -.42 + g * .25),
           v = vec2(noise(s.p * vec3(.7, 1.5, 1.5) + g * 17.), noise(s.p * vec3(.7, 1.5, 1.5) + g * 17. + 9.)) - .5;
      float d = length(s.p.yz + coeur + v * .22) * (9. + g * 3.), a = fract(d),
            cerne = smoothstep(0., .75, a) * smoothstep(1., .90, a), bout = smoothstep(.6, .9, abs(s.n.x));
      float fibre = noise(vec3(s.p.x * 3., s.p.yz * 85.) + g * 31.),
            pore = smoothstep(.70, .86, noise(vec3(s.p.x * 5., s.p.yz * 46.) + g * 11.));
      vec3 sombre = s.albedo * vec3(.62, .49, .40), c = mix(s.albedo * 1.05, sombre, cerne * (.55 + .25 * bout));
      c *= .90 + .18 * fibre;
      c = mix(c, sombre * .8, pore * .35 * (1. - bout));
      vec3 vif = mix(s.albedo * .80, mix(s.albedo, vec3(1., .93, .80), .45), fibre * fibre * 1.3);
      c = mix(c, vif, s.coupe * .85);
      c *= jour(normalize(s.wn + (fibre - .5) * mix(.06, .7, s.coupe))) + .10;
      c = vernis(s, c, .42, .24 * (1. - s.coupe));
      ${brulure('4.')}
      return vec4(givrer(s, c), 1.);`,
  },
  /* Pierre : grain fin, une veine de quartz, et une cassure rugueuse plus claire. */
  pierre: {
    couleur: '#aaa49a',
    relief: 0.7,
    arrondi: 0.05,
    cassure: { grain: [8, 8, 8], force: 0.13 },
    glsl: /* glsl */ `
      vec3 q = s.p + s.graine * 23.;
      float g = fbm(q * 3.2), m = noise(q * 17.), t = noise(q * 38.);
      vec3 c = s.albedo * (.66 + .56 * g) * (.90 + .20 * t);
      c = mix(c, s.albedo * vec3(.50, .50, .54), smoothstep(.66, .84, m) * .55);
      float veine = abs(noise(q * 1.5 + g * .9) - .5);
      c = mix(c, mix(s.albedo, vec3(1.), .72), smoothstep(.030, .008, veine) * .8);
      c = mix(c, mix(s.albedo, vec3(1.), .22) * (.80 + .34 * t), s.coupe * .65);
      c *= jour(normalize(s.wn + (vec3(m, noise(q * 17. + 4.), noise(q * 17. + 8.)) - .5) * mix(.5, .95, s.coupe))) + .06;
      float fente = smoothstep(.07, .0, abs(noise(q * 3.1 + 40.) - .5));
      c = mix(c, incandescence(s.chaud * .9), fente * smoothstep(.05, .6, s.chaud) + smoothstep(.6, 1., s.chaud) * .45);
      c = mix(c, c * .6, s.fonte * .6);
      return vec4(givrer(s, c), 1.);`,
  },
  /* Porcelaine : émail blanc et double filet bleu. Dessous, le biscuit : mat, crème, bordé d'une ligne d'émail. */
  porcelaine: {
    couleur: '#fbf9f4',
    relief: 0.03,
    arrondi: 0.08,
    cassure: { grain: [10, 10, 10], force: 0.03 },
    glsl: /* glsl */ `
      float j = jour(s.wn),
            filet = smoothstep(.016, .009, abs(s.arete - .105)) + smoothstep(.007, .002, abs(s.arete - .145)) * .8;
      vec3 c = s.albedo * mix(vec3(.80, .85, .93), vec3(1.05), smoothstep(.45, 1., j));
      c = mix(c, vec3(.10, .22, .58) * (.55 + .6 * j), filet * (.80 + .2 * noise(s.p * 24.)));
      c = vernis(s, c, .02, .95);
      float g = noise(s.p * 55.);
      vec3 biscuit = mix(s.albedo, vec3(.93, .84, .71), .75) * (j + .06) * (.88 + .18 * g);
      c = mix(c, biscuit, smoothstep(.35, .9, s.coupe));
      c *= 1. - .30 * s.coupe * (1. - s.coupe) * 4.;
      c = mix(c, incandescence(s.chaud * .8), smoothstep(.2, 1., s.chaud) * .75);
      return vec4(givrer(s, c), 1.);`,
  },
  /* Plastique : teinté dans la masse, lustré. Il blanchit là où il casse. */
  plastique: {
    couleur: '#ff5a2e',
    relief: 0,
    arrondi: 0.07,
    cassure: { grain: [3, 3, 3], force: 0.05 },
    glsl: /* glsl */ `
      float j = jour(s.wn), F = fresnel(s, 2.2);
      vec3 c = mix(s.albedo * s.albedo * .72, s.albedo * 1.06, smoothstep(.38, .98, j));
      c += s.albedo * .16 * F;
      c = vernis(s, c, .10, .62 * (1. - s.coupe * .8));
      c += mix(s.albedo, vec3(1.), .55) * .16 * smoothstep(.045, .01, s.arete) * (1. - s.coupe);
      float strie = .5 + .5 * sin(dot(s.p, vec3(46., 31., 17.)) + noise(s.p * 4.) * 4.);
      c = mix(c, mix(s.albedo, vec3(1.), .42 + .16 * strie) * (j + .10), s.coupe * .7);
      c = mix(c, incandescence(s.chaud * .8), smoothstep(.2, 1., s.chaud) * .75);
      return vec4(givrer(s, c), 1.);`,
  },
  /* Carton : kraft et ruban adhésif. Les côtés et la cassure montrent les cannelures. */
  carton: {
    couleur: '#cc9f6e',
    relief: 0.02,
    arrondi: 0.012,
    cassure: { grain: [5, 12, 5], force: 0.09 },
    glsl: /* glsl */ `
      vec3 q = s.p + s.graine * 11.;
      float f = noise(q * vec3(16., 70., 70.)) * .6 + noise(q * vec3(34., 110., 34.)) * .4, j = jour(s.wn);
      vec3 c = s.albedo * (.86 + .24 * f);
      c = mix(c, s.albedo * .62, smoothstep(.79, .86, noise(q * vec3(24., 34., 24.))) * .35);
      float ruban = smoothstep(.115, .108, abs(s.p.z)) * smoothstep(.6, .9, s.n.y) * (1. - s.coupe);
      c = mix(c, mix(s.albedo, vec3(.96, .84, .62), .55), ruban * .75);
      float chant = max(smoothstep(.75, .95, abs(s.n.x)), s.coupe), u = fract(s.p.z * 7. + .5) - .5,
            o = .30 * sin(s.p.y * 62. + floor(s.p.z * 7. + .5) * 2.1);
      float pli = max(smoothstep(.15, .07, abs(u - o)), smoothstep(.37, .45, abs(u)));
      c = mix(c, mix(s.albedo * .34, s.albedo * 1.08, pli), chant * .9);
      c *= 1. - .15 * smoothstep(.022, 0., s.arete) * (1. - chant);
      c *= j + .12;
      c += max(ciel(reflect(-s.wv, normalize(s.wn + s.bombe * .5)), .3) - .6, 0.) * ruban * .35;
      ${brulure('5.')}
      return vec4(givrer(s, c), 1.);`,
  },
  /* Neige : douce, bleue à l'ombre, quelques cristaux qui brillent. Elle s'effrite. */
  neige: {
    couleur: '#f7fbff',
    relief: 1.25,
    arrondi: 0.16,
    cassure: { grain: [11, 11, 11], force: 0.13 },
    glsl: /* glsl */ `
      float g = fbm(s.p * 9. + s.graine * 31.), m = noise(s.p * 30.),
            j = jour(normalize(s.wn + (g - .5) * .55 + (m - .5) * (.18 + .5 * s.coupe)));
      vec3 ombre = mix(uBgB, vec3(.58, .71, .93), .6),
           c = mix(ombre * s.albedo, s.albedo, smoothstep(.40, .96, j - s.coupe * .10));
      vec3 cel = floor(s.p * 70.);
      float e = hash(cel + floor(s.graine * 99.)),
            b = step(.980, e) *
                pow(max(dot(normalize(vec3(hash(cel + 3.), hash(cel + 7.), hash(cel + 11.)) - .5), normalize(s.wv + LAMPE1)),
                        0.),
                    6.);
      c += b * 1.5;
      c = mix(c, vec3(1., .72, .60), s.chaud * .55);
      c = mix(c, ombre, s.fonte * .35);
      return vec4(min(c, 1.), 1.);`,
  },
  /* Braise : une croûte de cendre, le feu dans les fentes et au cœur de la cassure. */
  braise: {
    couleur: '#2c2522',
    relief: 0.7,
    arrondi: 0.07,
    cassure: { grain: [7, 7, 7], force: 0.11 },
    glsl: /* glsl */ `
      vec3 q = s.p + s.graine * 19.;
      float v = noise(q * 2.6) * 1.1, a = abs(noise(q * 3.3 + v) - .5), b = abs(noise(q * 7.5 + v + 7.) - .5);
      float feu = max(exp(-a * 46.), exp(-b * 70.) * .55) + exp(-a * 11.) * .24,
            vie = .72 + .18 * sin(uTime * .9 + s.graine * 40.) + .30 * (noise(q * 2. + uTime * .25) - .5);
      float k = clamp(feu * (vie + s.chaud * .6) + s.coupe * (.40 + .45 * noise(q * 9.)) * vie + s.chaud * .35, 0., 1.),
            g = noise(q * 30.);
      vec3 c = s.albedo * (.7 + .9 * fbm(q * 8.)) * (jour(normalize(s.wn + (g - .5) * .6)) + .05);
      c = mix(c, vec3(.55, .52, .50) * jour(s.wn),
              smoothstep(.55, .80, fbm(q * 5. + 2.) + .2 * max(s.wn.y, 0.)) * .6 * (1. - k));
      c = mix(c, incandescence(k), smoothstep(.10, .55, k));
      return vec4(givrer(s, c), 1.);`,
  },
  /* Néon : des arêtes de lumière sur un verre fumé, avec une trame. La cassure s'allume. */
  neon: {
    couleur: '#2ff0ff',
    relief: 0,
    arrondi: 0.05,
    cassure: { grain: [3, 3, 3], force: 0.03 },
    glsl: /* glsl */ `
      float e = smoothstep(.060, .022, s.arete), coeur = smoothstep(.028, .0, s.arete), h = exp(-s.arete * 9.) * .55,
            F = fresnel(s, 2.5);
      vec3 t = mix(s.albedo, vec3(1., .35, .12), s.chaud);
      vec3 u = abs(fract(s.p * 6. + .5) - .5) / 6., plat = step(abs(s.n), vec3(.6));
      float trame = max(max(smoothstep(.007, .002, u.x) * plat.x, smoothstep(.007, .002, u.y) * plat.y),
                        smoothstep(.007, .002, u.z) * plat.z);
      float pouls = .86 + .14 * sin(uTime * 1.7 + s.graine * 30.);
      vec3 c = mix(vec3(.025, .035, .07), t * .16, .5) + t * (h * pouls + F * .20 + trame * (.12 + h * .6) * (1. - s.coupe));
      c += max(ciel(reflect(-s.wv, normalize(s.wn + s.bombe * .5)), .08) - .7, 0.) * .35;
      c = mix(c, t, e);
      c = mix(c, mix(t, vec3(1.), .85), coeur);
      float lisere = s.coupe * (1. - s.coupe) * 4.;
      c = mix(c, t * (.42 + .35 * noise(s.p * 12. + uTime * .5)), s.coupe * .8);
      c = mix(c, mix(t, vec3(1.), .6), lisere);
      return vec4(min(c, 1.), 1.);`,
  },
};

/** Les matériaux d'une scène : ceux de la lib, plus les siens. */
export class CatalogueMateriaux {
  private propres = new Map<string, Materiau>();
  /** ceux que les pages utilisent, dans l'ordre du shader (la glace, numéro 0, n'y est pas) */ readonly utilises: string[] = [];

  ajouter(nom: string, m: Materiau): void {
    if (typeof m?.glsl !== 'string' || !/return\s+vec4/.test(m.glsl))
      throw new Error(`matériau « ${nom} » : il faut { glsl:'… return vec4(couleur, opacite);', couleur:'#…' }`);
    if (!/^#[0-9a-f]{6}$/i.test(m.couleur ?? '')) throw new Error(`matériau « ${nom} » : couleur doit s'écrire '#rrggbb'`);
    if (nom === 'glace' || this.utilises.includes(nom)) throw new Error(`matériau « ${nom} » : ce nom est déjà utilisé`);
    this.propres.set(nom, m);
  }
  trouver(nom: string): Materiau | undefined {
    return this.propres.get(nom) ?? MATERIAUX[nom];
  }
  noms(): string[] {
    return ['glace', ...new Set([...Object.keys(MATERIAUX), ...this.propres.keys()])];
  }
  /** Le numéro d'un matériau dans le shader. Le premier usage l'ajoute. */
  numero(nom: string): number {
    if (nom === 'glace') return 0;
    const k = this.utilises.indexOf(nom);
    if (k >= 0) return k + 1;
    if (!this.trouver(nom)) throw new Error(`matériau « ${nom} » inconnu. ${suggestion(String(nom), this.noms())}`);
    return this.utilises.push(nom);
  }
}
