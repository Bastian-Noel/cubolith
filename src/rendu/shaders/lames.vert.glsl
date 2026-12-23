attribute vec4 aD;
attribute float aS;
uniform float uTri;
uniform vec4 uOnde[6];
flat varying float vT;
uniform float uIn, uOut, uTime, uPick;
varying vec3 vN, vW;
varying vec2 vH;
flat varying float vV, vS;
float h1(float n) {
  return fract(sin(n) * 43758.5453);
}
void main() {
  float id = aD.x + aD.y * 400., a = h1(id), b = h1(id + 3.1), c = h1(id + 7.7), v = abs(aD.z);
  float e = clamp((uIn - (abs(aD.x - 182.) / 182. * .25 + a * .2)) / .55, 0., 1.);
  e = 1. - pow(1. - e, 3.);
  float x = clamp((uOut - a * .22) / .45, 0., 1.);
  x = x * x * (3. - 2. * x);
  float H = (.05 + pow(v, .8) * 1.9) * mix(.15, 1., smoothstep(.55, 1., e)), pick = step(abs(id - uPick), .5);
  H += pick * .35;
  float tr = clamp((uTri - .12 - a * .2 - (1. - aD.y / 64.) * .2) / .48, 0., 1.);
  tr = tr * tr * (3. - 2. * tr);
  vT = tr;
  float cx = mix((aD.x - 182.5) * .0505, aS < 0. ? (aD.x - 182.5) * .0505 : aS * .145 - 8.8, tr);
  vec3 base = vec3(cx, 0., (aD.y - 32.) * .158);
  base.y += sin(tr * 3.1416) * (.5 + b * 1.6);
  H *= aS < 0. ? 1. - tr : mix(1., .72, tr);
  for (int i = 0; i < 6; i++)
    if (uOnde[i].w >= 0.) {
      float D = length(base.xz - uOnde[i].xz), g = D - uOnde[i].w * 9.;
      base.y += exp(-g * g * 1.6) * .9 * exp(-uOnde[i].w * 1.5);
    }
  base.y += sin(base.x * .7 + uTime * .6) * .04;
  float th = a * 6.283 + (1. - e) * 3., rr = 6. + b * 13.;
  vec3 nuage = vec3(cos(th) * rr, (c - .5) * 13., sin(th) * rr * .8);
  vec3 s = vec3(.043, H, .125) * smoothstep(0., .25, e);
  s.x *= 1. + pick * 1.5;
  if (aS < 0.)
    s *= 1. - tr;
  else
    s.x *= 1. + 1.7 * tr;
  vec3 o = mix(nuage, base, e), cible = vec3((aD.w - 31.5) * .298, -.7 + (b - .5) * .9, 0.);
  o = mix(o, cible, x);
  o += vec3(cos(a * 40.), sin(b * 40.), cos(c * 40.)) * sin(x * 3.1416) * 1.1;
  s = mix(s, vec3(.05), x) * (1. - smoothstep(.75, 1., x));
  float r = (1. - e) * (a * 9.) + x * b * 4.;
  mat2 R = mat2(cos(r), -sin(r), sin(r), cos(r));
  vec3 p = position * s, n = normal;
  p.xy = R * p.xy;
  n.xy = R * n.xy;
  vW = o + p;
  vN = n;
  vH = vec2(position.y, H);
  vV = aD.z;
  vS = a + pick * 9.;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
}
