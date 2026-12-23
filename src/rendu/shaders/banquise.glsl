uniform highp sampler3D uBT, uBI;
uniform vec3 uBB;
uniform float uCell[52], uLost;
float gS;
float gG = 1.;
bool plein = false;
float map(vec3 p) {
  vec3 t = p / uBB * .5 + .5;
  vec3 o = max(abs(p) - uBB + .04, 0.);
  vec3 c = clamp(t, .01, .99);
  vec3 e = textureLod(uBT, c, 0.).rgb;
  float n = bosse(p * .9 + 3.), m = facette(p * .8), d = e.x + n * .045 + m * .02,
        g = uCell[int(textureLod(uBI, c, 0.).r * 255. + .5)];
  gS = 1.;
  gG = g;
  if (g > 0. && !plein) {
    float cut = g * .95 - e.y + (n * .05 + m * .02) * g;
    gS = abs(cut);
    float k = smax(d, cut, .02 + .04 * g);
    if (k > d) d = max(d, min(k, max(e.y, .03)));
  }
  if (uLost > 0.) {
    float cut = e.z - (1. - uLost) + n * .05 + m * .02 + .03;
    gS = min(gS, max(abs(cut) - min(gG, .3) * 1.15, 0.));
    d = smax(d, cut, .06);
  }
  return d + length(o);
}
