/**
 * Une colonne de cubes par catégorie, avant et après : `categories:[{ nom, avant, apres }]`.
 * Les cubes en trop flottent au-dessus, cassés et rouges.
 */
import type { FabriqueDeType } from '../contexte';

export const piles: FabriqueDeType = (p, n, Ctx) => {
  const { RND, UP } = Ctx;

  let S;
  const dn = () => (p.categories ? p.categories.map(k => [k.nom, k.avant, k.apres]) : p.donnees),
    slots = () => {
      const keep: any[] = [],
        lost = [];
      dn().forEach(([, a, b], m) => {
        for (let k = 0; k < a; k++) (k < b ? keep : lost).push([m, k, k >= b]);
      });
      return [...keep, ...lost];
    };
  return {
    besoin: () => slots().length,
    info(i) {
      const q = (S ??= slots())[i];
      return q && p.survol?.({ categorie: dn()[q[0]][0], rang: q[1], perdu: q[2] });
    },
    place(i, s) {
      if (i === 0) S = slots();
      const q = (S ??= slots())[i];
      if (!q) return;
      const [m, k, l] = q,
        c = (dn().length - 1) / 2;
      s.p.set((m - c) * (p.ecart ?? 1.22), (k - (p.bas ?? 5)) * (p.pas ?? 0.74) + (l ? (p.saut ?? 0.34) : 0) - 0.1, 0);
      s.s.setScalar(l ? (p.taillePerdu ?? 0.6) : (p.taille ?? 0.7));
      if (l) {
        s.raw = 0.75;
        s.brk = 0.7;
        s.hot = 1;
        s.q.slerp(RND[i].q, 0.5);
      } else s.q.setFromAxisAngle(UP, (RND[i].a - 0.5) * 0.25);
    },
  };
};
