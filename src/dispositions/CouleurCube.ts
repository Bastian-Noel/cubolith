/**
 * L'habit des cubes : la couleur propre à un cube et son matériau, en plus des couleurs de la page (glace, violet, vert).
 *
 * Une page peut donner `materiau` (pour tous ses cubes) et `colorier`, une liste de règles ; un groupe ou une part peut avoir `couleur` et `materiau`.
 *
 *   colorier: [
 *     { cubes:[0,40],   couleur:'#e8503a' },                                   // une couleur : '#rrggbb', '#rgb' ou 'rgb(232,80,58)'
 *     { cubes:[40,90],  couleur:{ hasard:['#f6c445','#e8503a','#7a1fd6'] } },   // chaque cube tire sa couleur
 *     { groupe:'perdus', couleur:{ degrade:['#2279cc','#e8503a'], sur:'x' } },  // de l'une à l'autre : sur le rang du cube ('k'), ou sur x, y, z
 *     { couleur:{ radial:['#fff','#2279cc'], centre:[0,0,0], rayon:4 } },       // sans `cubes` ni `groupe` : tous
 *     { couleur:{ valeur:(i,s,k)=>donnee[i]/max, echelle:['#9fd','#fd4','#e33'] } },   // la couleur suit une donnée (0 à 1)
 *     { couleur:(i,s,k)=>k%2 ? '#e33' : null, force:.7 },                       // une fonction : une couleur, ou null pour garder la glace
 *     { cubes:[0,10],   materiau:'bois' },                                      // un matériau : voir materiaux/Materiaux.ts
 *   ]
 * `force` (0 à 1, 1 par défaut) : à quel point la couleur teint le cube. Un cube de glace coloré reste de la glace : elle prend la teinte par transparence.
 */
import * as THREE from 'three';
import type { CubeEtat, HasardCube } from '../scene/etat';
import { lireGroupes, plages } from './groupes';

/** Une couleur : texte hexadécimal ou rgb(), ou [r, g, b] de 0 à 1. */
export type Couleur = string | [number, number, number];
export type ReglageCouleur =
  | Couleur
  | { hasard: Couleur[] }
  | { degrade: Couleur[]; sur?: 'k' | 'x' | 'y' | 'z' }
  | { radial: Couleur[]; centre?: [number, number, number]; rayon: number }
  | { valeur: (i: number, s: CubeEtat, k: number) => number; echelle: Couleur[] }
  | ((i: number, s: CubeEtat, k: number, n: number) => Couleur | null | undefined);
export type ReglageMateriau = string | ((i: number, s: CubeEtat, k: number, n: number) => string | null | undefined);
export interface RegleCouleur {
  /** plage [début, fin[ ; sans elle ni `groupe` : tous les cubes */ cubes?: [number, number];
  /** les cubes d'un groupe nommé */ groupe?: string;
  couleur?: ReglageCouleur;
  materiau?: ReglageMateriau;
  force?: number;
}
interface PageHabillee {
  materiau?: ReglageMateriau;
  colorier?: RegleCouleur[];
  groupes?: unknown;
  parts?: { nom?: string; couleur?: ReglageCouleur; materiau?: ReglageMateriau }[];
}

const memo = new Map<string, THREE.Color>();
/** Lit une couleur ; refuse tout ce qui n'est pas hexadécimal ou rgb(). */
export function lireCouleur(c: Couleur): THREE.Color {
  if (Array.isArray(c)) return new THREE.Color().setRGB(c[0], c[1], c[2]);
  const k = String(c).trim();
  if (!/^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\))$/i.test(k))
    throw new Error(`couleur « ${c} » : seuls '#rrggbb', '#rgb' et 'rgb(r,g,b)' sont acceptés`);
  let v = memo.get(k);
  if (!v) memo.set(k, (v = new THREE.Color(k)));
  return v;
}
const echelle = (liste: Couleur[], t: number, sortie: THREE.Color): THREE.Color => {
  if (liste.length === 0) throw new Error('couleur : la liste de couleurs est vide');
  const x = Math.min(1, Math.max(0, t)) * (liste.length - 1),
    i = Math.min(liste.length - 2, Math.floor(x));
  return liste.length === 1
    ? sortie.copy(lireCouleur(liste[0]))
    : sortie.copy(lireCouleur(liste[i])).lerp(lireCouleur(liste[i + 1]), x - i);
};

/** Les règles d'une page, de la plus générale à la plus précise : toute la page, ses groupes, ses parts, puis `colorier`. */
function reglesDe(page: PageHabillee): RegleCouleur[] {
  const habille = (g: any) => g?.couleur != null || g?.materiau != null,
    // `groupes` peut avoir une autre forme (type « cases ») : seuls ceux qui ont un habit nous regardent
    groupes =
      Array.isArray(page.groupes) && page.groupes.some(habille)
        ? lireGroupes(page.groupes)
            .filter(habille)
            .flatMap(g => plages(g.cubes).map(cubes => ({ cubes, couleur: g.couleur, materiau: g.materiau, force: g.force })))
        : [],
    parts = (page.parts || []).map((q, k) => ({ groupe: q.nom ?? 'part' + k, couleur: q.couleur, materiau: q.materiau })).filter(habille);
  return [...(page.materiau != null ? [{ materiau: page.materiau }] : []), ...groupes, ...parts, ...(page.colorier || [])];
}

/** Donne leur couleur et leur matériau aux cubes d'une page (une fois les places calculées). `numero` : le numéro d'un matériau dans le shader. */
export function colorier(L: CubeEtat[], page: PageHabillee, rnd: HasardCube[], numero: (materiau: string) => number): void {
  const tmp = new THREE.Color();
  for (const r of reglesDe(page)) {
    const [a, b] = r.cubes ?? [0, L.length],
      n = b - a,
      force = r.force ?? 1,
      cs = r.couleur;
    const ids: number[] = [];
    for (let i = a; i < b && i < L.length; i++) if (L[i].s.x > 0 && (r.groupe == null || L[i].g === r.groupe)) ids.push(i);
    if (r.groupe != null && !ids.length) throw new Error(`colorier : aucun cube dans le groupe « ${r.groupe} »`);
    if (r.materiau != null)
      for (const i of ids) {
        const m = typeof r.materiau === 'function' ? r.materiau(i, L[i], i - a, n) : r.materiau;
        if (m != null) L[i].mat = L[i].mat2 = numero(m);
      }
    if (cs == null) continue;
    // bornes de la position des cubes du groupe, pour un dégradé sur x, y ou z
    const mn = [1e9, 1e9, 1e9],
      mx = [-1e9, -1e9, -1e9];
    for (const i of ids) {
      const p = L[i].p;
      (['x', 'y', 'z'] as const).forEach((c, d) => {
        mn[d] = Math.min(mn[d], p[c]);
        mx[d] = Math.max(mx[d], p[c]);
      });
    }
    ids.forEach((i, rang) => {
      const s = L[i],
        k = i - a;
      let c: THREE.Color | null = null;
      const spec: any = typeof cs === 'function' ? cs(i, s, k, n) : cs;
      if (spec == null) return;
      if (typeof spec === 'string' || Array.isArray(spec)) c = tmp.copy(lireCouleur(spec as Couleur));
      else if (spec.hasard) c = echelle(spec.hasard, rnd[i].a, tmp);
      else if (spec.degrade) {
        const axe = spec.sur || 'k',
          d = axe === 'x' ? 0 : axe === 'y' ? 1 : 2;
        const t =
          axe === 'k'
            ? ids.length > 1
              ? rang / (ids.length - 1)
              : 0
            : mx[d] - mn[d] > 1e-9
              ? (s.p[axe as 'x' | 'y' | 'z'] - mn[d]) / (mx[d] - mn[d])
              : 0;
        c = echelle(spec.degrade, t, tmp);
      } else if (spec.radial) {
        const o = spec.centre || [0, 0, 0],
          d = Math.hypot(s.p.x - o[0], s.p.y - o[1], s.p.z - o[2]);
        c = echelle(spec.radial, d / spec.rayon, tmp);
      } else if (spec.valeur) c = echelle(spec.echelle, spec.valeur(i, s, k), tmp);
      else throw new Error('colorier : réglage de couleur inconnu (hasard, degrade, radial, valeur, une couleur ou une fonction)');
      s.cr = c.r;
      s.cg = c.g;
      s.cb = c.b;
      s.ca = force;
    });
  }
}
