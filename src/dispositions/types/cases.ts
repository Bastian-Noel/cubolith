/**
 * Des cubes en colonnes et des cases vides pour ce qui était prévu : `groupes:[{ mesures, prevus, y, chaud }]`.
 * Au-delà du prévu, les cubes rougissent.
 */
import type { FabriqueDeType } from '../contexte';

export const cases: FabriqueDeType = (p, n, Ctx) => {
  const pas = p.pas ?? 0.665,
    H = p.hauteur ?? 3,
    cx = k => (((k / H) | 0) - (p.centre ?? 5.5)) * pas,
    cy = (g, k) => p.groupes[g].y + (k % H) * pas;
  return {
    besoin: () => p.groupes.reduce((s, G) => s + G.mesures, 0),
    info(i) {
      let d = 0;
      for (const [g, G] of p.groupes.entries()) {
        if (i < d + G.mesures) return p.survol?.({ groupe: g, rang: i - d, exces: i - d >= G.prevus });
        d += G.mesures;
      }
    },
    calme: 1,
    repere: { x: cx, y: cy },
    place(i, s) {
      let d = 0;
      for (let g = 0; g < p.groupes.length; g++) {
        const G = p.groupes[g];
        if (i < d + G.mesures) {
          const k = i - d;
          s.p.set(cx(k), cy(g, k), 0);
          s.s.setScalar(p.taille ?? 0.56);
          if (G.chaud != null) {
            s.hot = k < G.prevus ? G.chaud : 1;
            if (k >= G.prevus) s.s.setScalar(p.tailleExces ?? 0.6);
          }
          return;
        }
        d += G.mesures;
      }
    },
  };
};
