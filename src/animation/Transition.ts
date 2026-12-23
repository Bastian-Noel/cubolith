/**
 * Les réglages de transition d'une page : comment les cubes vont de la page d'avant à celle-ci.
 *
 *   transition: {
 *     chemin: 'arc',                 // 'droit' (par défaut) | 'arc' | 'courbe' | 'spirale' | 'chute' | une fonction (cube, x) => …
 *     hauteur: 1.5,                  // pour 'arc', 'courbe' et 'chute' (unités de la scène)
 *     decalage: .42,                 // étalement des départs, de 0 (tous ensemble) à .9 (l'un après l'autre)
 *     ordre: 'centre',               // quand chaque cube part : 'centre' | 'bord' | 'haut' | 'bas' | 'gauche' | 'droite' | 'hasard' | 'ordre' | une fonction
 *     force: 0,                      // 1 (par défaut) : les cubes se cassent et se dispersent en route ; 0 : ils glissent, entiers
 *     eviter: true,                  // les cubes s'écartent pour ne pas se traverser (force vaut alors 0, sauf si tu la donnes)
 *     entree: 'dissoudre',           // un effet nommé, pour les cubes qui naissent (absents sur la page d'avant)
 *     sortie: 'envol',               // un effet nommé, pour les cubes qui disparaissent (absents sur la page d'après)
 *     groupes: { perdus: { chemin: 'chute', decalage: .6 }, … },   // les mêmes réglages pour un seul groupe
 *   }
 *
 * Tout est compilé vers les effets nommés (Effets.ts) : ils valent zéro au début et à la fin du passage, et ne dépendent que de
 * l'avancement, donc le passage se rejoue pareil en remontant la page.
 */
import { clamp } from '../outils/maths';
import { lireEffets } from './Effets';
import type { CatalogueEffets, Effet, Depart, SpecEffet } from './Effets';

export interface ReglagesTransition {
  chemin?: 'droit' | 'arc' | 'courbe' | 'spirale' | 'chute' | Effet;
  hauteur?: number;
  decalage?: number;
  /** dispersion et cassures en route, de 0 à 1 (toute la page) */ force?: number;
  /** les cubes ne se traversent pas (toute la page) */ eviter?: boolean;
  ordre?: 'centre' | 'bord' | 'haut' | 'bas' | 'gauche' | 'droite' | 'hasard' | 'ordre' | Depart;
  entree?: SpecEffet | SpecEffet[];
  sortie?: SpecEffet | SpecEffet[];
  groupes?: Record<string, Omit<ReglagesTransition, 'groupes' | 'force' | 'eviter'>>;
}

const ST_DEFAUT = 0.42;
const nom = (c: any) => c.g || '';

function ordre(o: NonNullable<ReglagesTransition['ordre']>): Depart {
  if (typeof o === 'function') return o;
  const ligne =
    (axe: 'x' | 'y' | 'z', de: number, a: number): Depart =>
    (_i, A, B) =>
      clamp(((A.s.x > 0 ? A : B).p[axe] - de) / (a - de));
  switch (o) {
    case 'centre':
      return (_i, A, B) => clamp((A.s.x > 0 ? A : B).p.length() / 9);
    case 'bord':
      return (_i, A, B) => 1 - clamp((A.s.x > 0 ? A : B).p.length() / 9);
    case 'haut':
      return ligne('y', 4, -4);
    case 'bas':
      return ligne('y', -4, 4);
    case 'gauche':
      return ligne('x', -5, 5);
    case 'droite':
      return ligne('x', 5, -5);
    case 'hasard':
      return (_i, _A, _B, r) => r.a;
    case 'ordre':
      return (i, _A, _B, _r, n) => i / Math.max(1, n - 1);
    default:
      throw new Error(
        `transition.ordre « ${String(o)} » inconnu (centre, bord, haut, bas, gauche, droite, hasard, ordre, ou une fonction)`,
      );
  }
}

function chemin(r: ReglagesTransition): Effet | null {
  const c = r.chemin;
  if (c == null || c === 'droit') return null;
  if (typeof c === 'function') return c;
  const h = r.hauteur ?? 1.5;
  switch (c) {
    case 'arc':
      return (cube, x) => {
        cube.p.y += x.bosse * h;
      };
    case 'courbe': // tous les cubes tournent du même côté de leur trajet : des courants, sans croisement brusque
      return (cube, x) => {
        const dx = x.B.p.x - x.A.p.x,
          dz = x.B.p.z - x.A.p.z,
          l = Math.hypot(dx, dz);
        if (l < 1e-3 || !(x.A.s.x > 0 && x.B.s.x > 0)) return;
        cube.p.x -= (dz / l) * x.bosse * h;
        cube.p.z += (dx / l) * x.bosse * h;
      };
    case 'chute':
      return (cube, x) => {
        cube.p.y += (1 - x.e) * x.bosse * h * 2;
      };
    case 'spirale':
      return (cube, x) => {
        const a = Math.PI * x.bosse,
          co = Math.cos(a),
          si = Math.sin(a);
        const px = cube.p.x,
          pz = cube.p.z;
        cube.p.x = px * co + pz * si;
        cube.p.z = -px * si + pz * co;
      };
    default:
      throw new Error(`transition.chemin « ${String(c)} » inconnu (droit, arc, courbe, spirale, chute, ou une fonction)`);
  }
}

interface Compile {
  effets: Effet[];
  retard: Depart | null;
}

function compiler(r: ReglagesTransition, catalogue?: CatalogueEffets): Compile {
  const effets: Effet[] = [];
  const c = chemin(r);
  if (c) effets.push(c);
  if (r.entree != null)
    for (const f of lireEffets(r.entree, catalogue).effets)
      effets.push((cube, x) => {
        if (!(x.A.s.x > 0)) f(cube, x);
      });
  if (r.sortie != null)
    for (const f of lireEffets(r.sortie, catalogue).effets)
      effets.push((cube, x) => {
        if (!(x.B.s.x > 0)) f(cube, x);
      });
  return { effets, retard: r.ordre != null ? ordre(r.ordre) : null };
}

export interface TransitionLue {
  effets: Effet[];
  retardEffet: Depart | null;
  st: number | undefined;
  force: number;
  eviter: boolean;
}

/** Lit le réglage `transition` d'une page. `st` est l'étalement des départs (rien : celui d'origine). */
export function lireTransition(spec: ReglagesTransition | null | undefined, catalogue?: CatalogueEffets): TransitionLue {
  if (spec == null) return { effets: [], retardEffet: null, st: undefined, force: 1, eviter: false };
  if (typeof spec !== 'object') throw new Error('transition : un objet { chemin, decalage, ordre, entree, sortie, groupes }');
  const eviter = !!spec.eviter,
    force = spec.force ?? (eviter ? 0 : 1);
  if (!(force >= 0 && force <= 1)) throw new Error(`transition.force : ${spec.force} doit être entre 0 et 1`);
  const dec = (d: number | undefined, quoi: string) => {
    if (d == null) return undefined;
    if (!(d >= 0 && d <= 0.9)) throw new Error(`${quoi} : ${d} doit être entre 0 et 0,9`);
    return d;
  };
  const general = compiler(spec, catalogue),
    pageDec = dec(spec.decalage, 'transition.decalage');
  const parGroupe = new Map<string, Compile & { dec?: number }>();
  let st = pageDec ?? ST_DEFAUT,
    sert = pageDec != null || general.retard != null;
  for (const [g, r] of Object.entries(spec.groupes || {})) {
    const c = compiler(r, catalogue),
      d = dec(r.decalage, `transition.groupes.${g}.decalage`);
    parGroupe.set(g, { ...c, dec: d });
    if (d != null) {
      st = Math.max(st, d);
      sert = true;
    }
    if (c.retard) sert = true;
  }
  const effets: Effet[] = [...general.effets];
  for (const [g, c] of parGroupe)
    for (const f of c.effets)
      effets.push((cube, x) => {
        if ((nom(x.B) || nom(x.A)) === g) f(cube, x);
      });
  if (!sert) return { effets, retardEffet: null, st: undefined, force, eviter };
  const retardEffet: Depart = (i, A, B, r, n, d0 = 0) => {
    const R = parGroupe.get(nom(B) || nom(A)),
      f = R?.retard ?? general.retard;
    let d = f ? f(i, A, B, r, n, d0) : d0;
    if (d == null) d = d0;
    const dg = R?.dec ?? pageDec;
    return dg != null ? (st > 0 ? (d * dg) / st : 0) : d; // st 0 : tous partent ensemble
  };
  return { effets, retardEffet, st, force, eviter };
}
