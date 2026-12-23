/**
 * Des blocs de cubes rangés : `groupes:[{ cubes, colonnes, profondeur, x, y, z, taille }]`.
 * `restent` : au-delà de ce rang, les cubes s'envolent en éclats violets.
 */
import { val } from '../../outils/maths';
import { besoinGroupes, lireGroupes, rang, type GroupeLu } from '../groupes';
import type { FabriqueDeType } from '../contexte';

export const tas: FabriqueDeType = (p, n, Ctx) => {
  const { RND, box } = Ctx;

  let groupes: GroupeLu[] = [];
  return {
    besoin: () => besoinGroupes(p.groupes),
    info(i) {
      const g = groupes.find(g => rang(g.cubes, i) >= 0);
      return g && p.survol?.({ groupe: g.nom, rang: rang(g.cubes, i), cube: i });
    },
    repere: {
      get pose() {
        return Ctx.POSES[n]?.natifPoses ?? Ctx.POSES[n];
      },
    },
    place(i, s) {
      if (i === 0) groupes = lireGroupes(p.groupes);
      for (const [gi, g] of groupes.entries()) {
        const k = rang(g.cubes, i);
        if (k < 0) continue;
        s.g = g.nom ?? 'g' + gi;
        const t = g.taille ?? 1;
        box(s, k, g.colonnes, g.profondeur, t, g.x || 0, g.y || 0, g.z || 0, g.pas);
        if (g.chaud != null) s.hot = val(g.chaud, k);
        if (g.eclats) s.brk = val(g.eclats, k);
        if (g.restent != null && k >= g.restent) {
          const r = RND[i];
          s.p.y += 0.5 + r.a * 0.35;
          s.p.x += (r.b - 0.5) * 0.5;
          s.raw = 0.7;
          s.brk = 0.8;
          s.s.setScalar(t * 0.85);
          s.q.slerp(r.q, 0.6);
          s.tin = 1;
        }
        return;
      }
    },
  };
};
