uniform highp sampler3D uNoise;
uniform float uTime, uDpr, uNa, uNb, uLod;
uniform vec3 uTp, uTn, uCh[3];
uniform vec3 uA[3], uB[3], uBgA, uBgB, uInk;
uniform vec2 uRes, uC;
uniform float uTrace;
uniform vec3 uTrait;
uniform vec4 uTxt;
uniform sampler2D uNA, uNB;
uniform highp sampler2D uH;
uniform vec4 uRA, uRB;
float noise(vec3 x) {
  vec3 i = floor(x), f = x - i;
  return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 32., 0.).r;
}
float tf(ivec3 i) {
  return texelFetch(uNoise, i & 31, 0).r;
}
float bruitFin(vec3 x) {
  ivec3 i = ivec3(floor(x));
  vec3 f = fract(x);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  const ivec2 o = ivec2(0, 1); // même bruit, sans l'arrondi de la carte graphique
  return mix(mix(mix(tf(i), tf(i + o.yxx), f.x), mix(tf(i + o.xyx), tf(i + o.yyx), f.x), f.y),
             mix(mix(tf(i + o.xxy), tf(i + o.yxy), f.x), mix(tf(i + o.xyy), tf(i + o.yyy), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  return noise(p) * .55 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 7.) * .15;
}
float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1130, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
vec3 rot(vec4 q, vec3 v) {
  return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}
