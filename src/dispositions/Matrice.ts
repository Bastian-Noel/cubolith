/**
 * Disposition « matrice » : des cubes rangés dans une grille 3D que l'on décrit comme on la voit.
 *
 * Sens de lecture : une rangée va de gauche à droite, les rangées vont de l'arrière vers l'avant,
 * les couches montent du bas vers le haut. Les cubes sont numérotés dans cet ordre (les trous ne comptent pas).
 *
 * Écritures acceptées pour une matrice :
 *   '#####/##.##'            texte : # = cube, . = trou, / = rangée suivante, | = couche suivante
 *   [1,1,1,1]                une rangée
 *   [[1,1,1,1],[1,1,0,1]]    une couche de deux rangées (0 = trou)
 *   [[1,1,1,1],3]            un nombre après une rangée : la répète (ici 3 rangées au total)
 *   [[[1,1],[1,1]],2]        un nombre après une couche : la répète (ici 2 couches)
 *   {plan:[5,4]}             grille pleine de 5 colonnes × 4 rangées, autant de couches qu'il faut pour les cubes du groupe
 *   {plan:[5,4],couches:2}   deux couches pleines
 *   {plan:[5,4],remplir:41}  41 cubes seulement (la dernière couche est incomplète)
 */
import type { CubeEtat } from '../scene/etat';
import { PAS } from '../scene/etat';
import { val } from '../outils/maths';
import { besoinGroupes, lireGroupes, rang, total, type GroupeLu } from './groupes';

export type Matrice = string | number[] | unknown[] | { plan: [number, number]; couches?: number; remplir?: number };

/** Les cases occupées, dans l'ordre de numérotation, et les dimensions de la grille. */
export interface Cases {
  w: number;
  d: number;
  h: number;
  cases: [number, number, number][];
}

const estTableau = (x: unknown): x is unknown[] => Array.isArray(x);
const profondeur = (x: unknown): number => (estTableau(x) ? 1 + Math.max(0, ...x.filter(estTableau).map(profondeur)) : 0);

/** Un nombre qui suit un élément le répète : [a, 3] devient [a, a, a]. */
function repeter<T>(liste: unknown[]): T[] {
  const sortie: unknown[] = [];
  for (const e of liste) {
    if (typeof e === 'number' && sortie.length && estTableau(sortie[sortie.length - 1])) {
      const dernier = sortie[sortie.length - 1];
      for (let k = 1; k < e; k++) sortie.push(dernier);
    } else sortie.push(e);
  }
  return sortie as T[];
}

const ligneTexte = (t: string): number[] => [...t.replace(/\s/g, '')].map(c => (c === '#' || c === '1' ? 1 : 0));

/** Remet n'importe quelle écriture sous la forme couches → rangées → cases (0 ou 1). */
function normaliser(m: Matrice, n: number): number[][][] {
  if (typeof m === 'string') return m.split('|').map(c => c.split('/').map(ligneTexte));
  if (estTableau(m)) {
    const p = profondeur(m);
    if (p <= 1) return [[(m as number[]).map(v => (v ? 1 : 0))]];
    if (p === 2) return [repeter<number[]>(m).map(r => r.map(v => (v ? 1 : 0)))];
    return repeter<number[][]>(m).map(c => repeter<number[]>(c).map(r => r.map(v => (v ? 1 : 0))));
  }
  const [w, d] = m.plan;
  const couches = m.couches ?? Math.ceil((m.remplir ?? n) / (w * d));
  let reste = m.remplir ?? (m.couches != null ? w * d * couches : n);
  return Array.from({ length: couches }, () => Array.from({ length: d }, () => Array.from({ length: w }, () => (reste-- > 0 ? 1 : 0))));
}

/** Lit une matrice. `n` : le nombre de cubes du groupe, pour {plan} sans `couches` ni `remplir`. */
export function lireMatrice(m: Matrice, n: number): Cases {
  const couches = normaliser(m, n);
  const w = Math.max(1, ...couches.flatMap(c => c.map(r => r.length)));
  const d = Math.max(1, ...couches.map(c => c.length));
  const cases: [number, number, number][] = [];
  couches.forEach((c, cy) =>
    c.forEach((r, cz) =>
      r.forEach((v, cx) => {
        if (v) cases.push([cx, cz, cy]);
      }),
    ),
  );
  return { w, d, h: couches.length, cases };
}

/** Place le cube numéro k d'un groupe : même formule que le moteur d'origine, pour un rendu identique. */
export function placerCase(s: CubeEtat, c: Cases, k: number, taille: number, x: number, y: number, z: number, pas: number): void {
  if (k >= c.cases.length)
    throw new Error(
      `matrice : le groupe a plus de cubes (${k + 1} ou plus) que la matrice n'a de cases (${c.cases.length}). Ajuste "cubes" ou la matrice.`,
    );
  const [cx, cz, cy] = c.cases[k];
  s.p.set(x + (cx - (c.w - 1) / 2) * pas, y + cy * pas, z + (cz - (c.d - 1) / 2) * pas);
  s.s.setScalar(taille);
}

// ── le type de page « matrice » ─────────────────────────────────────────────────────────────────

/**
 * Un groupe : { cubes:[0,40] ou [[50,52],[0,8]] (facultatif : voir groupes.ts), matrice, taille, pas, x, y, z, chaud, eclats, restent }.
 * `matrice` : voir plus haut. Pour rester compatible : `colonnes` + `profondeur` valent {plan:[colonnes, profondeur]}.
 * `chaud` et `eclats` : un nombre, ou une fonction du numéro du cube dans le groupe.
 * `restent` : les cubes au-delà de ce numéro s'envolent en éclats violets.
 */
export function typeMatrice(p: any, n: number, { POSES, RND }: { POSES: () => any[]; RND: any[] }) {
  let groupes: GroupeLu[] = [],
    cases: Cases[] = [];
  return {
    besoin: () => besoinGroupes(p.groupes),
    repere: {
      get pose() {
        const P: any = POSES()[n];
        return P?.natifPoses ?? P;
      },
    },
    info(i: number) {
      const g = groupes.find(g => rang(g.cubes, i) >= 0);
      return g && p.survol?.({ groupe: g.nom, rang: rang(g.cubes, i), cube: i });
    },
    place(i: number, s: CubeEtat) {
      if (i === 0) {
        groupes = lireGroupes(p.groupes);
        cases = groupes.map(g => lireMatrice(g.matrice ?? { plan: [g.colonnes, g.profondeur] }, total(g.cubes)));
      }
      for (const [gi, g] of groupes.entries()) {
        const k = rang(g.cubes, i);
        if (k < 0) continue;
        s.g = g.nom ?? 'g' + gi;
        const t = g.taille ?? 1;
        placerCase(s, cases[gi], k, t, g.x || 0, g.y || 0, g.z || 0, g.pas ?? t * PAS);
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
}
