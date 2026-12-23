uniform vec3 uGo[12];
uniform float uLiq, uSize, uRouge;
float gS;
float map(vec3 p) {
  float d = 9., nd = 9., k = .015 + .5 * uLiq, h = .5 * uSize * (1. + .2 * uLiq), r = mix(.11, h, uLiq);
  vec3 np = vec3(0.);
  float id = 0.;
  for (int i = 0; i < 12; i++) {
    vec3 l = p - uGo[i], q = abs(l) - h + r;
    float e = length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
    if (e < nd) {
      nd = e;
      np = l;
      id = float(i);
    }
    float m = max(k - abs(d - e), 0.) / k;
    d = min(d, e) - m * m * k * .25;
  }
  gS = 1.;
  float o = sin(p.x * 3.1 + uTime * 1.3) * sin(p.y * 3.7 - uTime) * sin(p.z * 3.3 + uTime * .8);
  return d + .034 * (1. - uLiq) + bosse(np + id * 3.) * .031 * (1. - uLiq) + o * .045 * uLiq;
}
