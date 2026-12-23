/**
 * Les groupes de cubes d'une page « matrice » ou « tas ». Chaque groupe occupe une plage de numéros [début, fin[ :
 * d'une page à l'autre, le même numéro est le même cube. Sans `cubes`, la lib numérote à la suite, d'après la matrice ou `nombre`.
 */
import { val } from '../outils/maths';
import { lireMatrice, type Matrice } from './Matrice';

export type Plage = [number, number];
export interface GroupeLu {
  cubes: Plage | Plage[];
  [reglage: string]: any;
}

export const plages = (L: Plage | Plage[]): Plage[] => (typeof (L as Plage)[0] === 'number' ? [L as Plage] : (L as Plage[]));
/** Nombre de cubes d'une liste de plages. */
export const total = (L: Plage | Plage[]): number => plages(L).reduce((n, [a, b]) => n + b - a, 0);
/** Place du cube i dans une liste de plages (−1 : absent). */
export function rang(L: Plage | Plage[], i: number): number {
  let k = 0;
  for (const [a, b] of plages(L)) {
    if (i >= a && i < b) return k + i - a;
    k += b - a;
  }
  return -1;
}

function nombreDe(g: any, n: number): number {
  if (g.nombre != null) return g.nombre;
  const m = g.matrice as Matrice | undefined;
  if (m && (typeof m === 'string' || Array.isArray(m) || (m as any).couches != null || (m as any).remplir != null))
    return lireMatrice(m, 0).cases.length;
  throw new Error(
    `groupe ${g.nom ? `« ${g.nom} »` : n} : donne « cubes » (une plage), « nombre », ou une matrice qui dit combien de cubes elle contient`,
  );
}

/** Lit les groupes d'une page et numérote ceux qui n'ont pas de plage. */
export function lireGroupes(groupes: unknown): GroupeLu[] {
  const L = val(groupes as any) as any[];
  if (!Array.isArray(L)) throw new Error('groupes : il faut une liste [{ … }]');
  let suite = 0;
  return L.map((g, n) => {
    const cubes = g.cubes ?? [suite, suite + nombreDe(g, n)];
    for (const [, fin] of plages(cubes)) suite = Math.max(suite, fin);
    return g.cubes ? g : { ...g, cubes };
  });
}

/** Le plus grand numéro de cube utilisé. */
export const besoinGroupes = (groupes: unknown): number =>
  Math.max(0, ...lireGroupes(groupes).flatMap(g => plages(g.cubes).map(([, fin]) => fin)));
