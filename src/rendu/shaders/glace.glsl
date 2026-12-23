float gSY = 1.;
vec3 glace(vec3 p, vec3 rd, vec3 n, vec3 q, vec3 r, float T, float side, vec3 w, vec3 wn, vec3 wv, vec3 n2, vec3 wn2,
           vec3 wr2, float seed, float k, float hot, float wet, float pale, out float alpha) {
  float ndv = clamp(dot(n, -rd), 0., 1.),
        flow = smoothstep(.32, .68, noise(w * .42 + vec3(0., uTime * .09, uTime * .05) + 30.));
  vec3 A = mix(uA[0], uB[0], flow), M = mix(uA[1], uB[1], flow), D = mix(uA[2], uB[2], flow);
  float absorb = clamp(1. - exp(-T * k) + wn2.y * .06 - wn.y * .10, 0., 1.);
  vec3 col = mix(mix(A, M, smoothstep(.04, .5, absorb)), D, smoothstep(.42, 1., absorb) * .92);
  if (hot > 0.) { // le rouge naît au cœur et gagne les bords
    float heart = length((q + r * T * .45) / vec3(1., max(gSY, .2), 1.)) +
                  (noise(p * 3. + seed * 20. + 40.) - .5) * .35,
          f = smoothstep(.22, -.12, heart - hot * 1.25 + .12);
    vec3 H = mix(mix(uCh[0], uCh[1], smoothstep(.04, .5, absorb)), uCh[2], smoothstep(.42, 1., absorb) * .92);
    if (wet > .001 && gSY < 1.6) {
      vec3 tiede = mix(vec3(1., .93, .80), vec3(1., .76, .52), absorb);
      vec3 g = hot < .5 ? mix(col, tiede, hot * 2.) : mix(tiede, H, hot * 2. - 1.);
      col = mix(mix(col, H, f), g, clamp(wet * 9., 0., 1.));
      f = hot;
    } else
      col = mix(col, H, f);
    A = mix(A, vec3(1., .88, .82), f);
  }
  vec2 uv = gl_FragCoord.xy / uRes, dv = (viewMatrix * vec4(wr2, 0.)).xy * .2;
  col = mix(col, fond(uv + dv), (1. - absorb) * mix(.5, .75, wet));
  col = mix(col, uInk, nombre(uv + dv * .55) * (1. - absorb * .55) * .5); // le grand chiffre se tord dans la glace
  col = mix(col, A, smoothstep(.25, .95, -dot(n2, -r) + .75) * .16);
  vec3 h = q + r * T * .42 + seed * 11. + 30., fold = vec3(noise(h * 2.1), noise(h * 2.1 + 5.2), noise(h * 2.1 + 9.7));
  float f = noise(h * 1.5 + fold * 2.3) * 64., aa = fwidth(f),
        vein = pow(.5 + .5 * sin(f), 3.) * smoothstep(1.9, .5, aa) * smoothstep(.38, .62, noise(h * 1.2 + 17.)) *
               smoothstep(.15, .5, absorb);
  col = mix(col, A, vein * .6 * (1. - wet));
  float fresh = smoothstep(.03, .006, abs(side)) * (1. - wet), grain = noise(p * 46. + 50.);
  col = mix(col, mix(A, vec3(1.), .35) * (.86 + .14 * clamp(wn.y * .6 + .6, 0., 1.)), fresh * (.74 + grain * .16));
  float F = pow(1. - ndv, mix(3.2, 2.6, wet));
  col = mix(col, mix(A, vec3(1.), .4), F * .62);
  col = mix(col, mix(A, vec3(1.), .5), pale * .45);
  vec3 rf = reflect(-wv, wn);
  float wob = noise(w * 3.1 + 60.) * .05;
  float s1 = smoothstep(.935, .972, dot(rf, normalize(vec3(.1, .93, .35))) - wob + .02),
        s2 = smoothstep(.95, .985, dot(rf, normalize(vec3(.75, .35, .55))) - wob);
  col += (s1 * .75 + s2 * .6) * (1. - fresh * .75);
  col += (hash(vec3(gl_FragCoord.xy, 1.)) - .5) * .02;
  alpha = clamp(mix(.62, .5, wet) + absorb * .55 + F * .3 + fresh * .4 + s1 + nombre(uv), 0., 1.);
  return min(col, 1.);
}
vec3 teinte(vec3 c, vec3 t, float k) {
  float l = dot(c, vec3(.3, .5, .2));
  return mix(c, mix(t * .8, mix(t, vec3(1.), .88), smoothstep(.42, 1., l)), k);
}
float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return max(a, b) + h * h * k * .25;
}
float bosse(vec3 p) {
  return sin(p.x * 3.7 + 1.7 * sin(p.z * 2.3 + p.y * 1.9)) * sin(p.y * 3.1 + 1.3 * sin(p.x * 2.7)) +
         .5 * sin(p.z * 6.3 + 2. * sin(p.y * 3.3 + p.x));
}
float facette(vec3 p) {
  return sin(p.x * 9. + 2. * sin(p.y * 5.)) * sin(p.z * 8. + 2. * sin(p.x * 6.));
}
uniform mat4 uVP;
void profondeur(vec3 w) {
  vec4 c = uVP * vec4(w, 1.);
  gl_FragDepth = clamp(c.z / c.w * .5 + .5, 0., 1.);
}
