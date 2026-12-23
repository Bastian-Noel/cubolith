/**
 * Un tas de cubes par valeur : `valeurs:[3,5,2]` donne 3, 5 et 2 cubes.
 * `taille` (.5), `ecart` entre colonnes (1,4 × taille), `pas` entre cubes (1,07 × taille), `chaud:(colonne, rang, valeur) => 0 à 1`.
 */
import { val } from '../../outils/maths';
import type { FabriqueDeType } from '../contexte';

export const colonnes: FabriqueDeType = (p, n, Ctx) => {
  const { RND, UP, P } = Ctx;

  const liste = () => {
    const L: any[] = [];
    (p.valeurs || []).forEach((v, m) => {
      for (let k = 0; k < Math.round(v); k++) L.push([m, k]);
    });
    return L;
  };
  let L: any = null;
  return {
    besoin: () => (p.valeurs || []).reduce((s, v) => s + Math.max(0, Math.round(v)), 0),
    calme: 1,
    plat: 1,
    place(i, s) {
      if (i === 0) L = liste();
      const q = (L ??= liste())[i];
      if (!q) return;
      const [m, k] = q,
        t = p.taille ?? 0.5,
        e = p.ecart ?? t * 1.4,
        n = p.valeurs.length;
      s.p.set((p.x || 0) + (m - (n - 1) / 2) * e, (p.y || 0) + k * (p.pas ?? t * P) + t / 2, p.z || 0);
      s.s.setScalar(t);
      if (p.chaud != null) s.hot = val(p.chaud, m, k, p.valeurs[m]);
      s.q.setFromAxisAngle(UP, (RND[i].a - 0.5) * (p.desordre ?? 0.1));
    },
    info(i) {
      const q = (L ??= liste())[i];
      return q && p.survol?.({ colonne: q[0], valeur: p.valeurs[q[0]] });
    },
  };
};
