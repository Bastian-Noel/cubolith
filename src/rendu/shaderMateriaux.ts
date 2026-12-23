/**
 * Fabrique le shader des cubes avec les matériaux demandés. Sans matériau, le shader de la glace n'est pas touché : l'image reste celle d'origine.
 *
 * On part du shader de la glace et on y branche la forme, la cassure et la couleur de chaque matériau.
 */
import * as THREE from 'three';
import type { Materiau } from '../materiaux/Materiaux';
import surface from '../materiaux/surface.glsl';
import { SHADERS } from './shaders';

function brancher(texte: string, avant: string, apres: string): string {
  if (texte.split(avant).length !== 2) throw new Error(`shader des cubes : repère introuvable « ${avant.slice(0, 40)} »`);
  return texte.replace(avant, () => apres);
}
const reel = (x: number) => (Number.isInteger(x) ? x + '.' : String(x));

/* La fin du shader : la même marche que la glace, mais seulement pour ce qui laisse passer la lumière. Un matériau opaque s'arrête à la surface. */
const COULEUR_FINALE = /* glsl */ `
  vec3 n = grad(p);
  Surface s = lire(p, n, rd);
  int k = materiauEn(p);
  vec4 o;
  if (FORME[k].z > .5) {
    vec3 r = refract(rd, n, 1. / 1.24), q = p - n * .012;
    float T = .03;
    for (int i = 0; i < 7; i++) {
      if (i >= nB) break;
      float m = -map(q + r * T);
      if (m < .006) break;
      T += max(m, .025) * 1.25;
    }
    vec3 n2 = grad(q + r * T), r2 = refract(r, -n2, 1.24);
    if (dot(r2, r2) < .1) r2 = reflect(r, -n2);
    s.T = T;
    s.wn2 = rot(vQ, n2);
    s.dv = (viewMatrix * vec4(rot(vQ, r2), 0.)).xy * .2;
    if (k == 0) {
      gPixel = length(p - vRo) * .39 / uRes.y;
      float a;
      o.rgb = glace(p, rd, n, q, r, T, side, s.w, s.wn, s.wv, n2, rot(vQ, n2), rot(vQ, r2), vH.w, 2.25, vM.y, vX.z * .35,
                    vM.w, a);
      o.rgb = teinte(o.rgb, vX.w > 0. ? uTp : uTn, abs(vX.w) * .86);
      a = mix(a, 1., abs(vX.w) * .5);
      if (vK.w > 0.) {
        o.rgb = teinte(o.rgb, vK.rgb, vK.w * .86);
        a = mix(a, 1., vK.w * .5);
      }
      o.a = a;
    }
  }
  if (k > 0) o = matiere(k, s);
  gl_FragColor = vec4(min(o.rgb + (hash(vec3(gl_FragCoord.xy, 1.)) - .5) * .015, 1.), o.a);
  profondeur(s.w);
  }`;

export function shaderCubes(materiaux: Materiau[]): { vert: string; frag: string } {
  if (!materiaux.length) return SHADERS.cube;
  const n = materiaux.length + 1,
    // relief, arrondi, transparent, coin ébréché : la glace d'abord
    formes = [
      'vec4(1.,.11,1.,1.)',
      ...materiaux.map(m => `vec4(${reel(m.relief ?? 0.1)},${reel(m.arrondi ?? 0.05)},${m.transparent ? '1.' : '0.'},0.)`),
    ],
    // grain de la cassure et sa profondeur : la glace garde la sienne
    cassures = [
      'vec4(0.)',
      ...materiaux.map(m => (m.cassure ? `vec4(${[...m.cassure.grain, m.cassure.force].map(reel).join()})` : 'vec4(0.)')),
    ],
    couleurs = ['vec3(1.)', ...materiaux.map(m => `vec3(${new THREE.Color(m.couleur).toArray().map(reel).join()})`)],
    fonctions = materiaux.map((m, i) => `vec4 matiere${i + 1}(Surface s){${m.glsl}}`).join('\n'),
    choix = materiaux.map((_, i) => `if(k==${i + 1})return matiere${i + 1}(s);`).join('');

  const outils = /* glsl */ `
    const vec4 FORME[${n}] = vec4[${n}](${formes.join()});
    const vec3 COULEUR[${n}] = vec3[${n}](${couleurs.join()});
    const vec4 CASSURE[${n}] = vec4[${n}](${cassures.join()});
    float gRelief = 1., gEclat = 1.;
    vec4 gCasse = vec4(0.);
    ${surface}
    ${fonctions}
    float rupture(vec3 p) {
      return gCasse.w > 0. ? (noise(p * gCasse.xyz + vH.w * 61.) - .5) * gCasse.w : 0.;
    }
    /* la forme : arêtes plus ou moins vives, surface plus ou moins lisse */
    void former() {
      vec4 f = mix(FORME[int(vZ.x + .5)], FORME[int(vZ.y + .5)], vZ.z);
      gRelief = f.x;
      rr = mix(f.y, .49 * min(1., vX.x), vX.z);
      gCasse = CASSURE[int(vZ.x + .5)];
      if (f.w < .5) b3.w = -1.;
    }
    /* la couleur du matériau k */
    vec4 matiere(int k, Surface s) {
      s.albedo = mix(COULEUR[k], vK.rgb, vK.w);
      s.albedo = mix(s.albedo, vX.w > 0. ? uTp : uTn, abs(vX.w));
      ${choix}
      return vec4(0.);
    }
    /* le matériau en ce point : pendant un passage, le nouveau gagne la surface par taches */
    int materiauEn(vec3 p) {
      int a = int(vZ.x + .5), b = int(vZ.y + .5);
      if (a == b || vZ.z <= 0.) return a;
      return fbm(p * 3. + vH.w * 7.) < vZ.z * 1.3 - .15 ? b : a;
    }
    Surface lire(vec3 p, vec3 n, vec3 rd) {
      Surface s;
      s.p = p;
      s.n = n;
      s.w = rot(vQ, (p - vC.xyz) * vT.w) + vT.xyz;
      s.wn = rot(vQ, n);
      s.bombe = rot(vQ, p / vec3(1., max(vX.x, 1.), 1.));
      s.wv = rot(vQ, -rd);
      s.albedo = vec3(1.);
      s.chaud = vM.y;
      s.fonte = vX.z;
      s.givre = vM.w;
      s.graine = vH.w;
      s.coupe = vM.x > 0. ? smoothstep(.03, .006, abs(gF)) : 0.;
      if (vM.z > .004) s.coupe = max(s.coupe, smoothstep(.03, .006, abs(gEclat)) * smoothstep(0., .3, vM.z));
      vec3 d = vec3(.5, .5 * vX.x, .5) - abs(p);
      float petit = min(d.x, min(d.y, d.z)), grand = max(d.x, max(d.y, d.z));
      s.arete = max(d.x + d.y + d.z - petit - grand - .034, 0.);
      s.T = 0.;
      s.wn2 = -s.wn;
      s.uv = gl_FragCoord.xy / uRes;
      s.dv = vec2(0.);
      return s;
    }`;
  let f = SHADERS.cube.frag;
  f = brancher(f, 'varying vec3 vP;', 'float gPixel=.002;flat varying vec4 vZ;varying vec3 vP;');
  f = brancher(f, 'bool entier=false;', 'bool entier=false;' + outils);
  f = brancher(f, '(1.-vX.z*.4);', '(1.-vX.z*.4)*gRelief;');
  // la rupture : les mêmes aspérités sur le cube et sur ses fragments, qui s'emboîtent donc toujours
  f = brancher(f, 'float e=n*.07+m*.03,k=', 'float e=n*.07+m*.03+rupture(p),k=');
  f = brancher(f, 'c.w+n*.07+m*.03;', 'c.w+n*.07+m*.03+rupture(p);');
  // les éclats : on retient la distance aux plans de taille, pour savoir ce qui est de la matière fraîche
  f = brancher(
    f,
    'for(int k=0;k<5;k++)d=smax(d,dot(p,pl[k].xyz)-pl[k].w+m*.01,.03);',
    '{gEclat=-9.;float u=rupture(p)*.6;for(int k=0;k<5;k++){float c=dot(p,pl[k].xyz)-pl[k].w+m*.01+u;gEclat=max(gEclat,c);d=smax(d,c,.03);}}',
  );
  f = brancher(f, 't+=d*.92;', 't+=d*(gCasse.w>0.&&(vM.x>0.||vM.z>.004)?.68:.92);'); // une surface rugueuse demande des pas plus courts
  f = brancher(f, 'if(d>.012)discard;', 'if(d>(gCasse.w>0.&&vM.z>.004?.0045:.012))discard;'); // un rayon qui frôle un éclat ne laisse pas de trait
  f = brancher(f, 'gSY=vX.x;', 'gSY=vX.x;former();');
  f = brancher(f, 'aa=fwidth(f)', 'aa=gPixel*224.'); // pas de dérivée d'écran dans une branche : on part de la taille d'un pixel dans le cube
  f = f.slice(0, f.indexOf('vec3 n=grad(p),r=refract')) + COULEUR_FINALE;
  let v = SHADERS.cube.vert;
  v = brancher(v, 'attribute vec4 aT,', 'attribute vec4 aZ;flat varying vec4 vZ;attribute vec4 aT,');
  v = brancher(v, 'vK=aK;', 'vK=aK;vZ=aZ;');
  return { vert: v, frag: f };
}
