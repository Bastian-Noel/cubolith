float chiffre(sampler2D t, vec4 r, vec2 uv, float a) {
  vec2 q = (uv - r.xy) / r.zw;
  if (a <= 0. || q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 0.;
  return textureLod(t, q, 0.).r * smoothstep(0., .3, a * 1.3 - noise(vec3(uv * vec2(uRes.x / uRes.y, 1.) * 9., 4.)));
}
float nombre(vec2 uv) {
  return max(chiffre(uNA, uRA, uv, uNa), chiffre(uNB, uRB, uv, uNb));
}
