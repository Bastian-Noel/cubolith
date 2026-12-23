/**
 * Des parts d'un tout, en anneau : `parts:[{ nom, valeur, couleur }]`. Chaque part reçoit un nombre de cubes proportionnel à sa valeur.
 * `n` cubes par tour (60), `rayon` (2.4), `tours` (nombre d'anneaux empilés, 1), `taille` (calculée), `couche` (vrai : posé à plat).
 */
import type { FabriqueDeType } from '../contexte';

/** Répartit n cubes entre les parts : la somme est exacte (plus forts restes). */
export function repartir(valeurs: number[], n: number): number[] {
  const total = valeurs.reduce((s, v) => s + v, 0);
  if (!(total > 0) || valeurs.some(v => v < 0)) throw new Error('anneau : les valeurs doivent être positives, et leur somme aussi');
  const brut = valeurs.map(v => (v / total) * n),
    sortie = brut.map(Math.floor),
    restes = brut.map((b, i) => [b - sortie[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  let manque = n - sortie.reduce((s, v) => s + v, 0);
  for (const [, i] of restes) if (manque-- > 0) sortie[i]++;
  return sortie;
}

export const anneau: FabriqueDeType = (p, _n, { UP }) => {
  const parts = () => (p.parts || []) as { nom?: string; valeur: number }[],
    n = () => p.n ?? 60,
    tours = () => p.tours ?? 1;
  let bornes: number[] = [];
  const partDe = (k: number) => bornes.findIndex(b => k < b);
  return {
    calme: 1,
    besoin: () => n() * tours(),
    place(i, s) {
      if (i === 0) {
        let d = 0;
        bornes = repartir(
          parts().map(q => q.valeur),
          n(),
        ).map(c => (d += c));
      }
      const N = n();
      if (i >= N * tours()) return;
      const k = Math.floor(i / tours()),
        etage = i % tours(),
        r = p.rayon ?? 2.4,
        t = p.taille ?? ((2 * Math.PI * r) / N) * 0.9,
        a = (k / N) * 2 * Math.PI,
        haut = (etage - (tours() - 1) / 2) * t * 1.07;
      if (p.couche === false) s.p.set(Math.sin(a) * r, Math.cos(a) * r, haut);
      else s.p.set(Math.sin(a) * r, haut, Math.cos(a) * r);
      if (p.couche !== false) s.q.setFromAxisAngle(UP, a);
      s.s.setScalar(t);
      s.g = parts()[partDe(k)]?.nom ?? 'part' + partDe(k);
    },
    info(i) {
      const q = i < n() * tours() ? parts()[partDe(Math.floor(i / tours()))] : undefined;
      return q && p.survol?.({ nom: q.nom, valeur: q.valeur });
    },
  };
};
