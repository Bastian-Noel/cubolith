/** La forme du vase de l'atelier kintsugi. */
/** Rayon de chaque anneau, du pied au col. */
const RAYONS = [1, 1.35, 1.75, 1.95, 1.9, 1.6, 1.15, 0.85, 1.1];
export const TAILLE = 0.5;
export const PLACES = RAYONS.flatMap((r, etage) => {
  const n = Math.round((2 * Math.PI * r) / (TAILLE * 1.04));
  return Array.from({ length: n }, (_, k) => {
    const angle = ((k + (etage % 2) / 2) / n) * 2 * Math.PI;
    return { p: [Math.sin(angle) * r, (etage - 4) * TAILLE, Math.cos(angle) * r], tour: angle };
  });
});
