/**
 * `n` cubes dispersés au hasard, toujours aux mêmes places.
 * `zone:[largeur, hauteur, profondeur]`, `centre`, `taille:[min, max]`, `chaud:(i) => 0 à 1`, `tourner`.
 */
import { lerp, val } from '../../outils/maths';
import type { FabriqueDeType } from '../contexte';

export const nuee: FabriqueDeType = (p, n, Ctx) => {
  const { RND } = Ctx;
  return {
    besoin: () => p.n ?? 30,
    calme: 1,
    place(i, s) {
      if (i >= (p.n ?? 30)) return;
      const w = RND[i],
        [Lx, Ly, Lz] = p.zone || [6, 3, 4],
        c = p.centre || [0, 0, 0],
        [t0, t1] = p.taille || [0.25, 0.5];
      s.p.set(c[0] + (w.a - 0.5) * Lx, c[1] + (w.b - 0.5) * Ly, c[2] + (w.c - 0.5) * Lz);
      s.s.setScalar(lerp(t0, t1, w.d));
      if (p.tourner !== false) s.q.copy(w.q);
      if (p.chaud != null) s.hot = val(p.chaud, i);
    },
    info: i => (i < (p.n ?? 30) ? p.survol?.({ cube: i }) : undefined),
  };
};
