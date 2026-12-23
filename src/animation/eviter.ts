/**
 * Évite que les cubes se traversent pendant un passage.
 *
 * Avant le passage, on parcourt tous les trajets à quelques instants, et on écarte peu à peu les cubes qui se touchent.
 * Le résultat est un écart fixe par cube, appliqué en cloche (nul au départ et à l'arrivée) : le passage se rejoue pareil dans les deux sens.
 */
const INSTANTS = 14;
const TOURS = 10;

export interface Trajets {
  /** nombre de cubes */ n: number;
  /** place du cube i à l'avancement u : écrit [x, y, z, poids de l'écart de 0 à 1] */ place(i: number, u: number, sortie: number[]): void;
  /** rayon du cube i (0 : absent) */ rayon(i: number): number;
}

/**
 * De quel côté pousser deux cubes : en travers de leur mouvement relatif, sinon ils se suivraient sans jamais se laisser passer.
 * Rend la direction (de longueur 1) et la distance déjà gagnée dans cette direction.
 */
function cote(dx: number, dy: number, dz: number, vx: number, vy: number, vz: number): [number, number, number, number] {
  const v = Math.hypot(vx, vy, vz);
  if (v > 1e-3) {
    const s = (dx * vx + dy * vy + dz * vz) / (v * v);
    dx -= s * vx;
    dy -= s * vy;
    dz -= s * vz;
  }
  const d = Math.hypot(dx, dy, dz);
  if (d > 0.02) return [dx / d, dy / d, dz / d, d];
  // pile en face : on passe à droite, ou devant si le mouvement est vertical
  const l = Math.hypot(vx, vz);
  return l > 1e-3 ? [-vz / l, 0, vx / l, 0] : [0, 0, 1, 0];
}

/** Rend l'écart de chaque cube : [x0, y0, z0, x1, …]. */
export function eviter({ n, place, rayon }: Trajets): Float32Array {
  const ecart = new Float32Array(n * 3),
    P = new Float32Array(n * INSTANTS * 4),
    ids: number[] = [],
    q = [0, 0, 0, 0];
  let grand = 0;
  for (let i = 0; i < n; i++) if (rayon(i) > 0) (ids.push(i), (grand = Math.max(grand, rayon(i))));
  if (!grand) return ecart;
  for (let k = 0; k < INSTANTS; k++)
    for (const i of ids) {
      place(i, (k + 1) / (INSTANTS + 1), q);
      P.set(q, (k * n + i) * 4);
    }
  /* le mouvement relatif de i et j autour de l'instant k, sur l'axe d */
  const elan = (k: number, i: number, j: number, d: number) => {
    const a = Math.max(0, k - 1) * n,
      b = Math.min(INSTANTS - 1, k + 1) * n;
    return P[(b + i) * 4 + d] - P[(a + i) * 4 + d] - P[(b + j) * 4 + d] + P[(a + j) * 4 + d];
  };
  const pas = grand * 2.2; // côté d'une case de tri : deux cubes qui se touchent sont dans des cases voisines
  for (let tour = 0; tour < TOURS; tour++) {
    let touches = 0;
    for (let k = 0; k < INSTANTS; k++) {
      const lieu = (i: number, d: number) => P[(k * n + i) * 4 + d] + ecart[i * 3 + d] * P[(k * n + i) * 4 + 3],
        cases = new Map<string, number[]>();
      for (const i of ids) {
        const cle = [0, 1, 2].map(d => Math.floor(lieu(i, d) / pas)).join();
        (cases.get(cle) ?? cases.set(cle, []).get(cle)!).push(i);
      }
      for (const [cle, L] of cases) {
        const [cx, cy, cz] = cle.split(',').map(Number);
        for (let v = 0; v < 27; v++) {
          const M = cases.get([cx + (v % 3) - 1, cy + (((v / 3) | 0) % 3) - 1, cz + ((v / 9) | 0) - 1].join());
          if (!M) continue;
          for (const i of L)
            for (const j of M) {
              if (j <= i) continue;
              const wi = P[(k * n + i) * 4 + 3],
                wj = P[(k * n + j) * 4 + 3];
              if (wi + wj < 0.15) continue; // tous deux presque arrivés : on ne touche plus à leur place
              const dx = lieu(i, 0) - lieu(j, 0),
                dy = lieu(i, 1) - lieu(j, 1),
                dz = lieu(i, 2) - lieu(j, 2),
                min = (rayon(i) + rayon(j)) * 1.05;
              if (Math.hypot(dx, dy, dz) >= min) continue;
              const [ex, ey, ez, d] = cote(dx, dy, dz, elan(k, i, j, 0), elan(k, i, j, 1), elan(k, i, j, 2)),
                f = (min - d) * 0.5;
              touches++;
              [ex, ey, ez].forEach((x, a) => {
                ecart[i * 3 + a] += x * f * wi;
                ecart[j * 3 + a] -= x * f * wj;
              });
            }
        }
      }
    }
    if (!touches) break;
  }
  return ecart;
}
