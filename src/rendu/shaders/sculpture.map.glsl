uniform int uObj;
uniform float uEch, uPousse, uLacet;
uniform vec3 uTein;
float gS = 1.;
float cap(vec3 p, vec3 a, vec3 b, float r) {
  vec3 q = p - a, d = b - a;
  return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r;
}
float cone(vec3 p, vec3 a, vec3 b, float r, float s) {
  vec3 q = p - a, d = b - a;
  float h = clamp(dot(q, d) / dot(d, d), 0., 1.);
  return length(q - d * h) - mix(r, s, h);
}
float bo(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
float un(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float map(vec3 w) {
  vec3 p = (w - uPos) / uEch;
  float c = cos(uLacet), s = sin(uLacet), d;
  p.xz = mat2(c, s, -s, c) * p.xz;
  if (uObj == 4) p *= 1.1;
  if (uObj == 0) {
    d = cone(p, vec3(0., -1., 0.), vec3(0., .1, 0.), .15, .09);
    d = un(d, cap(p, vec3(0., -.35, 0.), vec3(.34, .1, .05), .055), .08);
    d = un(d, cap(p, vec3(0., -.25, 0.), vec3(-.34, .1, -.05), .055), .08);
    float f = length(p - vec3(0., .36, 0.)) - .46;
    f = un(f, length(p - vec3(-.43, .16, .08)) - .31, .1);
    f = un(f, length(p - vec3(.44, .2, -.05)) - .33, .1);
    f = un(f, length(p - vec3(.1, .68, .05)) - .31, .1);
    d = min(d, f + facette(p * 1.3) * .022);
  } else if (uObj == 1) {
    d = 9.;
    for (int i = 0; i < 3; i++) {
      float k = float(i) - 1., a = k * .24;
      vec3 q = p - vec3(k * .2, -1., k * .12);
      q.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xy;
      q.y *= 1. + .1 * abs(k);
      d = min(d, cap(q, vec3(0.), vec3(0., 1.2, 0.), .035));
      vec3 g = q - vec3(0., 1.12, 0.);
      g.x = abs(g.x);
      float n = clamp(floor(g.y / .16 + .5), 0., 4.);
      g.y -= n * .16;
      g -= vec3(.085, .02, 0.);
      g.xy = mat2(.88, .47, -.47, .88) * g.xy;
      d = min(d, (length(g / vec3(.07, .135, .085)) - 1.) * .065);
      d = min(d, cone(q, vec3(0., 1.84, 0.), vec3(0., 2.02, 0.), .05, .02));
      vec3 l = q;
      l.x *= k < 0. ? -1. : 1.;
      d = min(d, cone(l, vec3(0., .35, 0.), vec3(.3, .72, 0.), .045, .012));
    }
  } else if (uObj == 2) {
    float R = length(p.xz), y = p.y + .02, h = .44 + .05 * smoothstep(.4, -.3, y) + .27 * smoothstep(-.2, -.72, y);
    h *= sqrt(clamp((.66 - y) / .5, 0., 1.));
    d = max((R - max(h, .02)) * .7, -.64 - y);
    d = un(d, max(abs(y + .56) - .06, R - .79), .05);
    d = min(d, length(p - vec3(0., -.76, 0.)) - .17);
    vec3 q = p - vec3(0., .74, 0.);
    d = un(d, length(vec2(length(q.xy) - .14, q.z)) - .055, .05);
  } else if (uObj == 3) {
    vec3 q = p - vec3(0., -.36, 0.);
    vec3 a = q;
    a.x = abs(a.x) - .64;
    d = length(vec2(length(a.xy) - .43, a.z)) - .06;
    d = min(d, length(a) - .085);
    float g = atan(a.y, a.x), n = .7854;
    g = mod(g + n * .5, n) - n * .5;
    vec2 e = length(a.xy) * vec2(cos(g), sin(g));
    d = min(d, length(vec3(e - vec2(clamp(e.x, 0., .42), 0.), a.z)) - .016);
    vec3 R = vec3(-.64, 0., 0.), B = vec3(-.08, -.02, 0.), S = vec3(-.3, .58, 0.), T = vec3(.4, .6, 0.);
    d = min(d, min(cap(q, R, B, .05), cap(q, R, S, .045)));
    d = min(d, min(cap(q, B, S + vec3(-.04, .12, 0.), .055), cap(q, B, T, .06)));
    d = min(d, min(cap(q, S, T, .055), cap(q, vec3(.35, .8, 0.), vec3(.64, 0., 0.), .05)));
    d = min(d, cap(q, vec3(.35, .8, -.24), vec3(.35, .8, .24), .045));
    d = min(d, cap(q, vec3(.35, .8, 0.), vec3(.5, .84, 0.), .04));
    d = min(d, bo(q - vec3(-.36, .74, 0.), vec3(.19, .05, .1), .045));
    d = min(d, length(q - B) - .12);
  } else if (uObj == 4) {
    d = bo(p - vec3(0., -.5, 0.), vec3(.66, .5, .5), .05);
    vec3 q = p - vec3(0., .86, 0.);
    q.x = abs(q.x);
    float t = dot(q.xy, vec2(.66, .751));
    float toit = max(max(max(t, -t - .15), abs(q.z) - .62), q.x - .86);
    float pign = max(max(t + .05, -p.y - .2), abs(q.z) - .5);
    d = min(d, min(toit * .95, pign * .95));
    d = min(d, bo(p - vec3(.42, .62, -.2), vec3(.1, .3, .1), .02));
    d = max(d, -bo(p - vec3(-.24, -.66, .5), vec3(.15, .32, .14), .02));
    d = max(d, -bo(p - vec3(.3, -.45, .5), vec3(.17, .17, .12), .02));
  } else {
    d = cone(p, vec3(0., -1., 0.), vec3(0., .36, 0.), .1, .05);
    vec3 q = p - vec3(0., .4, .12);
    d = min(d, cap(p, vec3(0., .4, -.12), vec3(0., .4, .12), .085));
    float a = uTime * .55, g = atan(q.x, q.y) + a;
    g = mod(g + 1.0472, 2.0944) - 1.0472;
    float L = length(q.xy);
    vec3 e = vec3(L * sin(g), L * cos(g), q.z);
    d = min(d, max(cone(e, vec3(0., .05, 0.), vec3(0., .68, 0.), .085, .03), abs(e.z) - .045) * .85);
    d = min(d, length(q) - .1);
  }
  return (d + (bosse(p * 1.7 + float(uObj)) * .012 + facette(p) * .006) +
          (1. - uPousse) * (.22 + .2 * noise(p * 3. + 5.))) *
         uEch * .9;
}
