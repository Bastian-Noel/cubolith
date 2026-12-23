/**
 * Les effets nommés d'un passage : comment les cubes vont de la page précédente à celle-ci.
 *
 * Sur une page : `effet:'tourbillon'`, ou avec des réglages `effet:{type:'tourbillon', angle:3}`, ou plusieurs `effet:['vague', {type:'saut', hauteur:2}]`,
 * ou une fonction `effet:(cube, x) => …`. Les effets s'ajoutent au mouvement de base (les cubes glissent d'une place à l'autre, avec un petit éclat).
 * Tous valent zéro au début et à la fin du passage : les pages d'arrivée ne changent pas.
 *
 * Deux sortes :
 *  - un effet de mouvement agit sur chaque cube pendant le passage ;
 *  - un effet de départ (`vague`, `ligne`, `hasard`, `ordre`) règle quand chaque cube se met en route.
 *
 * Catalogue : eclater, tourbillon, saut, dissoudre, envol ; vague, ligne, hasard, ordre. (« fonte » et « regel » visent un groupe de 12 cubes au plus :
 * `effet:{type:'fonte', groupe:'perdus'}` ; sans groupe, les cubes 40 à 51.) Pour en ajouter un : `histoire().effet('mon-effet', (reglages) => (cube, x) => { … })`.
 */
import * as THREE from 'three';
import { clamp } from '../outils/maths';
import type { CubeEtat, HasardCube } from '../scene/etat';

/** Ce que reçoit un effet de mouvement, pour chaque cube et à chaque image. */
export interface ContexteEffet {
  /** avancement du passage entier, de 0 à 1 */ u: number;
  /** avancement de ce cube (il part plus ou moins tard), de 0 à 1 */ k: number;
  /** le même, adouci (départ et arrivée en douceur) */ e: number;
  /** vaut 0 au départ et à l'arrivée, 1 au milieu : de quoi faire un mouvement qui revient */ bosse: number;
  /** numéro du cube */ i: number;
  /** nombre de cubes */ n: number;
  /** son état sur la page d'avant et sur celle d'après */ A: CubeEtat;
  B: CubeEtat;
  /** ses hasards fixes (a, b, c, d entre 0 et 1, un axe) */ r: HasardCube;
  /** temps, en secondes */ t: number;
  /** vecteur et rotation de travail, à réutiliser (rien à allouer) */ tv: THREE.Vector3;
  tq: THREE.Quaternion;
}
/** Un effet de mouvement : modifie l'état `c` du cube déjà placé par le mouvement de base. */
export type Effet = (c: CubeEtat, x: ContexteEffet) => void;
/** Un effet de départ : le moment où le cube se met en route, de 0 (tout de suite) à 1 (en dernier). */
export type Depart = (i: number, A: CubeEtat, B: CubeEtat, r: HasardCube, n: number, d0?: number) => number | null | undefined;

export interface EffetFabrique {
  apres?: Effet;
  retard?: Depart;
}
export type Fabrique = (reglages: any) => Effet | EffetFabrique;
export type SpecEffet = string | { type: string; [k: string]: unknown } | Effet;

const absent = (a: CubeEtat, b: CubeEtat) => (a.s.x > 0 ? a : b).p;

const CATALOGUE = new Map<string, Fabrique>([
  // éclats supplémentaires : les cubes s'écartent plus, tournent, se fissurent
  [
    'eclater',
    ({ force = 1 } = {}) =>
      (c, x) => {
        c.p.addScaledVector(x.r.axis, x.bosse * (1.5 + x.r.c * 2) * force);
        c.brk = Math.max(c.brk, Math.min(1, x.bosse * 1.4));
        c.raw = Math.max(c.raw, x.bosse * 0.8);
        c.q.multiply(x.tq.setFromAxisAngle(x.r.axis, x.bosse * 2 * force));
      },
  ],
  // les cubes tournent autour de l'axe vertical de la scène, puis reviennent à leur place
  [
    'tourbillon',
    ({ angle = Math.PI, centre = [0, 0] } = {}) =>
      (c, x) => {
        const a = angle * x.bosse,
          co = Math.cos(a),
          si = Math.sin(a),
          dx = c.p.x - centre[0],
          dz = c.p.z - centre[1];
        c.p.x = centre[0] + dx * co + dz * si;
        c.p.z = centre[1] - dx * si + dz * co;
        c.q.multiply(x.tq.set(0, Math.sin(-a / 2), 0, Math.cos(-a / 2)));
      },
  ],
  // chaque cube saute et retombe
  [
    'saut',
    ({ hauteur = 1.5, hasard = 0.5 } = {}) =>
      (c, x) => {
        c.p.y += x.bosse * hauteur * (1 - hasard + x.r.a * hasard * 2);
      },
  ],
  // les cubes rétrécissent et givrent au milieu du passage, puis reprennent leur taille
  [
    'dissoudre',
    ({ force = 1 } = {}) =>
      (c, x) => {
        c.s.multiplyScalar(1 - x.bosse * 0.85 * force);
        c.pale = Math.max(c.pale, x.bosse * force);
      },
  ],
  // les cubes s'élèvent en tournant et redescendent
  [
    'envol',
    ({ hauteur = 4 } = {}) =>
      (c, x) => {
        c.p.y += x.bosse * hauteur * (0.5 + x.r.a);
        c.q.multiply(x.tq.setFromAxisAngle(x.r.axis, x.bosse * 1.2));
      },
  ],
  // le passage part d'un point et se propage (centre : [x, y, z], rayon : à quelle distance le dernier cube part)
  [
    'vague',
    ({ centre = [0, 0, 0], rayon = 9 } = {}) => ({
      retard: (_i, A, B) => clamp(absent(A, B).distanceTo(new THREE.Vector3(centre[0], centre[1], centre[2])) / rayon),
    }),
  ],
  // le passage balaie la scène le long d'un axe ('x', 'y' ou 'z'), de `de` à `a`
  [
    'ligne',
    ({ axe = 'x', de = -5, a = 5 } = {}) => ({ retard: (_i, A, B) => clamp((absent(A, B)[axe as 'x' | 'y' | 'z'] - de) / (a - de)) }),
  ],
  // chaque cube part quand il veut
  ['hasard', () => ({ retard: (_i, _A, _B, r) => r.a })],
  // les cubes partent dans l'ordre de leur numéro
  ['ordre', () => ({ retard: (i, _A, _B, _r, n) => i / Math.max(1, n - 1) })],
]);

/** Le catalogue d'une scène : ses propres effets, puis ceux de tout le monde. */
export class CatalogueEffets {
  private propres = new Map<string, Fabrique>();

  ajouter(nom: string, fabrique: Fabrique): void {
    this.propres.set(nom, verifierFabrique(nom, fabrique));
  }
  trouver(nom: string): Fabrique | undefined {
    return this.propres.get(nom) ?? CATALOGUE.get(nom);
  }
  noms(): string[] {
    return [...new Set([...CATALOGUE.keys(), ...this.propres.keys()])];
  }
}

function verifierFabrique(nom: string, fabrique: Fabrique): Fabrique {
  if (typeof fabrique !== 'function') throw new Error(`effet « ${nom} » : il faut une fonction (reglages) => (cube, x) => …`);
  return fabrique;
}

/** Ajoute un effet au catalogue commun à toutes les scènes. `fabrique` reçoit les réglages et rend un effet de mouvement, ou `{apres, retard}`. */
export function registrerEffet(nom: string, fabrique: Fabrique): void {
  CATALOGUE.set(nom, verifierFabrique(nom, fabrique));
}

const COMMUN = new CatalogueEffets();
/** Les noms du catalogue commun. */
export const nomsEffets = (): string[] => COMMUN.noms();

const SPECIAUX = new Set(['fonte', 'regel']);

/** Lit le réglage `effet` d'une page. */
export function lireEffets(
  spec: SpecEffet | SpecEffet[] | undefined | null,
  catalogue: CatalogueEffets = COMMUN,
): { effets: Effet[]; retardEffet: Depart | null } {
  const sortie = { effets: [] as Effet[], retardEffet: null as Depart | null };
  if (spec == null) return sortie;
  for (const s of Array.isArray(spec) ? spec : [spec]) {
    if (typeof s === 'function') {
      sortie.effets.push(s);
      continue;
    }
    const nom = typeof s === 'string' ? s : s?.type;
    if (typeof nom !== 'string') throw new Error('effet : un nom, { type, … } ou une fonction');
    if (SPECIAUX.has(nom)) continue; // la fonte et le regel passent par le shader d'eau : voir Passage.ts
    const f = catalogue.trouver(nom);
    if (!f) throw new Error(`effet « ${nom} » inconnu. Effets connus : ${catalogue.noms().join(', ')}`);
    const r = f(typeof s === 'string' ? {} : s);
    if (typeof r === 'function') sortie.effets.push(r);
    else {
      if (r.apres) sortie.effets.push(r.apres);
      if (r.retard) sortie.retardEffet = r.retard;
    }
  }
  return sortie;
}
