/**
 * Une grille de valeurs vue comme un paysage : `valeurs:[[2, 5, 3], [4, 8, 6]]`, une rangée par ligne, de l'arrière vers l'avant.
 * `hauteur` d'une unité (.2), `taille` (.5), `ecart` (1,06 × taille), `seuil` (au-dessus, la case chauffe).
 */
import type { FabriqueDeType } from '../contexte';

export const surface: FabriqueDeType = p => {
  const lignes = (): number[][] => {
    if (!Array.isArray(p.valeurs) || !p.valeurs.every(Array.isArray))
      throw new Error('surface : valeurs doit être un tableau de rangées [[…], […]]');
    return p.valeurs;
  };
  const largeur = () => Math.max(1, ...lignes().map(l => l.length));
  return {
    calme: 1,
    plat: 1,
    besoin: () => lignes().length * largeur(),
    place(i, s) {
      const L = lignes(),
        w = largeur(),
        x = i % w,
        z = (i / w) | 0,
        v = L[z]?.[x];
      if (v == null) return;
      const t = p.taille ?? 0.5,
        e = p.ecart ?? t * 1.06,
        h = Math.max(0.04, Math.abs(v) * (p.hauteur ?? 0.2));
      s.p.set((p.x || 0) + (x - (w - 1) / 2) * e, (p.y || 0) + h / 2, (p.z || 0) + (z - (L.length - 1) / 2) * e);
      s.s.set(t, h, t);
      if (p.seuil != null && v > p.seuil) s.hot = 1;
    },
    info(i) {
      const w = largeur(),
        v = lignes()[(i / w) | 0]?.[i % w];
      return v == null ? undefined : p.survol?.({ ligne: (i / w) | 0, colonne: i % w, valeur: v });
    },
  };
};
