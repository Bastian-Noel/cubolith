/* Fond : une carte en relief dont la glace est le sommet. Chaque courbe de niveau est redessinée sans arrêt par sa propre pointe.
Les réglages FOND_… sont posés à la compilation (voir reglages.ts) ; voici leurs valeurs par défaut. */
#ifndef FOND_NOMBRE
#define FOND_NOMBRE 30.
#endif
#ifndef FOND_EPAISSEUR
#define FOND_EPAISSEUR 1.
#endif
#ifndef FOND_OPACITE
#define FOND_OPACITE 1.
#endif
#ifndef FOND_VITESSE
#define FOND_VITESSE 1.
#endif
#ifndef FOND_TIRETS
#define FOND_TIRETS 1.
#endif
#ifndef FOND_CROIX
#define FOND_CROIX 1.
#endif
vec4 relief(vec2 uv) {
  vec2 z = vec2(textureSize(uH, 0)), q = uv * z - .5, f = fract(q);
  ivec2 i = ivec2(floor(q)), m = ivec2(z) - 1; // x : altitude, yz : pente, w : visibilité
#define TX(a, b) texelFetch(uH, clamp(i + ivec2(a, b), ivec2(0), m), 0)
  return mix(mix(TX(0, 0), TX(1, 0), f.x), mix(TX(0, 1), TX(1, 1), f.x), f.y);
}
vec4 gH;
float gB;
uniform vec3 uPV, uOeil, uDr, uDa;
uniform vec2 uGl;
uniform mat4 uInv;
uniform vec4 uCarte, uIle;
uniform float uMont;
float gChaud = 0., gFroid = 0.,
      gJour = 0.; // carte des jours de gel : part, courbes de référence, sûres, possibles · île : centre, rayons
uniform highp sampler2D uVille;
uniform vec3 uZone;
vec3 gZone = vec3(0.);
vec4 champ(vec2 p) {
  p /= uIle.x;
  vec2 q = (clamp(p, -1.24, 1.24) / 2.5 + .5) * 160. - .5, f = fract(q);
  ivec2 i = ivec2(floor(q));
  const ivec2 o = ivec2(0, 1); // x : jour (0 au cœur, 1 à la limite de la commune), yz : pente
  vec4 c = mix(mix(texelFetch(uVille, i, 0), texelFetch(uVille, i + o.yx, 0), f.x),
               mix(texelFetch(uVille, i + o.xy, 0), texelFetch(uVille, i + o.yy, 0), f.x), f.y);
  c.x += length(max(abs(p) - 1.24, 0.)) * 1.3;
  return c;
}
float ile(vec2 p) {
  return champ(p).x;
}
float ileEcran(vec2 p) {
  vec4 w = uInv * vec4(p * vec2(uRes.y / uRes.x, 1.) * 2., 1., 1.);
  vec3 d = normalize(w.xyz / w.w - uOeil);
  return min(ile(uOeil.xz + d.xz * (uIle.z - uOeil.y) / min(d.y, -.05)), 2.4);
}
vec2 sol(vec2 uv) {
  vec2 s = (uv - uC) * vec2(uRes.x / uRes.y, 1.); // position sur le terrain : à plat, ou couchée sur l'eau
  if (uPV.x < 1.) {
    vec4 w = uInv * vec4(uv * 2. - 1., 1., 1.);
    vec3 rd = normalize(w.xyz / w.w - uOeil), P = uOeil + rd * (uPV.z - uOeil.y) / min(rd.y, -.02);
    s = mix(vec2(dot(P, uDr), dot(P, uDa)) / uPV.y, s, uPV.x);
  }
  return s + uGl;
}
float tiret(float c) {
  c = fract(c / 30.) * 30.;
  return smoothstep(0., 1., c) * smoothstep(16., 15., c) + smoothstep(21., 22., c) * smoothstep(25., 24., c);
} // long, court, long, court
float croix(vec2 uv) {
  vec2 s = sol(uv), px = vec2(1. / uRes.y);
  if (uPV.x < 1.) px = vec2(length(sol(uv + vec2(1. / uRes.x, 0.)) - s), length(sol(uv + vec2(0., 1. / uRes.y)) - s));
  vec2 g = s / .31, c = floor(g);
  vec3 k = vec3(c + 100., 5.);
  if (hash(k) < .3) return 0.;
  vec2 v = abs(g - c - .5 - (vec2(hash(k + 3.), hash(k + 9.)) - .5) * .6) * .31,
       t = 1. - smoothstep(px * uDpr * .35, px * uDpr * 1.25, v), b = 1. - smoothstep(vec2(.0085), .0085 + px, v);
  return max(t.x * b.y, t.y * b.x);
}
#ifdef FOND_MOTIF
/* Un autre motif que les courbes : p : place sur le terrain, h : altitude (0 à 1 environ), px : taille d'un pixel. */
float grille(vec2 p, float px) {
  vec2 d = abs(fract(p * FOND_NOMBRE) - .5) / FOND_NOMBRE;
  return smoothstep(px * uDpr * FOND_EPAISSEUR, 0., .5 / FOND_NOMBRE - max(d.x, d.y));
}
float points(vec2 p, float h, float px) {
  vec2 d = (fract(p * FOND_NOMBRE) - .5) / FOND_NOMBRE;
  float r = .34 * clamp(h * 1.5 - .1, .08, 1.) / FOND_NOMBRE * FOND_EPAISSEUR;
  return smoothstep(r + px, r - px, length(d));
}
float hachures(vec2 p, float h, float px) {
  float d = abs(fract((p.x + p.y) * .7071 * FOND_NOMBRE) - .5) / FOND_NOMBRE, r = .42 * clamp(h * 1.6 - .25, .04, 1.) / FOND_NOMBRE;
  return smoothstep(r + px, r - px, d / FOND_EPAISSEUR);
}
float motif(vec2 uv) {
  gH = relief(uv);
  gB = gH.x;
  gChaud = gFroid = 0.;
  vec2 p = sol(uv);
  float h = gH.x, px = 1. / uRes.y, m = clamp(FOND_MOTIF, 0., 1.);
  vec2 k = abs(uv - uTxt.xy) - uTxt.zw;
  return m * .34 * FOND_OPACITE * smoothstep(0., 1., uTrace) * mix(.16, 1., smoothstep(-.005, .045, max(k.x, k.y))) *
         gH.w;
}
#endif
float trait(vec2 uv) {
#ifdef FOND_MOTIF
  return max(motif(uv), FOND_CROIX * croix(uv) * .27 * smoothstep(.3, .9, uTrace) * gH.w);
#else // part du trait en ce point, pour le relief gH
  vec2 asp = vec2(uRes.x / uRes.y, 1.), p = (uv - .5) * asp;
  gH = relief(uv);
  float C = uCarte.x;
  gChaud = gFroid = 0.;
  if (C > 0.) {
    const vec2 e = vec2(.0015, 0.);
    float k = uCarte.y / FOND_NOMBRE;
    gH = vec4(mix(gH.xyz,
                  vec3(ileEcran(p), (ileEcran(p + e) - ileEcran(p - e)) / .003,
                       (ileEcran(p + e.yx) - ileEcran(p - e.yx)) / .003) *
                      k,
                  C),
              gH.w);
  }
  float x = gH.x * FOND_NOMBRE;
  float id = floor(x + .5), fw = max(length(gH.yz) * FOND_NOMBRE / uRes.y, 1e-4), maj = step(mod(id, 5.), .5),
        m10 = mod(id, 10.), l = 1. - smoothstep(.1, 1., abs(x - id) / fw / uDpr / FOND_EPAISSEUR - .12 - maj * .36);
  float x5 = x / 5.;
  gB = mix(floor(x) + smoothstep(0., .16, fract(x)), (floor(x5) + smoothstep(0., .05, fract(x5))) * 5. + 1.5, .5) /
       FOND_NOMBRE; // teinte selon l'altitude : un palier par courbe, plus franc aux courbes fortes

  vec2 d = p - (uC - .5) * asp;
  float possible = smoothstep(uCarte.z + .3, uCarte.z + .7, id), perdu = smoothstep(uCarte.w + .3, uCarte.w + .7, id);
  float tir = C > 0.                   ? mix(m10 == 3. || m10 == 7. ? 1. : 0., possible * (1. - perdu), step(.5, C))
              : m10 == 3. || m10 == 7. ? 1.
                                       : 0.;
  if (tir > 0.) { // courbes en tirets : on mesure le long du trait, par quarts de direction
    vec2 u = vec2(-gH.z, gH.y);
    float a = floor(atan(u.y, u.x) / .7854 + .5) * .7854;
    l *= mix(1., tiret(dot(d + uGl, vec2(cos(a), sin(a))) * uRes.y / uDpr + hash(vec3(id, 8., 2.)) * 30. * C) * 1.45,
             tir * FOND_TIRETS);
  }
  float al = hash(vec3(id, 3., 7.)), s = fract((atan(d.y, d.x) / 6.2832 + .5) * (al > .5 ? 1. : -1.) + al * 7.);
  float fait = smoothstep(0., .02, uTrace * 1.5 - al * .5 - s),
        e = fract(uTime * FOND_VITESSE * (.026 + .034 * fract(al * 13.)) + al * 5. -
                  s); // e : 0 sous la pointe, 1 juste devant elle
  float ancien = mix(1., .12, smoothstep(.5, .97, e)), plume = exp(-e * 9.),
        pt = exp(-e * 110.); // l'ancien tracé s'efface, la pointe le refait
  vec2 k = abs(uv - uTxt.xy) - uTxt.zw;
  float libre = mix(.16, 1., smoothstep(-.005, .045, max(k.x, k.y))) *
                mix(.35, 1.,
                    smoothstep(.10, .15, uv.y) * smoothstep(.97, .92, uv.y)); // les traits s'effacent sous les textes
  float carte = mix(.55 * smoothstep(uMont - .2, uMont + .2, id), .3 + .3 * maj, perdu) * step(.5, id) *
                step(id, uCarte.y + .5) * (1. - smoothstep(.45, 1.2, fw));
  gJour = x;
  gChaud = C * perdu * step(id, uCarte.y + .5);
  gFroid = C * (1. - smoothstep(uMont, uMont + .4, x));
  l *= fait * mix((1. - smoothstep(.3, .8, fw)) * clamp((.095 + .11 * maj) * ancien + .13 * plume + .15 * pt, 0., .42),
                  carte, C);
  gH.yz *= 1. - smoothstep(0., .45, C);
  return max(l * FOND_OPACITE, FOND_CROIX * croix(uv) * .27 * smoothstep(.3, .9, uTrace) * (1. - gFroid)) *
         mix(libre, 1., C * step(x, uCarte.y + .6)) * gH.w;
#endif
}
uniform vec2 uLigne;
uniform vec3 uEauA, uEauB;
float ligne(float x) {
  float a = x * uRes.x / uRes.y;
  return uLigne.x +
         uLigne.y * (sin(a * 7. + uTime * .9) + .6 * sin(a * 13. - uTime * 1.3) + .35 * sin(a * 23. + uTime * 1.7));
}
vec3 fond(vec2 uv) {
  float t = trait(uv);
  vec3 c = mix(uBgA, uBgB, smoothstep(.12, .9, gB) * .95);
  if (uLigne.x > -.1) {
    float p = ligne(uv.x) - uv.y, k = clamp(p / .85, 0., 1.);
    vec3 e = mix(uEauA, uEauB, clamp(k * 1.1 + (gB - .5) * .22, 0., 1.));
    float ray = smoothstep(.45, .8, noise(vec3((uv.x * uRes.x / uRes.y + p * .35) * 6., uTime * .12, 3.))) *
                exp(-max(p, 0.) * 3.2);
    e += ray * .16 * mix(uEauA, vec3(1.), .4);
    c = mix(c, e, smoothstep(-.001, .001, p));
  }
  if (uCarte.x > 0.) {
    float T = uCarte.y, q = floor(gJour) + smoothstep(0., .12, fract(gJour)), dans = 1. - smoothstep(T, T + .12, gJour),
          pr = clamp((q - uCarte.w) / max(T - uCarte.w, 1.), 0., 1.);
    vec3 m = mix(uBgA, uBgB, .22 + .5 * smoothstep(1., 2.3, gJour / T));
    gZone = mix(
        mix(vec3(.93, .36, .42), vec3(1., .63, .37), smoothstep(uZone.y, uZone.y + .12, gJour)), vec3(1., .83, .50),
        smoothstep(uZone.x, uZone.x + .12, gJour)); // une couleur par période : avant 2030, 2030-2050, 2050-2100
    m = mix(m, gZone * (1. - .05 * mod(floor(gJour), 2.)), dans);
    m = mix(m, vec3(.93, .965, 1.), gFroid * dans);
    m = mix(m, uInk, .16 * exp(-max(gJour - uMont, 0.) * 9. / T) * step(.5, uMont));
    c = mix(c, m, smoothstep(.35, 1., uCarte.x));
  }
  return mix(c, mix(uTrait, gZone * vec3(.74, .62, .60), gChaud), t);
}
