/** L'état d'un cube à un instant : sa place, sa rotation, sa taille et ses canaux de matière. */
import * as THREE from 'three';
import { lerp, rng } from '../outils/maths';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Q = () => new THREE.Quaternion();
export const C = (h?: THREE.ColorRepresentation) => new THREE.Color(h);
export const HAUT = V(0, 1, 0);
/** Hauteur de la surface de l'eau. */
export const MER = -0.55;
/** Espacement par défaut entre deux cubes, en multiple de leur taille. */
export const PAS = 1.07;

/** Les canaux de matière, de 0 à 1 (tin : +1 violet, −1 vert). */
export const CANAUX_BASE = ['hot', 'brk', 'raw', 'melt', 'pale', 'berg', 'tin'] as const;
/** + la couleur propre à un cube : cr, cg, cb (rouge, vert, bleu de 0 à 1) et ca (sa force : 0 = aucune couleur propre). */
export const CANAUX = [...CANAUX_BASE, 'cr', 'cg', 'cb', 'ca'] as const;
export type Canal = (typeof CANAUX)[number];

export interface CubeEtat {
  /** position */ p: THREE.Vector3;
  /** rotation */ q: THREE.Quaternion;
  /** taille (x = 0 : absent) */ s: THREE.Vector3;
  /** chaleur */ hot: number;
  /** fissure : les coins se détachent */ brk: number;
  /** éclat brut : arêtes vives */ raw: number;
  /** fonte */ melt: number;
  /** givre */ pale: number;
  /** morceau de banquise */ berg: number;
  /** teinte : +1 violet, −1 vert */ tin: number;
  /** couleur propre au cube (rouge, vert, bleu) et sa force : 0 = aucune */ cr: number;
  cg: number;
  cb: number;
  ca: number;
  /** matériau, et celui vers lequel il va (0 : glace) */ mat: number;
  mat2: number;
  /** de l'un à l'autre, de 0 à 1 */ mix: number;
  /** ouverture du joint de banquise */ cell: number;
  /** nom du groupe de la place (sert à l'association automatique) */ g?: string;
}

/** Le matériau qu'on voit le plus sur un cube. */
export const materiauDe = (s: CubeEtat): number => (s.mix > 0.5 ? s.mat2 : s.mat);

/** Une liste d'états, avec les numéros des cubes présents (`ici`). */
export type Pose = CubeEtat[] & {
  ici: number[];
  /** association auto : la place, dans la page, du cube i */ natif?: number[];
  /** une image d'une recomposition en cours */ provisoire?: boolean;
  /** les places dans l'ordre où la page les écrit */ natifPoses?: CubeEtat[];
};

export const neuf = (): CubeEtat => ({
  p: V(),
  q: Q(),
  s: V(),
  hot: 0,
  brk: 0,
  raw: 0,
  melt: 0,
  pale: 0,
  berg: 0,
  tin: 0,
  cr: 0,
  cg: 0,
  cb: 0,
  ca: 0,
  mat: 0,
  mat2: 0,
  mix: 0,
  cell: 0,
});
export const vide = (s: CubeEtat): CubeEtat => {
  s.p.set(0, 0, 0);
  s.q.identity();
  s.s.set(0, 0, 0);
  for (const k of CANAUX) s[k] = 0;
  s.mat = s.mat2 = s.mix = 0;
  s.cell = 0;
  s.g = undefined;
  return s;
};
export const copie = (o: CubeEtat, s: CubeEtat): void => {
  o.p.copy(s.p);
  o.q.copy(s.q);
  o.s.copy(s.s);
  for (const k of CANAUX) o[k] = s[k];
  o.mat = s.mat;
  o.mat2 = s.mat2;
  o.mix = s.mix;
  o.g = s.g;
};

/** Le hasard propre à chaque cube : toujours le même pour un même numéro. */
export interface HasardCube {
  a: number;
  b: number;
  c: number;
  d: number;
  axis: THREE.Vector3;
  q: THREE.Quaternion;
}
export const hasards = (n: number): HasardCube[] => {
  const R = rng(11);
  return Array.from({ length: n }, () => ({
    a: R(),
    b: R(),
    c: R(),
    d: R(),
    axis: V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
    q: Q()
      .set(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5)
      .normalize(),
  }));
};

/** La forme de cassure de chaque cube : trois coins qui partent, un plan de coupe. */
export interface Cassure {
  code: number;
  rad: number[];
  coins: THREE.Vector3[];
  push: number[];
  axis: THREE.Vector3[];
}
export const cassures = (n: number): Cassure[] =>
  Array.from({ length: n }, (_, i) => {
    const g = rng(900 + i),
      par = g() < 0.4 ? 1 : -1,
      sh = Math.floor(g() * 4);
    const rad = [lerp(0.42, 0.62, g()), lerp(0.36, 0.58, g()), lerp(0.34, 0.52, g()), g() < 0.7 ? lerp(0.2, 0.38, g()) : 0.05];
    const coin = (k: number) => {
      const m = (k + sh) % 4,
        x = m < 2 ? 1 : -1,
        y = m % 2 ? -1 : 1;
      return V(x, y, x * y).multiplyScalar(par);
    };
    return {
      code: par * (1 + sh),
      rad,
      coins: [0, 1, 2].map(coin),
      push: [g(), g(), g()],
      axis: [0, 1, 2].map(() => V(g() - 0.5, g() - 0.5, g() - 0.5).normalize()),
    };
  });
