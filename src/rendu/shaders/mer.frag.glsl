varying vec3 vW;
uniform float uSea, uSeaY;
#pragma inclure base

#pragma inclure glace

#pragma inclure banquise

void main() {
  vec3 w = vW, rd = normalize(w - cameraPosition);
  float D = length(w.xz);
  vec3 q = vec3(w.xz * .5, uTime * .16);
  vec2 g = vec2(noise(q * 1.7 + 3.), noise(q * 1.7 + 29.)) - .5;
  g += (vec2(noise(q * 4.3 + 7.), noise(q * 4.3 + 51.)) - .5) * .45;
  g *= exp(-D * .03);
  vec3 n = normalize(vec3(g.x * .2, 1., g.y * .2)), r = reflect(rd, n);
  r.y = abs(r.y);
  float b = fbm(vec3(w.xz * .16, uTime * .04) + 12.) * 7.;
  b = (floor(b) + smoothstep(.3, .7, fract(b))) / 7.;
  float fr = .06 + .94 * pow(1. - max(dot(-rd, n), 0.), 3.5);
  vec3 deep = mix(uA[2], uInk, .35), c = mix(mix(deep, uA[1], .28 + b * .5), mix(uBgA, uBgB, .3), fr * .8);
  float t = .05, hit = 0., d;
  vec3 o = vec3(w.x, uSeaY + .02, w.z);
  if (D < 11.) {
    for (int i = 0; i < 26; i++) {
      d = map(o + r * t);
      if (d < .03) {
        hit = 1.;
        break;
      }
      t += d;
      if (t > 9.) break;
    }
    d = map(vec3(w.x, uSeaY, w.z));
    c = mix(c, uA[0], smoothstep(.22, .0, d + g.x * .25) * .55);
    c = mix(c, uA[1], exp(-max(d, 0.) * 1.3) * .35);
  }
  c = mix(c, mix(uA[0], uA[1], .45), hit * (.25 + .5 * fr));
  c = mix(c, mix(uTrait, uA[0], .12), trait(gl_FragCoord.xy / uRes) * 1.25);
  c += smoothstep(.985, 1., dot(r, normalize(vec3(.35, .5, -.75)))) * .5;
  float a = (.74 + .26 * fr) * uSea * exp(-pow(D / 26., 2.));
  gl_FragColor = vec4(c, a);
}
