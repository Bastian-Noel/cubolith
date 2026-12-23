/**
 * La banquise : un bloc d'un seul tenant découpé en 52 morceaux (cubes 0 à 51 ; 40 à 51 sont les 12 « perdus »).
 * `eclats` : des éclats qui flottent autour. `perdus` : cache les 12 morceaux. `coupe` : vue sous l'eau. `chaleur` : des cubes de chaleur dans l'eau et au-dessus.
 */
import type { FabriqueDeType } from '../contexte';

export const banquise: FabriqueDeType = (p, n, Ctx) => {
  const { LOST, RND, SEA, UP } = Ctx;

  const base = (i, s) => {
    if (i < 52) {
      s.berg = 1;
      s.p.copy(Ctx.HOME[i]);
    } else if (i < 52 + (p.eclats || 0)) {
      const r = RND[i],
        a = r.a * 6.28,
        d = 5 + r.b * 6;
      let x = Math.cos(a) * d,
        z = Math.sin(a) * d * 0.9;
      if (x * 0.848 - z * 0.53 < -3) {
        x = -x;
        z = -z;
      }
      s.p.set(x, SEA - 0.02, z);
      s.s.setScalar(0.35 + r.c * 0.75);
      s.raw = 1;
      s.q.setFromAxisAngle(UP, r.d * 6);
    }
  };
  return {
    sea: 1,
    besoin: () => (p.chaleur ? LOST + p.chaleur.dessous + p.chaleur.dessus : 52 + (p.eclats || 0)),
    sous: p.coupe ? 1 : 0,
    place(i, s) {
      const c = p.chaleur;
      if (c && i >= LOST) {
        const k = i - LOST;
        if (k >= c.dessous + c.dessus) return;
        const w = RND[i];
        s.q.copy(w.q);
        s.hot = 1;
        if (k < c.dessous) {
          const R = c.parRangee ?? 13,
            q = k % R,
            l = (k / R) | 0;
          s.p.set(
            (q - (R - 1) / 2) * (c.ecart ?? 0.72) + (w.a - 0.5) * 0.5 + ((l % 2) - 0.5) * 0.36,
            SEA - 2.35 - l * 0.82 - (w.b - 0.5) * 0.5,
            (w.c - 0.5) * 5,
          );
          s.s.setScalar(0.34 + w.d * 0.16);
        } else {
          const a = k - c.dessous;
          s.p.set((a % 2 ? 1 : -1) * (3.5 + ((a / 2) | 0) * 0.5), SEA + 0.45 + w.b * 0.9, (w.c - 0.5) * 2);
          s.s.setScalar(0.34);
        }
        return;
      }
      base(i, s);
      if (p.perdus && i >= LOST && i < 52) {
        s.berg = 0;
        s.s.setScalar(0);
      }
    },
  };
};
