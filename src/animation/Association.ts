/**
 * L'association : quel cube de la page d'avant devient quelle place de la page d'après.
 *
 * Par défaut (`association:'cle'`), le cube numéro k va à la place numéro k : c'est le site qui numérote.
 * Avec `association:'auto'`, la lib choisit : chaque cube présent va à la place la plus proche, de façon que
 * la somme des trajets soit la plus courte (affectation de distance minimale, algorithme hongrois).
 * En 2D, des trajets droits de somme minimale ne se croisent jamais ; en 3D, la somme est minimale, sans garantie de non-croisement.
 *
 * Les cubes se rangent par groupe : un cube d'un groupe `nom` ne va que vers une place du même groupe (`s.g`, posé par la disposition).
 * Ce qui n'a pas de partenaire : une place en trop (un cube naît d'un cube absent), un cube en trop (il va vers une place absente et disparaît).
 *
 * Le résultat est une permutation : `slot[i]` = le numéro, dans la page, de la place que prend le cube i.
 */
import type { CubeEtat } from '../scene/etat';

export interface ResultatAssociation {
  /** pour chaque cube, le rang de sa place dans la page d'après */ slot: number[];
  /** nombre de cubes présents associés à une place présente */ paires: number;
}

const present = (s: CubeEtat) => s.s.x > 0 && !s.berg;
const groupe = (s: CubeEtat) => s.g ?? '';

/** Affectation de coût minimal, n lignes ≤ m colonnes (algorithme hongrois, O(n²m)). `c` est rangée ligne par ligne. */
export function hongrois(c: Float64Array, n: number, m: number): Int32Array {
  const u = new Float64Array(n + 1),
    v = new Float64Array(m + 1),
    p = new Int32Array(m + 1),
    way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Float64Array(m + 1).fill(Infinity),
      utilise = new Uint8Array(m + 1);
    do {
      utilise[j0] = 1;
      const i0 = p[j0];
      let delta = Infinity,
        j1 = 0;
      for (let j = 1; j <= m; j++)
        if (!utilise[j]) {
          const cur = c[(i0 - 1) * m + (j - 1)] - u[i0] - v[j];
          if (cur < minv[j]) {
            minv[j] = cur;
            way[j] = j0;
          }
          if (minv[j] < delta) {
            delta = minv[j];
            j1 = j;
          }
        }
      for (let j = 0; j <= m; j++) {
        if (utilise[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else minv[j] -= delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0);
  }
  const rep = new Int32Array(n).fill(-1);
  for (let j = 1; j <= m; j++) if (p[j]) rep[p[j] - 1] = j - 1;
  return rep;
}

/** Appariement rapide pour les très grands groupes : on range les deux listes le long de x, puis z, puis y, et on les met en face. */
function rapide(ra: number[], rb: number[], A: CubeEtat[], B: CubeEtat[]): [number, number][] {
  const cle = (s: CubeEtat) => [Math.round(s.p.x * 4), Math.round(s.p.z * 4), s.p.y];
  const tri = (r: number[], L: CubeEtat[]) =>
    [...r].sort((a, b) => {
      const x = cle(L[a]),
        y = cle(L[b]);
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || a - b;
    });
  const ta = tri(ra, A),
    tb = tri(rb, B),
    k = Math.min(ta.length, tb.length),
    out: [number, number][] = [];
  for (let i = 0; i < k; i++) out.push([ta[Math.floor((i * ta.length) / k)], tb[Math.floor((i * tb.length) / k)]]);
  return out;
}

/**
 * Associe les cubes d'une page (`A`, déjà rangée : A[i] est le cube i) aux places d'une page (`B`, rangée comme la page l'écrit).
 * `maxExact` : au-delà de ce nombre de couples possibles dans un groupe, on passe à l'appariement rapide (90 000 : 300 × 300).
 */
export function associer(A: CubeEtat[], B: CubeEtat[], { maxExact = 90000 }: { maxExact?: number } = {}): ResultatAssociation {
  const N = A.length;
  if (B.length !== N) throw new Error(`association : ${N} cubes d'un côté, ${B.length} places de l'autre`);
  const slot = new Array<number>(N).fill(-1);
  const groupesA = new Map<string, number[]>(),
    groupesB = new Map<string, number[]>();
  const libresA: number[] = [],
    libresB: number[] = [];
  for (let i = 0; i < N; i++) {
    if (present(A[i])) {
      const g = groupe(A[i]);
      (groupesA.get(g) ?? groupesA.set(g, []).get(g)!).push(i);
    } else libresA.push(i);
    if (present(B[i])) {
      const g = groupe(B[i]);
      (groupesB.get(g) ?? groupesB.set(g, []).get(g)!).push(i);
    } else libresB.push(i);
  }
  /** Les couples (cube, place) de distance totale minimale entre deux listes de numéros. */
  const apparier = (ra: number[], rb: number[]): [number, number][] => {
    if (!ra.length || !rb.length) return [];
    if (ra.length * rb.length > maxExact) return rapide(ra, rb, A, B);
    const transpose = ra.length > rb.length,
      n = transpose ? rb.length : ra.length,
      m = transpose ? ra.length : rb.length;
    const c = new Float64Array(n * m);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = transpose ? A[ra[j]] : A[ra[i]],
          b = transpose ? B[rb[i]] : B[rb[j]];
        c[i * m + j] = Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y, a.p.z - b.p.z);
      }
    const rep = hongrois(c, n, m),
      out: [number, number][] = [];
    for (let i = 0; i < n; i++) out.push(transpose ? [ra[rep[i]], rb[i]] : [ra[i], rb[rep[i]]]);
    return out;
  };
  let perdus: number[] = [],
    nes: number[] = [];
  let paires = 0;
  const lier = (couples: [number, number][], ra: number[], rb: number[]) => {
    const prisA = new Set<number>(),
      prisB = new Set<number>();
    for (const [i, k] of couples) {
      slot[i] = k;
      prisA.add(i);
      prisB.add(k);
      paires++;
    }
    return [ra.filter(i => !prisA.has(i)), rb.filter(k => !prisB.has(k))] as const;
  };
  const noms = new Set([...groupesA.keys(), ...groupesB.keys()]);
  for (const g of [...noms].sort()) {
    const ra = groupesA.get(g) ?? [],
      rb = groupesB.get(g) ?? [];
    const [pa, pb] = lier(apparier(ra, rb), ra, rb);
    perdus.push(...pa);
    nes.push(...pb);
  }
  // ce qui reste après les groupes (un groupe qui n'existe que d'un côté, ou en nombre différent) s'apparie entre groupes
  if (perdus.length && nes.length) [perdus, nes] = lier(apparier(perdus, nes), perdus, nes).map(x => [...x]) as [number[], number[]];
  // une place en trop reçoit un cube absent (il naît d'un voisin) ; à défaut, un cube en trop (qui part se placer là)
  const cubesLibres = [...libresA];
  for (const k of nes) {
    const c = cubesLibres.length ? cubesLibres.shift()! : perdus.shift()!;
    slot[c] = k;
  }
  // un cube en trop va vers une place absente (il disparaît)
  for (const c of perdus) slot[c] = libresB.shift()!;
  for (const c of cubesLibres) slot[c] = libresB.shift()!;
  return { slot, paires };
}

/** Range une page selon une permutation : le cube i reçoit la place `slot[i]`. Sans permutation, rend la page telle quelle. */
export function appliquer<T extends CubeEtat[]>(nat: T, slot: number[] | null | undefined): T {
  if (!slot) return nat;
  const L: any = slot.map(k => nat[k]);
  L.ici = L.map((s: CubeEtat, i: number) => (s.s.x || s.berg ? i : -1)).filter((i: number) => i >= 0);
  L.natif = slot; // L.natif[i] : le rang, dans la page, de la place du cube i
  L.natifPoses = nat; // les places dans l'ordre où la page les écrit
  return L;
}
