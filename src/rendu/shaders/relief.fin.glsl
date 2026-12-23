lisse = false;
map(p);
c *= .94 + .1 * smoothstep(.55, 1., nm.y);
float j = uMont - gX, lf = fwidth(j),
      lg = (1. - smoothstep(.6, 1.5, abs(fract(j + .5) - .5) / max(lf, 1e-4) / uDpr)) * (1. - smoothstep(.35, .9, lf));
float fort = step(mod(floor(gX + .5), 5.), .5);
c = mix(c, vec3(1.), smoothstep(.75, 1., n.y) * (.16 + .3 * noise(p * 2. + 9.)));
c = mix(c, mix(uA[2], uInk, .5), lg * (.05 + .2 * fort));
a = 1.;
