/**
 * Un cube par point `[colonne, ligne, part restante]`, plus haut s'il reste beaucoup.
 * Des flocons fondent au-dessus des points qui perdent le plus.
 */
import { clamp, lerp, seg, sseg } from '../../outils/maths';
import { copie } from '../../scene/etat';
import type { FabriqueDeType } from '../contexte';

export const carte: FabriqueDeType = (p, n, Ctx) => {
  const { RND } = Ctx;

  const c = [...p.points].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    X = c.map(q => q[0]),
    Y = c.map(q => q[1]),
    mx = (Math.min(...X) + Math.max(...X)) / 2,
    my = (Math.min(...Y) + Math.max(...Y)) / 2,
    MAP = c.map(q => [q[0] - mx, my - q[1], Math.min(1, q[2])]);
  const FONTE = MAP.map((m, i) => [m[2], i])
      .sort((a, b) => a[0] - b[0])
      .filter((_, i) => i % (p.flocons ?? 3) === 0)
      .map(m => m[1]),
    z = p.taille ?? 0.83,
    e = p.ecart ?? 1.06,
    [h0, h1] = p.hauteurs ?? [0.14, 1.5];
  return {
    besoin: () => MAP.length, // les flocons ne comptent pas : ceux qui dépassent sont coupés
    calme: 1,
    plat: 1,
    choc: p.choc ?? 1.9,
    leve: p.leve ?? 0.5,
    retard: p.retard ?? 0.56,
    place(i, s) {
      if (i < MAP.length) {
        const [x, y, r] = MAP[i],
          h = lerp(h0, h1, r ** 1.6);
        s.p.set(x * z * e, h / 2 + (p.y ?? -0.4), y * z * e);
        s.s.set(z, h, z);
        s.melt = clamp((1 - r) * 1.5);
        s.hot = seg(1 - r, 0.2, 0.5);
      } else if (i - MAP.length < FONTE.length) {
        const [x, y, r] = MAP[FONTE[i - MAP.length]],
          w = RND[i];
        s.p.set(x * z * e, 0.75 + w.a * 1.5, y * z * e);
        s.s.setScalar(0.15 + w.b * 0.2);
        s.melt = 1;
      }
    },
    neige(u, B) {
      for (let i = 0; i < Ctx.N; i++) {
        const c = Ctx.cubes[i],
          b = B[i],
          w = RND[i].a;
        if (i < MAP.length) {
          const f = sseg(u, 0.6 + w * 0.05, 0.78 + w * 0.05),
            g = sseg(u, 0.84 + w * 0.06, 0.94 + w * 0.06),
            h = lerp(h1, b.s.y, f),
            q = sseg(u, 0.12, 0.36); // arrive entière, puis fond sur place
          c.s.y *= lerp(1, h / b.s.y, q);
          c.p.y += ((h - b.s.y) / 2) * q;
          c.hot *= lerp(1, g, q);
          c.melt *= lerp(1, f, q);
        } else {
          const f = sseg(u, 0.68 + w * 0.1, 0.84 + w * 0.1);
          copie(c, b);
          c.p.y = lerp(0.5, b.p.y, f);
          c.s.multiplyScalar(f);
        }
      }
    },
    info(i) {
      return i < MAP.length ? p.survol?.({ part: MAP[i][2] }) : '';
    },
  };
};
