/* Ce que tous les matériaux partagent. Un matériau est le corps d'une fonction `vec4 (Surface s)` qui rend la couleur et l'opacité. */
struct Surface {
  vec3 p, n;      // point et normale dans le cube (le cube va de -.5 à .5)
  vec3 w, wn, wv; // point, normale et direction de l'oeil dans la scène
  vec3 albedo;    // couleur du matériau, ou celle donnée au cube
  float chaud, fonte, givre, coupe,
      graine;  // états, de 0 à 1 ; coupe : 1 sur une cassure fraîche ; graine : hasard propre au cube
  vec3 bombe;  // place dans le cube, tournée comme lui : bombe un peu les faces planes, pour des reflets vivants
  float arete; // distance à l'arête la plus proche
  float T;     // épaisseur traversée (matériaux transparents)
  vec3 wn2;    // normale de la paroi du fond, vue à travers (matériaux transparents)
  vec2 uv, dv; // place à l'écran, et déviation du fond vu à travers
};
const vec3 LAMPE1 = vec3(.1005, .9345, .3517), LAMPE2 = vec3(.7547, .3522, .5535);
float lampe(vec3 d, vec3 l, float flou) {
  return smoothstep(mix(.945, .1, flou), mix(.98, 1.1, flou), dot(d, l)) * mix(1., .55, flou);
}
/* Ce que la surface reflète : le fond de la page, plus clair en haut, et deux lampes. flou : de 0 (miroir) à 1 (mat). */
vec3 ciel(vec3 d, float flou) {
  float h = smoothstep(-.6, .8, d.y);
  vec3 c = mix(uBgB * .42, mix(uBgA, vec3(1.), .3), h);
  c = mix(c, uBgB * .3, (1. - flou) * smoothstep(.16, .02, abs(d.y + .08)) * .55);
  return c + lampe(d, LAMPE1, flou) * .95 + lampe(d, LAMPE2, flou) * .6;
}
float jour(vec3 n) {
  return .46 + .40 * max(dot(n, LAMPE1), 0.) + .30 * max(dot(n, LAMPE2), 0.) + .06 * n.y;
}
float fresnel(Surface s, float e) {
  return pow(1. - clamp(dot(s.wn, s.wv), 0., 1.), e);
}
/* Ce que reflète un métal : un studio, clair en haut, avec deux grands panneaux lumineux et une ligne d'horizon douce. */
vec3 studio(vec3 d) {
  float h = d.y + .05 * sin(d.x * 3. + d.z * 2.),
        c = mix(.40, .84, smoothstep(-.55, .85, h)) - .16 * smoothstep(.30, 0., abs(h + .10));
  c += .42 * smoothstep(.30, .06, abs(d.x * .8 - d.z * .5 - .28)) * smoothstep(-.35, .25, h) +
       .26 * smoothstep(.16, .03, abs(d.x * .6 + d.z * .7 - .62));
  return mix(vec3(c), ciel(d, .35), .30) + lampe(d, LAMPE1, .3) * .35 + lampe(d, LAMPE2, .25) * .35;
}
/* Une couche brillante posée sur une couleur mate. */
vec3 vernis(Surface s, vec3 c, float flou, float force) {
  vec3 r = ciel(reflect(-s.wv, normalize(s.wn + s.bombe * .7)), flou);
  return c + max(r - .62, 0.) * force * .8 + r * fresnel(s, 4.) * force * .6;
}
/* L'incandescence : du rouge sombre au jaune. */
vec3 incandescence(float k) {
  return mix(mix(vec3(.35, .02, .01), vec3(.95, .20, .04), smoothstep(0., .55, k)), vec3(1., .86, .48),
             smoothstep(.5, 1., k));
}
vec3 givrer(Surface s, vec3 c) {
  return mix(c, vec3(.93, .97, 1.) * jour(s.wn) * 1.1, s.givre * .6 * (.55 + .45 * noise(s.p * 9. + 4.)));
}
