attribute vec4 aT, aQ, aC, aH, aR, aM, aX, aK;
varying vec3 vP;
flat varying vec3 vRo;
flat varying vec4 vT, vQ, vC, vH, vM, vX, vK, vB[4];
vec3 rot(vec4 q, vec3 v) {
  return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}
void main() {
  vP = aC.xyz + position * 2. * aH.xyz;
  vRo = aC.xyz + rot(vec4(-aQ.xyz, aQ.w), cameraPosition - aT.xyz) / aT.w;
  vT = aT;
  vQ = aQ;
  vC = aC;
  vH = aH;
  vM = aM;
  vX = aX;
  vK = aK;
  float par = aX.y < 0. ? -1. : 1., sh = abs(aX.y) - 1.;
  for (int k = 0; k < 4; k++) {
    float i = mod(float(k) + sh, 4.), x = i < 1.5 ? 1. : -1., y = mod(i, 2.) < .5 ? 1. : -1.;
    vB[k] = vec4(par * vec3(x, y, x * y) * vec3(.51, .51 * aX.x, .51), aR[k]);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(aT.xyz + rot(aQ, (vP - aC.xyz) * aT.w), 1.);
}
