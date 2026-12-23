/**
 * Un cube étiré par valeur.
 * Simple : `valeurs:[3,5,2]`, `ecart` (.3), `hauteur` d'une unité (.1), `largeur`, `profondeur` (.235), `seuil` (au-dessus, la barre chauffe).
 * Complet : `series:[{ valeurs, y }]`, `x(j, g)`, `hauteur(v, j, g)`, `forme(j, g, v)` qui rend { largeur, profondeur, chaud, teinte }, `signe` (barres de part et d'autre de y).
 */
import { val } from '../../outils/maths';
import type { FabriqueDeType } from '../contexte';

export const barres: FabriqueDeType = (p, n, Ctx) => {
  const SER = () => p.series || [{ valeurs: p.valeurs || [], y: p.y ?? 0 }],
    X = (j, g) => (typeof p.x === 'function' ? p.x(j, g) : (j - (SER()[g].valeurs.length - 1) / 2) * (p.ecart ?? 0.3) + (p.x || 0)),
    H = (v, j, g) => (typeof p.hauteur === 'function' ? p.hauteur(v, j, g) : Math.abs(v) * (p.hauteur ?? 0.1));
  const ou = i => {
    let d = 0;
    const S = SER();
    for (let g = 0; g < S.length; g++) {
      const n = S[g].valeurs.length;
      if (i < d + n) return [g, i - d];
      d += n;
    }
    return null;
  };
  return {
    besoin: () => SER().reduce((s, g) => s + g.valeurs.length, 0),
    calme: 1,
    plat: 1,
    elargir: p.elargir ? 1 : 0,
    place(i, s) {
      const t = ou(i);
      if (!t) return;
      const [g, j] = t,
        S = SER()[g],
        v = S.valeurs[j],
        h = H(v, j, g),
        y = val(S.y) || 0,
        f = p.forme?.(j, g, v) || {};
      s.p.set(X(j, g), p.signe ? y + (Math.sign(v) * h) / 2 : y + h / 2, p.z || 0);
      s.s.set(f.largeur ?? p.largeur ?? 0.235, h, f.profondeur ?? p.profondeur ?? 0.235);
      if (f.chaud) s.hot = f.chaud;
      else if (p.seuil != null && v > p.seuil) s.hot = 1; // au-dessus du seuil, la barre chauffe
      if (f.teinte) s.tin = f.teinte;
    },
    info(i) {
      const t = ou(i);
      return t && p.survol?.({ serie: t[0], index: t[1], valeur: SER()[t[0]].valeurs[t[1]] });
    },
  };
};
