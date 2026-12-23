{
  float l = dot(c, vec3(.3, .5, .2));
  c = mix(c, mix(uTein * .82, mix(uTein, vec3(1.), .72), smoothstep(.55, 1.04, l)), .9);
}
c = mix(c, vec3(1.), smoothstep(.6, .98, n.y) * (.22 + .3 * noise(p * 3. + 9.)));
a = 1.;
