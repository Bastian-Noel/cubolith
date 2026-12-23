/**
 * Le relief : une forme fermée (une ville, un pays, n'importe quel polygone) dont chaque courbe de niveau vaut une unité.
 * Quand la valeur baisse, les courbes extérieures s'effacent et la marche de glace fond.
 *
 * On gonfle une membrane accrochée au contour : les courbes épousent la forme réelle, puis s'arrondissent vers le cœur.
 */
import * as THREE from 'three';
import { DEG, clamp, soft, sseg } from '../outils/maths';
import type { Monde } from '../moteur/Monde';

/** Côté de la grille où la forme est calculée (le même nombre est écrit dans base.glsl). */
const NV = 160;

export interface Champ {
  /** par case : altitude (0 au cœur, 1 au bord), pente x, pente z, distance au bord */ o: Float32Array;
  /** demi-largeurs de la forme */ ex: number;
  ez: number;
  /** le cœur */ cx: number;
  cz: number;
}
/** Une valeur et sa fourchette : [médiane, basse, haute]. */
type Horizon = [number, number, number];

/** Lit les deux écritures : `contours` + `ville` + `jours`, ou, pour une seule forme, `contour` + `niveaux`. */
export function lirePageRelief(p: any): any {
  if (!p.contour) return p;
  const niveaux = p.niveaux as (number | Horizon)[];
  if (!Array.isArray(niveaux) || niveaux.length !== 4)
    throw new Error('relief : niveaux doit donner quatre valeurs, de la plus haute à la plus basse');
  const jours = niveaux.map(n => (Array.isArray(n) ? n : [n, n, n]));
  return Object.assign(Object.create(p), {
    contours: { forme: mettreAEchelle(p.contour) },
    villes: ['forme'],
    ville: () => 'forme',
    jours: () => jours,
  });
}

/** Centre un polygone [[x, y], …] et le ramène dans un carré de −1000 à 1000. */
function mettreAEchelle(contour: any): number[] {
  const L: [number, number][] =
    typeof contour[0] === 'number' ? contour.flatMap((v: number, i: number) => (i % 2 ? [] : [[v, contour[i + 1]]])) : contour;
  if (L.length < 3) throw new Error('relief : le contour doit avoir au moins trois points [x, y]');
  const X = L.map(q => q[0]),
    Y = L.map(q => q[1]),
    [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
    k = 2000 / Math.max(x1 - x0, y1 - y0);
  return L.flatMap(([x, y]) => [(x - (x0 + x1) / 2) * k, (y - (y0 + y1) / 2) * k]);
}

/** Calcule le champ d'un contour : [x0, y0, x1, y1, …], de −1000 à 1000. */
export function gonfler(c: ArrayLike<number>): Champ {
  const n = c.length / 2,
    N2 = NV * NV,
    sd = new Float32Array(N2),
    h = new Float32Array(N2),
    pas = 2.5 / NV;
  let ex = 0,
    ez = 0;
  for (let k = 0; k < n; k++) {
    ex = Math.max(ex, Math.abs(c[k * 2]) / 1000);
    ez = Math.max(ez, Math.abs(c[k * 2 + 1]) / 1000);
  }
  for (let j = 0, i = 0; j < NV; j++)
    for (let a = 0; a < NV; a++, i++) {
      const x = (a + 0.5) * pas - 1.25,
        y = (j + 0.5) * pas - 1.25;
      let d = 9,
        dans = false;
      for (let k = 0, l = n - 1; k < n; l = k++) {
        const x1 = c[l * 2] / 1000,
          y1 = c[l * 2 + 1] / 1000,
          x2 = c[k * 2] / 1000,
          y2 = c[k * 2 + 1] / 1000,
          ux = x2 - x1,
          uy = y2 - y1,
          t = clamp(((x - x1) * ux + (y - y1) * uy) / (ux * ux + uy * uy)),
          e = (x - x1 - ux * t) ** 2 + (y - y1 - uy * t) ** 2;
        if (e < d) d = e;
        if (y1 > y !== y2 > y && x < (ux * (y - y1)) / uy + x1) dans = !dans;
      }
      sd[i] = Math.sqrt(d) * (dans ? -1 : 1);
    }
  const V4 = [1, -1, NV, -NV],
    ins: [number, number[]][] = [];
  for (let i = 0; i < N2; i++)
    if (sd[i] < 0) {
      const g = V4.map(o => (sd[i + o] < 0 ? -1 : sd[i + o] / Math.max(-sd[i], pas * 0.3)));
      ins.push([i, g]);
    }
  for (let k = 0; k < 260; k++)
    for (const [i, g] of ins) {
      let s = 1,
        d = 4;
      for (let q = 0; q < 4; q++)
        if (g[q] < 0) s += h[i + V4[q]];
        else d += g[q];
      h[i] += (s / d - h[i]) * 1.93;
    }
  let hm = 0,
    im = 0;
  for (const [i] of ins) if (h[i] > hm) ((hm = h[i]), (im = i));
  const f = new Float32Array(N2).map((_, i) => (sd[i] < 0 ? Math.sqrt(Math.max(0, 1 - Math.max(h[i], 0) / hm)) : 1 + sd[i] * 1.3)),
    o = new Float32Array(N2 * 4);
  for (const [i, g] of ins)
    for (let q = 0; q < 4; q++) if (g[q] >= 0) f[i + V4[q]] = Math.max(1, Math.min(f[i + V4[q]], 1 + (1 - f[i]) * g[q]));
  for (let i = 0; i < N2; i++) {
    const a = i % NV,
      j = (i / NV) | 0,
      b = (v: number, w: number) => f[clamp(j + w, 0, NV - 1) * NV + clamp(a + v, 0, NV - 1)];
    o[i * 4] = f[i];
    o[i * 4 + 1] = (b(1, 0) - b(-1, 0) + 0.5 * (b(1, 1) - b(-1, 1) + b(1, -1) - b(-1, -1))) / 4 / pas;
    o[i * 4 + 2] = (b(0, 1) - b(0, -1) + 0.5 * (b(1, 1) - b(1, -1) + b(-1, 1) - b(-1, -1))) / 4 / pas;
    o[i * 4 + 3] = sd[i];
  }
  return { o, ex, ez, cx: ((im % NV) + 0.5) * pas - 1.25, cz: (((im / NV) | 0) + 0.5) * pas - 1.25 };
}

export function creerRelief(M: Monde, mont: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, surCourbe: (v: number) => void) {
  const { U } = M,
    page = () => M.etapes[M.index.relief].page,
    champs = new Map<string, Champ>(),
    villeT = new THREE.DataTexture(new Float32Array(NV * NV * 4), NV, NV, THREE.RGBAFormat, THREE.FloatType);
  U.uVille.value = villeT;
  const donnees = villeT.image.data as unknown as Float32Array;

  // h : horizon affiché ; m, b, t : valeurs affichées (médiane, basse, haute), qui glissent vers l'horizon
  const T0 = page().jours(page().ville())[0][0];
  const etat: any = {
    h: 0,
    m: T0,
    b: T0,
    t: T0,
    T: T0,
    z: [T0, T0, T0],
    pin: [1, 0, 0, 0],
    temps: 0,
    main: false,
    vu: T0,
    ech: 0,
    de: null,
    vers: null,
    k: 1,
  };

  function champ(nom: string): Champ {
    let c = champs.get(nom);
    if (!c) {
      const contour = page().contours[nom];
      if (!contour) throw new Error(`relief : pas de contour pour « ${nom} »`);
      champs.set(nom, (c = gonfler(contour)));
    }
    return c;
  }

  /** Choisit l'horizon affiché. `main` : choisi par le site, il ne change plus tout seul. */
  function horizon(h: number, main = true): void {
    etat.h = h;
    if (main) etat.main = true;
    page().surHorizon?.(h);
    M.reveiller();
  }

  /** Le point de la courbe n dans la direction a : du large vers le cœur. m : hauteur affichée. */
  function surIle(n: number, a: number, m = 0): [number, number, number] {
    const P = page();
    const i = U.uIle.value,
      nom = P.ville(),
      T = P.jours(nom)[0][0],
      c = champ(nom);
    let r = 1.7,
      x = 0,
      z = 0;
    for (; r > 0; r -= 0.008) {
      x = c.cx + Math.cos(a) * r;
      z = c.cz + Math.sin(a) * r;
      const q = Math.floor(((x + 1.25) / 2.5) * NV),
        j = Math.floor(((z + 1.25) / 2.5) * NV);
      if (q >= 0 && j >= 0 && q < NV && j < NV && c.o[(j * NV + q) * 4] * T <= n) break;
    }
    const s = Math.max(0, m - n) / T;
    return [x * i.x, i.z + (s ? 0.17 + i.w * s * (1.75 - 0.75 * s) : 0), z * i.x];
  }
  /** À appeler à chaque image : fait fondre le relief d'un horizon à l'autre et le place à l'écran. */
  function animer(pos: number, dt: number): void {
    const P = page();
    const d = Math.abs(pos - M.index.relief),
      nom = P.ville(),
      p = P.jours(nom),
      T0 = p[0][0],
      c = champ(nom);
    if (etat.vers !== c) {
      etat.de = etat.vers && dt ? donnees.slice() : c.o;
      etat.vers = c;
      etat.k = dt && !M.reduit ? 0 : 1;
      if (etat.k) donnees.set(c.o);
      villeT.needsUpdate = true;
    }
    if (etat.k < 1) {
      etat.k = Math.min(1, etat.k + dt / 0.9);
      const e = soft(etat.k),
        o = donnees,
        A = etat.de,
        B = c.o;
      for (let i = 0; i < o.length; i++) o[i] = A[i] + (B[i] - A[i]) * e;
      villeT.needsUpdate = true;
    }
    if (d > 0.6) {
      if (etat.h || etat.main) horizon(0, false);
      etat.temps = 0;
      etat.main = false;
      etat.m = etat.b = etat.t = etat.T = T0;
      etat.z = [1, 2, 3].map(i => p[i][0]);
    } else if (d < 0.04 && !etat.main && etat.h < 3 && P.horizonAuto !== false) {
      etat.temps += dt;
      const h = M.reduit ? 3 : Math.min(3, Math.floor((etat.temps + 0.5) / (P.horizonAuto > 0 ? P.horizonAuto : 1.35)));
      if (h !== etat.h) horizon(h, false);
    } // horizonAuto : secondes par horizon (1,35), ou false pour que le site choisisse (h.horizon(i), par exemple avec une Horloge)
    const [m, b, t] = p[etat.h] as Horizon,
      k = M.reduit ? 1 : 1 - Math.exp(-dt * 4.2);
    etat.m += (m - etat.m) * k;
    etat.b += (b - etat.b) * k;
    etat.t += (t - etat.t) * k;
    etat.T += (T0 - etat.T) * k;
    for (let i = 0; i < 3; i++) etat.z[i] += (p[i + 1][0] - etat.z[i]) * k;
    U.uZone.value.fromArray(etat.z);
    for (let i = 1; i < 4; i++) etat.pin[i] += ((i <= etat.h ? 1 : 0) - etat.pin[i]) * k;
    const T = etat.T;
    const v = Math.round(etat.m);
    if (v !== etat.vu) {
      etat.vu = v;
      if (d < 0.1 && dt) surCourbe(v);
    }
    const C = pos < M.index.relief ? sseg(pos - M.index.relief + 1, 0.3, 0.8) : 1 - sseg(pos - M.index.relief, 0.12, 0.6),
      g = pos < M.index.relief ? sseg(pos - M.index.relief + 1, 0.42, 0.96) : 1 - sseg(pos - M.index.relief, 0.02, 0.5),
      i = U.uIle.value,
      hv = M.etapes[M.index.relief].cam[2] * (M.ecran.m ? 0.8 : 1) * M.ecran.fit,
      place = Math.min(
        ((((M.ecran.m ? 0.46 : 0.268) * M.ecran.w) / M.ecran.h) * hv) / c.ex,
        ((M.ecran.m ? 0.108 : 0.306) * hv) / Math.sin(M.etapes[M.index.relief].cam[1] * DEG) / c.ez,
      ); // la ville prend toute la place libre, en largeur ou en hauteur
    etat.ech = etat.ech && dt && d < 0.5 ? etat.ech + (place - etat.ech) * k : place;
    i.x = etat.ech;
    U.uCarte.value.set(C, T, etat.b, etat.t);
    U.uMont.value = etat.m * g;
    mont.visible = U.uMont.value > 0.3;
    const part = U.uMont.value / T,
      H = i.w * part * (1.75 - 0.75 * part) + 0.26,
      o = mont.material.uniforms;
    o.uPos.value.set(0, i.z + H / 2 - 0.05, 0);
    o.uHalf.value.set(i.x * 1.03, H / 2 + 0.06, i.x * 1.03);
  }

  // les autres formes sont calculées pendant les premiers temps morts
  const attentes = (page().villes || []).map((n: string, i: number) => setTimeout(() => champ(n), 600 + i * 250));
  return {
    etat,
    horizon,
    surIle,
    animer,
    champActuel: () => champ(page().ville()),
    detruire: () => {
      attentes.forEach(clearTimeout);
      villeT.dispose();
    },
  };
}
export type Relief = ReturnType<typeof creerRelief>;
