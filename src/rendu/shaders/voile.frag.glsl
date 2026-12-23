varying vec2 v;
#pragma inclure base
void main() {
  float p = (ligne(v.x) - v.y) * uRes.y / uDpr, b = exp(-abs(p - 1.5) * .55), s = smoothstep(-.7, .7, p);
  vec3 c = mix(mix(uEauA, uEauB, .45), vec3(1.), b);
  gl_FragColor = vec4(c, max(s * (.14 + .22 * exp(-max(p, 0.) * .03)), b * .85));
}
