/**
 * Des milliers de lames, une par jour (voir objets/Lames.ts). `tri` range les jours chauds par année. Aucun cube.
 */
import type { FabriqueDeType } from '../contexte';

export const lames: FabriqueDeType = (p, n, Ctx) => {
  const { CX, RZ } = Ctx;
  return { field: 1, tri: p.tri ? 1 : 0, repere: { x: CX, z: RZ }, place() {} };
};
