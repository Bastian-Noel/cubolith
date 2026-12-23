/**
 * Six objets en glace, trois sur l'eau et trois dessous (voir objets/Objets3D.ts). Les cubes sont les plaques qui flottent autour.
 */
import type { FabriqueDeType } from '../contexte';

export const sculptures: FabriqueDeType = (p, n, Ctx) => {
  const { RND, SEA, UP } = Ctx;
  return {
    sous: 1,
    place(i, s) {
      const k = i - 52;
      if (k >= 0 && k < 3) {
        const [x, , , e] = Ctx.lieu(k);
        s.p.set(x, SEA - 0.02, 0);
        s.s.set(e * 1.75, 0.26, e * 1.75);
        s.q.setFromAxisAngle(UP, RND[i].a);
      } else if (k >= 3 && k < 17) {
        const w = RND[i],
          m = Ctx.lieu(0)[4];
        s.p.set((w.a - 0.5) * m, SEA - 0.03 - (k > 9 ? w.b * 2.6 : 0), -1.5 - w.c * 3);
        s.s.setScalar(0.14 + w.d * 0.24);
        s.raw = 1;
        s.q.copy(w.q);
      }
    },
  };
};
