varying vec2 v;
uniform float uShade;
#pragma inclure base
#ifndef FOND_OMBRE
#define FOND_OMBRE 1.
#endif

void main() {
  vec3 c = fond(v);
  vec2 p = (v - uC) * vec2(uRes.x / uRes.y, 1.);
  p += (vec2(noise(vec3(p * 3., uTime * .05)), noise(vec3(p * 3. + 9., uTime * .05))) - .5) * .12;
  c = mix(c, mix(uBgB, uA[1], .3) * .96, exp(-dot(p, p) * 7.) * .5 * uShade * (1. - uCarte.x));
  c *= 1. + clamp(dot(gH.yz, vec2(-.6, .8)) * .06 * FOND_OMBRE, -.09, .09) * gH.w;
  c = mix(c, uInk, nombre(v));
  gl_FragColor = vec4(c, 1.);
}
