/** Ce qui se passe sous la souris : le cube ou le jour visé, son infobulle, et l'onde de choc d'un clic. */
import * as THREE from 'three';
import type { Point } from '../connecteurs/Pointeur';
import type { Lames } from '../objets/Lames';
import { clamp } from '../outils/maths';
import { HAUT as UP, Q, V } from '../scene/etat';
import { ondesActives, type Monde } from './Monde';

export function creerSurvol(
  M: Monde,
  lames: Lames | null,
  rangDe: (n: number, i: number) => number,
  { surCube, surChoc }: { surCube: (i: number) => void; surChoc: () => void },
) {
  const bulle = document.createElement('span');
  bulle.className = 'lab';
  M.hote.bulles.append(bulle);

  const ray = new THREE.Raycaster(),
    plan = new THREE.Plane(UP, -0.25),
    pv = V(),
    tq = Q(),
    lr = V(),
    dep = V(),
    ld = V(),
    iq = Q();
  /** hauteur du survol de chaque cube, de 0 à 1 */ let leve = new Float32Array(M.cubes.length);
  let pris = -1;
  /** Le cube sous la souris (−1 : aucun), quand la page est posée. */
  function viser(): number {
    // rayon de la M.souris contre chaque cube, dans son repère
    if (!M.souris || Math.abs(M.position - Math.round(M.position)) > 0.03) return -1;
    ray.setFromCamera(M.souris, M.cam);
    let b = -1,
      bd = 1e9;
    for (let i = 0; i < M.cubes.length; i++) {
      const s = M.cubes[i];
      if (s.s.x < 0.1 || s.raw > 0.5) continue;
      iq.copy(s.q).invert();
      lr.copy(ray.ray.origin).sub(s.p).applyQuaternion(iq);
      ld.copy(ray.ray.direction).applyQuaternion(iq);
      let a = -1e9,
        z = 1e9;
      for (const c of 'xyz') {
        const h = s.s[c] / 2,
          u = (-h - lr[c]) / ld[c],
          v = (h - lr[c]) / ld[c];
        a = Math.max(a, Math.min(u, v));
        z = Math.min(z, Math.max(u, v));
      }
      if (a < z && a > 0 && a < bd) ((bd = a), (b = i));
    }
    return b;
  }
  /** (x, y) de −1 à 1 : quel cube est là, et le texte de sa page. */
  function toucher(x: number, y: number): { i: number; info: string | undefined } {
    const avant = M.souris;
    M.souris = new THREE.Vector2(x, y);
    const i = viser();
    M.souris = avant;
    return { i, info: i >= 0 ? M.etapes[Math.round(M.position)].info?.(rangDe(Math.round(M.position), i)) : undefined };
  }
  /** Soulève le cube survolé et propage les ondes de choc. */
  function remuer(dt: number, kn: number): void {
    const p = viser();
    if (p !== pris) {
      pris = p;
      if (p >= 0) surCube(p);
      M.ev.emettre('cube:survol', { i: p });
    }
    for (const o of M.ondes) {
      if (o.t >= 0 && (o.t += dt) > 2.6) o.t = -1;
      o.e.z = o.t;
      o.f.set(o.o.x, 0, o.o.z, o.t);
    }
    const vives = ondesActives(M);
    const K = M.etapes[kn],
      plat = K.plat,
      dirx = lr.copy(M.cam.position).normalize();
    for (let i = 0; i < M.cubes.length; i++) {
      const s = M.cubes[i];
      leve[i] += ((i === pris ? 1 : 0) - leve[i]) * (1 - Math.exp(-dt * 11));
      if (!s.s.x) continue;
      if (vives.length) {
        dep.set(0, 0, 0);
        let tour = 0;
        for (const o of vives) {
          ld.copy(s.p).sub(o.o);
          const D = ld.length(),
            g = D - o.t * 7.5,
            a = Math.exp(-g * g * 1.3) * Math.exp(-o.t * 1.1);
          if (a < 0.002) continue;
          tour += a;
          if (plat) dep.y += a * (K.choc || 0.9);
          else {
            dep.addScaledVector(D > 0.01 ? ld.divideScalar(D) : UP, a * 0.75);
            dep.y += a * 0.25;
          }
        }
        if (tour) {
          dep.clampLength(0, 2.4);
          s.p.add(dep);
          s.q.premultiply(tq.setFromAxisAngle(M.hasards[i].axis, Math.min(tour, 1.5) * 0.35 * (plat ? 0.3 : 1)));
        }
      }
      const l = leve[i];
      if (l > 0.002) {
        if (plat) s.p.y += l * (K.leve || 0.22);
        else {
          s.p.addScaledVector(dirx, l * 0.42);
          s.p.y += l * 0.18;
        }
        if (K.elargir) {
          s.s.x *= 1 + l * 0.3;
          s.s.z = s.s.x;
        }
      }
    }
  }
  function infoCube() {
    const t = pris >= 0 && M.etapes[Math.round(M.position)].info?.(rangDe(Math.round(M.position), pris));
    if (!t) return;
    poserBulle(t);
  } // la bulle de survol : le texte vient de la page (survol)
  let bulleVue = false,
    bulleOuverte = false;
  function poserBulle(t: string): void {
    const souris = M.souris;
    if (!souris) return;
    bulleVue = true;
    if (M.opts.infobulle === false) {
      M.ev.emettre('bulle', { texte: t, x: (souris.x * 0.5 + 0.5) * M.ecran.w, y: (0.5 - souris.y * 0.5) * M.ecran.h, cube: pris });
      return;
    }
    bulle.textContent = t;
    bulle.className = 'lab f';
    bulle.style.opacity = '1';
    const w = bulle.offsetWidth / 2 + 8;
    bulle.style.transform = `translate(-50%,-50%) translate(${clamp((souris.x * 0.5 + 0.5) * M.ecran.w, w, M.ecran.w - w)}px,${(0.5 - souris.y * 0.5) * M.ecran.h - 46}px)`;
  }
  /** Lance une onde de choc au point (x, y) de l'écran. `clic` : la personne a touché ce point, donc il est aussi survolé. */
  function choc(ndc: Point, clic: boolean): void {
    const souris = new THREE.Vector2(ndc.x, ndc.y);
    if (clic) M.souris = souris;
    ray.setFromCamera(souris, M.cam);
    const p = viser(),
      onde = M.ondes.reduce((a, b) => (a.t < 0 ? a : b.t < 0 || b.t > a.t ? b : a)); // une onde libre, sinon la plus ancienne
    if (p >= 0) onde.o.copy(M.cubes[p].p);
    else {
      plan.normal.set(
        0,
        M.etapes[Math.round(M.position)].field || (M.etapes[Math.round(M.position)].sea && !M.etapes[Math.round(M.position)].sous) ? 1 : 0,
        0,
      );
      if (!plan.normal.y) plan.normal.copy(M.cam.position).normalize();
      if (!ray.ray.intersectPlane(plan, onde.o)) return;
      plan.normal.copy(UP);
    }
    onde.t = 0;
    onde.e.set((souris.x * 0.5 * M.ecran.w) / M.ecran.h, souris.y * 0.5, 0);
    surChoc();
    M.reveiller();
  }
  /** À appeler après chaque image : place l'infobulle. */
  function survol(): void {
    bulleVue = false;
    survolImage();
    if (M.opts.infobulle === false) {
      if (bulleOuverte && !bulleVue) M.ev.emettre('bulle:fin', {});
      bulleOuverte = bulleVue;
    }
  } // infobulle:false : événements « bulle » et « bulle:fin » au lieu de la bulle de la lib
  function survolImage() {
    if (lames) lames.FU.uPick.value = -1;
    bulle.style.opacity = '0';
    infoCube();
    const LJ = M.index.survolLames;
    if (!M.souris || !lames || LJ < 0 || Math.abs(M.position - LJ) > 0.02) return;
    ray.setFromCamera(M.souris, M.cam);
    if (!ray.ray.intersectPlane(plan, pv)) return;
    const c = Math.round(pv.x / 0.0505 + 182.5),
      r = Math.round(pv.z / 0.158 + 32),
      i = lames.PARCASE.get(r * 400 + c);
    if (i === undefined || c < 0 || c > 365) return;
    const v = lames.jours[i][2];
    lames.FU.uPick.value = c + r * 400;
    poserBulle(M.etapes[LJ].page.survol({ jour: i, valeur: v }));
  }

  return {
    survol,
    remuer,
    choc,
    toucher,
    agrandir() {
      const l = new Float32Array(M.cubes.length);
      l.set(leve);
      leve = l;
    },
    detruire: () => bulle.remove(),
  };
}
