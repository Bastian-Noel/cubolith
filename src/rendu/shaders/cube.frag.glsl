varying vec3 vP;
flat varying vec3 vRo;
flat varying vec4 vT, vQ, vC, vH, vM, vX, vK, vB[4];
#pragma inclure base

#pragma inclure glace

vec4 b0, b1, b2, b3, pl[5];
float gS, gF, rr;
bool entier = false;
float map(vec3 p) {
  vec3 s = p + vH.w * 37.;
  float n = bosse(s), m = facette(p + vH.w * 53.), on = smoothstep(0., .22, vM.x), gap = .011 * on;
  vec3 q = abs(p) - vec3(.5, .5 * vX.x, .5) + rr;
  float d = length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - rr + .034 +
            (n * .031 + m * .006) * (1. - vX.z * .4);
  if (vM.z > .004)
    for (int k = 0; k < 5; k++) d = smax(d, dot(p, pl[k].xyz) - pl[k].w + m * .01, .03);
  gS = 1.;
  gF = 1.;
  if (vC.w < .5 || entier) {
    float w = length(p - b3.xyz) - b3.w + n * .05 + m * .02;
    gS = w;
    d = smax(d, -w, .05);
    if (vM.x > 0. && !entier) {
      float e = n * .07 + m * .03, k = .001 + .016 * on;
      float b = length(p - b0.xyz) - b0.w + e;
      gF = min(gF, b);
      d = smax(d, gap - b, k);
      b = length(p - b1.xyz) - b1.w + e;
      gF = min(gF, b);
      d = smax(d, gap - b, k);
      b = length(p - b2.xyz) - b2.w + e;
      gF = min(gF, b);
      d = smax(d, gap - b, k);
    }
  } else {
    vec4 c = vC.w < 1.5 ? b0 : vC.w < 2.5 ? b1 : b2;
    float b = length(p - c.xyz) - c.w + n * .07 + m * .03;
    gF = -b;
    d = smax(d, b, .001 + .012 * on);
  }
  return d;
}
vec3 grad(vec3 p) {
  const vec2 e = vec2(.006, -.006);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
void main() {
  b0 = vB[0];
  b1 = vB[1];
  b2 = vB[2];
  b3 = vB[3];
  rr = mix(.11, .49 * min(1., vX.x), vX.z);
  gSY = vX.x;
  if (vM.z > .004)
    for (int k = 0; k < 5; k++) {
      vec3 h = vec3(hash(vec3(vH.w * 91., float(k), 1.)), hash(vec3(vH.w * 57., float(k), 5.)),
                    hash(vec3(vH.w * 33., float(k), 9.)));
      pl[k] = vec4(normalize(h - .5 + vec3(.001)),
                   mix(.5 * length(vec3(1.4, 1.4 * vX.x, 1.4)) * .72 + .02, mix(.10, .34, h.x), vM.z));
    }
  vec3 rd = normalize(vP - vRo), ex = (vC.xyz + sign(rd) * vH.xyz - vP) / rd;
  float far = min(ex.x, min(ex.y, ex.z)), t = 0., d = 1.;
  float petit = uLod > 0. && vH.x / length(vC.xyz - vRo) < .035 ? 1. : 0.;
  int nA = petit > 0. ? 16 : 24,
      nB = petit > 0. ? 4 : 7; // qualité basse : un petit cube à l'écran calcule moins de pas
  for (int i = 0; i < 24; i++) {
    if (i >= nA) break;
    d = map(vP + rd * t);
    if (d < .004 || t > far) break;
    t += d * .92;
  }
  if (d > .012) discard;
  vec3 p = vP + rd * t;
  float ouvert = smoothstep(.04, .42, vM.x), side = min(abs(gS), abs(gF) + (1. - ouvert) * .05);
  vec3 n = grad(p), r = refract(rd, n, 1. / 1.24), q = p - n * .012;
  float T = .03;
  for (int i = 0; i < 7; i++) {
    if (i >= nB) break;
    float m = -map(q + r * T);
    if (m < .006) break;
    T += max(m, .025) * 1.25;
  }
  vec3 n2 = grad(q + r * T);
  if (vM.x > 0. && ouvert < 1.) { // presque refermé : on lit l'épaisseur du cube entier, donc aucun saut de couleur
    entier = true;
    float L = .03;
    for (int i = 0; i < 7; i++) {
      if (i >= nB) break;
      float m = -map(q + r * L);
      if (m < .006) break;
      L += max(m, .025) * 1.25;
    }
    n2 = normalize(mix(grad(q + r * L), n2, ouvert) + vec3(1e-4));
    T = mix(L, T, ouvert);
    entier = false;
  }
  vec3 r2 = refract(r, -n2, 1.24);
  if (dot(r2, r2) < .1) r2 = reflect(r, -n2);
  vec3 w = rot(vQ, (p - vC.xyz) * vT.w) + vT.xyz;
  float a;
  vec3 c = glace(p, rd, n, q, r, T, side, w, rot(vQ, n), rot(vQ, -rd), n2, rot(vQ, n2), rot(vQ, r2), vH.w, 2.25, vM.y,
                 vX.z * .35, vM.w, a);
  c = teinte(c, vX.w > 0. ? uTp : uTn, abs(vX.w) * .86);
  a = mix(a, 1., abs(vX.w) * .5);
  if (vK.w > 0.) {
    c = teinte(c, vK.rgb, vK.w * .86);
    a = mix(a, 1., vK.w * .5);
  } // la couleur propre du cube, si on lui en a donné une
  gl_FragColor = vec4(c, a);
  profondeur(w);
}
