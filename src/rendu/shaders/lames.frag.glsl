varying vec3 vN, vW;
varying vec2 vH;
flat varying float vV, vS, vT;
void main() {
  vec3 V = normalize(cameraPosition - vW);
  float a = abs(vV), y = vH.x * vH.y / 1.9, s = fract(vS);
  vec3 froid = mix(vec3(.10, .20, .62), mix(vec3(.22, .50, .98), vec3(.80, .95, 1.), smoothstep(.25, 1., y)),
                   smoothstep(0., .5, y + a * .2));
  vec3 chaud = mix(vec3(.45, .10, .28), mix(vec3(.96, .26, .12), vec3(1., .82, .62), smoothstep(.25, 1., y)),
                   smoothstep(0., .45, y + a * .2));
  vec3 c = mix(vec3(.17, .22, .52), vV > 0. ? froid : chaud, smoothstep(0., .08, a));
  c *= .72 + .34 * max(vN.y, 0.) + .16 * max(vN.z, 0.) + s * .12;
  c += pow(1. - abs(dot(V, normalize(vN))), 3.) * .12 + max(vN.y, 0.) * a * .22;
  float fort = step(.5, a);
  c = mix(c,
          mix(mix(vec3(.36, .10, .24), vec3(.62, .16, .20), min(a * 2., 1.)) * (.75 + .5 * max(vN.y, 0.)),
              c * 1.1 + vec3(.12, .07, .0), fort),
          vT);
  if (vS > 5.) c = vec3(1.);
  gl_FragColor = vec4(min(c, 1.), 1.);
}
