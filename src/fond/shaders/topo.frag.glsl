precision highp sampler3D;
varying vec2 v;
uniform sampler3D uNoise;
uniform vec2 uC;
uniform float uTime, uAsp, uPlat, uVue, uSeaY;
uniform vec3 uSol, uMain, uChoc[6], uOeil, uDr, uDa, uBB;
uniform sampler3D uBT;
uniform mat4 uInv;
#ifndef FOND_VITESSE
#define FOND_VITESSE 1.
#endif
#ifndef FOND_ECHELLE
#define FOND_ECHELLE 1.
#endif
float tf(ivec3 i) {
  return texelFetch(uNoise, i & 31, 0).r;
}
float noise(vec3 x) {
  ivec3 i = ivec3(floor(x));
  vec3 f = fract(x);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  const ivec2 o = ivec2(0, 1);
  return mix(mix(mix(tf(i), tf(i + o.yxx), f.x), mix(tf(i + o.xyx), tf(i + o.yyx), f.x), f.y),
             mix(mix(tf(i + o.xxy), tf(i + o.yxy), f.x), mix(tf(i + o.xyy), tf(i + o.yyy), f.x), f.y), f.z);
}
// uPlat : 0 = courbes couchées sur l'eau, 1 = carte à plat · uSol : glissement du terrain, toujours dans un seul sens
vec3 ou(vec2 uv) {
  vec2 s = (uv - uC) * vec2(uAsp, 1.);
  if (uPlat >= 1.) return vec3(s, 0.);
  vec4 w = uInv * vec4(uv * 2. - 1., 1., 1.);
  vec3 rd = normalize(w.xyz / w.w - uOeil), P = uOeil + rd * (uSeaY - uOeil.y) / min(rd.y, -.02);
  return vec3(mix(vec2(dot(P, uDr), dot(P, uDa)) / uVue, s, uPlat), length(P.xz));
}
float h(vec2 uv) {
  vec2 l = ou(uv).xy;
  float a = 0., m = smoothstep(0., 1., uPlat);
  if (m > 0.) {
    vec3 q = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) *
             (vec3(l * 1.15 / FOND_ECHELLE, uTime * .003 * FOND_VITESSE) + uSol + 20.);
    vec2 w = vec2(noise(q * 1.2 + 3.), noise(q * 1.2 + 8.4)) - .5, d = l + w * .7;
    a = .5 * exp(-dot(d, d) * 1.5) + .62 * noise(q.yzx * 1.5 + w.xyx * 1.6 + 6.) +
        .2 * noise(q * 3.1 + w.yxy * 2. + 2.);
  }
  if (m < 1.) {
    vec3 b = (uDr * l.x + uDa * l.y) * uVue;
    b.y = uSeaY;
    float D = length(b.xz),
          pr = mix(textureLod(uBT, clamp(b / uBB * .5 + .5, .01, .99), 0.).r + length(max(abs(b) - uBB + .04, 0.)),
                   D - 3., smoothstep(6., 11., D)) *
                   .9 +
               (noise(vec3(b.xz * .22, uTime * .012)) - .5) * 3.4;
    a = mix(.95 - pr * .0658, a, m) + (a - .5) * m * (1. - m) * 1.4;
  }
  vec2 p = (uv - .5) * vec2(uAsp, 1.), k = p - uMain.xy;
  a += .02 * uMain.z * exp(-dot(k, k) * 12.);
  for (int i = 0; i < 6; i++)
    if (uChoc[i].z >= 0.) {
      float g = (length(p - uChoc[i].xy) - uChoc[i].z * .95) * 6.5;
      a += .032 * sin(g * 1.6 + 1.57) * exp(-g * g) * exp(-uChoc[i].z * 1.1);
    }
  return a;
}
void main() {
  vec2 e = vec2(.004 / uAsp, 0.), f = vec2(0., .004);
  float D = ou(v).z;
  gl_FragColor = vec4(h(v), (h(v + e) - h(v - e)) / .008, (h(v + f) - h(v - f)) / .008,
                      mix(exp(-D * .055), 1., smoothstep(0., .5, uPlat)));
}
