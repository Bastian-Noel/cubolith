/**
 * Des cubes placés un par un : `places:[[x, y, z], …]`, ou `[{ p:[x, y, z], taille, chaud, tour }]`, ou `place:(i) => …` avec `n`.
 * `taille` (.5) sert à ceux qui n'en donnent pas.
 */
import type { FabriqueDeType } from '../contexte';

export const libre: FabriqueDeType = (p, _n, { UP }) => {
  const nombre = () => p.places?.length ?? p.n ?? 0,
    lire = (i: number) => {
      const q = p.places ? p.places[i] : p.place(i);
      return Array.isArray(q) ? { p: q } : q;
    };
  return {
    calme: 1,
    besoin: nombre,
    place(i, s) {
      if (i >= nombre()) return;
      const q = lire(i);
      if (!q) return;
      if (!Array.isArray(q.p) || q.p.length !== 3) throw new Error(`libre : la place ${i} doit être [x, y, z] ou { p:[x, y, z], … }`);
      s.p.fromArray(q.p);
      const t = q.taille ?? p.taille ?? 0.5;
      if (Array.isArray(t)) s.s.fromArray(t);
      else s.s.setScalar(t);
      if (q.chaud != null) s.hot = q.chaud;
      if (q.tour != null) s.q.setFromAxisAngle(UP, q.tour);
      s.g = q.groupe;
    },
    info: i => (i < nombre() ? p.survol?.({ cube: i }) : undefined),
  };
};
