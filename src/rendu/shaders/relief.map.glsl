float gS = 1., gX;
bool lisse = false;
vec3 pente(vec3 p) {
  vec4 c = champ(p.xz);
  float T = uCarte.y, s = max(uMont / T - c.x, 0.);
  return normalize(vec3(c.yz / uIle.x * (uIle.w * (1.75 - 1.5 * s) + .17 * T * exp(-s * T * 1.4) * .5), 1.).xzy +
                   vec3(bosse(p * 1.6), 0., bosse(p * 1.6 + 4.)) * .05);
}
float haut(float v) {
  return v * (1.75 - .75 * v);
}
float map(vec3 p) {
  float T = uCarte.y, x = ile(p.xz) * T;
  gX = x;
  float s = uMont - x, f = fract(s), e = max(mix(s, floor(s) + smoothstep(.45, .95, f), lisse ? 0. : .9), 0.);
  float H = uIle.w * haut(e / T) + .17 * smoothstep(0., .9, s) - .2 * smoothstep(0., -.5, s);
  gS = 1.;
  return max((p.y - uIle.z - H) * .5 + bosse(p * 1.1 + 2.) * .016 + facette(p * .7) * .008, uIle.z - .05 - p.y);
}
