/** Le passage d'une étape à l'autre : chaque cube va de sa place d'avant à sa place d'après (`melange`),
 *  avec un retard qui dépend de sa distance, et les effets propres à une étape (fonte des 12 jours perdus, regel, neige, champ de lames).
 *  `evaluer(pos, t)` remplit `cubes` pour une position fractionnaire `pos` entre deux étapes. */
import type * as THREE from 'three';
import { V, Q, neuf, vide, copie, materiauDe, CANAUX, type CubeEtat, type Pose } from '../scene/etat';
import { clamp, lerp, seg, sseg, inOut } from '../outils/maths';
import { eviter } from './eviter';
import { MORCEAUX, PERDU, type Etape, type Monde } from '../moteur/Monde';

/** Hauteur du champ de lames : les barres en naissent. */
const YB = -0.7;
/** Nombre de gouttes du shader d'eau : un groupe qui fond en montre 12 au plus. */
const GOUTTES = 12;

export function creerPassage(M: Monde) {
  const { cubes, hasards: RND, etapes: KEYS } = M,
    LOST = PERDU,
    tv = V(),
    tq = Q();
  const XE: any = { u: 0, k: 0, e: 0, bosse: 0, i: 0, n: 0, A: null, B: null, r: null, t: 0, tv, tq }; // ce que reçoivent les effets nommés (Effets.ts), réutilisé pour chaque cube
  /* Un cube qui manque d'un côté naît d'un voisin (ou s'y refond) sous forme d'éclat : le nombre change sans que ça se voie. */
  function melange(o: CubeEtat, a: CubeEtat, b: CubeEtat, k: number, i: number, LA: Pose, LB: Pose, force: number): void {
    const ga = !a.s.x,
      gb = !b.s.x;
    o.cell = 0;
    if (ga && gb) {
      vide(o);
      o.cell = a.berg ? (b.berg ? 0 : sseg(k, 0.05, 0.8)) : b.berg ? 1 - sseg(k, 0.1, 0.95) : 1;
      return;
    }
    const e = inOut(k),
      bosse = Math.sin(Math.PI * e),
      r = RND[i];
    const ref = (L: Pose, autre: CubeEtat) => (L.ici.length ? L[L.ici[(i * 7) % L.ici.length]] : autre);
    const pa = ga && !a.berg ? ref(LA, b) : a,
      pb = gb && !b.berg ? ref(LB, a) : b;
    o.p.lerpVectors(pa.p, pb.p, e);
    o.q.slerpQuaternions(ga ? r.q : a.q, gb ? r.q : b.q, e);
    for (const c of CANAUX) o[c] = lerp(a[c], b[c], e);
    if (a.ca < 0.001 && b.ca >= 0.001) {
      o.cr = b.cr;
      o.cg = b.cg;
      o.cb = b.cb;
    } else if (b.ca < 0.001 && a.ca >= 0.001) {
      o.cr = a.cr;
      o.cg = a.cg;
      o.cb = a.cb;
    } // couleur propre : on ne mélange pas avec « aucune couleur »
    // un cube qui naît ou disparaît garde son matériau ; les autres passent de l'un à l'autre au milieu du trajet
    o.mat = materiauDe(ga ? b : a);
    o.mat2 = materiauDe(gb ? a : b);
    o.mix = o.mat === o.mat2 ? 0 : sseg(k, 0.25, 0.75);
    if (ga) {
      o.s.copy(b.s).multiplyScalar(a.berg ? lerp(0.5, 1, e) * sseg(k, 0, 0.14) : sseg(k, 0.12, 0.8));
      o.raw = lerp(1, b.raw, sseg(k, 0.45, 0.95));
      o.hot = b.hot * sseg(k, 0.3, 1);
      o.brk = lerp(0, b.brk, sseg(k, 0.6, 1));
    } else if (gb) {
      o.s.copy(a.s).multiplyScalar(b.berg ? lerp(1, 0.9, e) * (1 - sseg(k, 0.86, 1)) : 1 - sseg(k, 0.2, 0.86));
      o.raw = lerp(a.raw, 1, sseg(k, 0.05, 0.5));
      o.hot = a.hot * (1 - sseg(k, 0, 0.7));
    } else o.s.lerpVectors(a.s, b.s, e);
    if (a.berg && b.berg) o.cell = 0;
    else if (a.berg) o.cell = sseg(k, 0, 0.2);
    else if (b.berg) o.cell = 1 - sseg(k, 0.8, 1);
    const brut = r.b < 0.4 ? 0.85 : 0.2;
    o.raw = Math.max(o.raw, bosse * brut * force);
    if (!ga && !gb) o.brk = Math.max(o.brk, Math.min(1, bosse * 1.25) * force);
    else if (ga) o.brk = Math.max(o.brk, Math.sin(Math.PI * seg(k, 0.35, 1)) * 0.8 * force);
    o.p.addScaledVector(r.axis, bosse * (1 + r.c * 1.6) * force);
    o.p.addScaledVector(tv.copy(o.p).multiplyScalar(0.16), bosse * force);
    o.q.multiply(tq.setFromAxisAngle(r.axis, bosse * 1.5 * force));
  }
  const fr = { n: 0, u: 0 },
    goutte = Array.from({ length: GOUTTES }, () => V()),
    G = { on: 0, liq: 0, taille: 1, rouge: 0 };
  /* Les cubes visés par « fonte » ou « regel » : le groupe nommé, sinon les cubes 40 à 51. */
  function cibles(groupe: string, P: Pose): number[] {
    if (!groupe) {
      const tous = Array.from({ length: GOUTTES }, (_, k) => LOST + k),
        presents = tous.filter(i => P[i]?.s.x); // la page peut en avoir moins de 12
      return presents.length ? presents : tous;
    }
    const L: number[] = [];
    for (let i = 0; i < P.length && L.length < GOUTTES; i++) if (P[i].g === groupe && P[i].s.x) L.push(i);
    if (!L.length) throw new Error(`effet : aucun cube dans le groupe « ${groupe} »`);
    return L;
  }
  function eau(k: number, t: number, o: THREE.Vector3) {
    const a = k * 2.399 + t * 0.16,
      y = 1 - (k + 0.5) / 6,
      r = Math.sqrt(1 - y * y),
      d = 0.98 + 0.14 * Math.sin(t * 0.7 + k * 1.7);
    return o.set(Math.cos(a) * r * d * 1.15, y * d * 0.82 + 2.35 + Math.sin(t * 0.5) * 0.08, Math.sin(a) * r * d * 1.15);
  }
  /* Quand le cube i part, de 0 (tout de suite) à 1 (le dernier). */
  function depart(i: number, A: Pose, B: Pose, KA: Etape, KB: Etape): number {
    const r = RND[i];
    let d = KA.sea ? (i < MORCEAUX ? (51 - i) / 51 : r.a) : clamp(A[i].p.distanceTo(tv.set(3, 3, 3)) / 9) * 0.7 + r.a * 0.3;
    if (KB.sea) d = i < LOST ? i / LOST : r.a * 0.6;
    return KB.retardEffet?.(i, A[i], B[i], r, cubes.length, d) ?? d; // effet de départ : vague, ligne, hasard, ordre
  }

  /* Les écarts qui évitent les collisions, calculés une fois par passage. */
  let evite: { A: Pose; B: Pose; ecart: Float32Array } | null = null;
  function ecarts(A: Pose, B: Pose, KA: Etape, KB: Etape, st: number): Float32Array {
    if (evite && ((evite.A === A && evite.B === B) || A.provisoire || B.provisoire)) return evite.ecart;
    const o = neuf(),
      va = (i: number) => A[i].s.x > 0 && B[i].s.x > 0,
      ecart = eviter({
        n: cubes.length,
        rayon: i => (va(i) ? Math.max(A[i].s.x, B[i].s.x) * 0.62 : 0),
        place(i, u, q) {
          const k = clamp((u - depart(i, A, B, KA, KB) * st) / (1 - st));
          melange(o, A[i], B[i], k, i, A, B, 0);
          q[0] = o.p.x;
          q[1] = o.p.y;
          q[2] = o.p.z;
          q[3] = Math.sin(Math.PI * inOut(k));
        },
      });
    evite = { A, B, ecart };
    return ecart;
  }

  function evaluer(pos: number, t: number): void {
    const n = Math.min(M.dernier - 1, Math.floor(pos)),
      u = pos - n,
      A = M.poses[n],
      B = M.poses[n + 1],
      KA = KEYS[n],
      KB = KEYS[n + 1],
      N = cubes.length;
    fr.n = n;
    fr.u = u;
    XE.n = N;
    const st = KB.st ?? 0.42; // part de la durée où les départs s'étalent (réglage `transition.decalage`)
    const O = KB.eviter ? ecarts(A, B, KA, KB, st) : null;
    for (let i = 0; i < N; i++) {
      const c = cubes[i],
        r = RND[i];
      const d = depart(i, A, B, KA, KB);
      const ua = KB.retard ? seg(u, 0, KB.retard) : u;
      melange(c, A[i], B[i], clamp((ua - d * st) / (1 - st)), i, A, B, KB.fonte != null ? 0 : KB.force);
      if (O) {
        const f = Math.sin(Math.PI * inOut(clamp((ua - d * st) / (1 - st))));
        c.p.x += O[i * 3] * f;
        c.p.y += O[i * 3 + 1] * f;
        c.p.z += O[i * 3 + 2] * f;
      }
      if (KB.effets?.length && c.s.x) {
        const k = clamp((ua - d * st) / (1 - st));
        XE.u = u;
        XE.k = k;
        XE.e = inOut(k);
        XE.bosse = Math.sin(Math.PI * XE.e);
        XE.i = i;
        XE.A = A[i];
        XE.B = B[i];
        XE.r = r;
        XE.t = t;
        for (const f of KB.effets) f(c, XE);
      } // effets de mouvement nommés
      if (KA.field && B[i].s.x) {
        const k = sseg(u, 0.36 + r.a * 0.12, 0.92);
        copie(c, B[i]);
        c.s.y *= k;
        c.s.x *= lerp(0.3, 1, k);
        c.s.z = c.s.x;
        c.p.y = YB + (B[i].p.y - YB) * k;
        c.raw = (1 - k) * 0.6;
        if (k <= 0) c.s.setScalar(0);
      }
      if (KB.field && A[i].s.x) {
        const e = inOut(clamp((u - r.a * 0.2) / 0.65));
        copie(c, A[i]);
        c.p.lerp(tv.set((r.b - 0.5) * 17, (r.c - 0.3) * 3, (r.d - 0.5) * 10), e);
        c.s.multiplyScalar(1 - sseg(e, 0.45, 1));
        c.brk = Math.max(c.brk, Math.min(1, e * 3));
        c.raw = Math.max(c.raw, e);
        c.q.multiply(tq.setFromAxisAngle(r.axis, e * 3));
      }
    }
    if (KB.neige) KB.neige(u, B); // entrée propre au type
    // effet « fonte » : un groupe de 12 cubes au plus se soulève et fond ; « regel » : l'eau regèle en cubes
    G.on = 0;
    if (KB.fonte != null) {
      const vises = cibles(KB.fonte, A);
      const L = sseg(u, 0.02, 0.42),
        x = seg(u, 0.34, 0.44);
      for (let k = 0; k < 12; k++) {
        const j = vises[k % vises.length],
          c = cubes[j];
        copie(c, A[j]);
        c.p.y += L * (1.15 + 0.25 * RND[k].a);
        c.p.x *= 1 + 0.12 * L;
        c.p.z *= 1 + 0.12 * L;
        goutte[k].copy(c.p).lerp(eau(k, t, tv), sseg(u, 0.46, 1));
        c.s.setScalar(x >= 1 ? 0 : 1 - 0.1 * x);
      }
      if (x > 0) {
        G.on = 1;
        G.liq = sseg(u, 0.36, 0.78);
        G.rouge = sseg(u, 0.5, 0.95);
        G.taille = lerp(0.93, 1, x);
      }
      for (let i = 0; i < (KB.fonte ? N : LOST); i++) {
        if (KB.fonte && (!A[i].s.x || vises.includes(i))) continue;
        const c = cubes[i];
        copie(c, A[i]);
        c.p.lerp(B[i].p, sseg(u, 0.1, 1));
        c.brk = Math.sin(Math.PI * seg(u, 0.08, 0.7)) * 0.22 * RND[i].c;
      }
    } else if (KB.regel != null) {
      const vises = cibles(KB.regel, B);
      const x = 1 - seg(u, 0.5, 0.6);
      for (let k = 0; k < 12; k++) {
        const j = vises[k % vises.length],
          c = cubes[j],
          b = B[j];
        goutte[k].copy(eau(k, t, tv)).lerp(b.p, inOut(seg(u, 0.06, 0.5)));
        copie(c, b);
        c.hot = 1;
        c.brk = b.brk * sseg(u, 0.7, 1);
        c.s.multiplyScalar(x >= 1 ? 0 : 1 - 0.1 * x);
      }
      if (x > 0) {
        G.on = 1;
        G.liq = 1 - sseg(u, 0.26, 0.52);
        G.rouge = 1;
        G.taille = lerp(0.93, 1, x) * lerp(B[vises[0]].s.x, 1, G.liq); // l'eau prend la taille des cubes qu'elle devient
      }
    } else if (KA.fonte != null && u < 0.45) {
      // la page d'après ne fait pas regeler l'eau : elle reste tant qu'on est sur la page, puis s'évapore
      for (let k = 0; k < GOUTTES; k++) eau(k, t, goutte[k]);
      G.on = G.liq = G.rouge = 1;
      G.taille = lerp(1, -0.7, sseg(u, 0, 0.45)); // sous zéro, même la jonction entre deux gouttes disparaît
    }
  }
  return { fr, goutte, G, eau, melange, evaluer };
}
