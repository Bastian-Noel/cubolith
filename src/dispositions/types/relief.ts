/**
 * Une forme fermée en courbes de niveau, une marche par unité, qui fond d'un horizon à l'autre (voir objets/Relief.ts). Aucun cube.
 */
import type { FabriqueDeType } from '../contexte';

export const relief: FabriqueDeType = (p, n, Ctx) => {
  return { repere: { surIle: (...a) => Ctx.surIle(...a), horizon: () => Ctx.proj.h }, place() {} };
};
