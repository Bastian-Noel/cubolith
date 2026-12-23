/**
 * Les événements faits pour le son. La lib ne joue rien : elle dit ce qui se passe et le site choisit ses sons.
 * Rien n'est calculé tant que le site n'a pas appelé `audio(true)`.
 */
import type * as THREE from 'three';
import { clamp } from '../outils/maths';
import { V } from '../scene/etat';
import type { Monde } from './Monde';

export function creerEchos(M: Monde, fr: { n: number; u: number }, banquiseVisible: () => boolean, lamesVisibles: () => boolean) {
  let ecoute = false;
  function craque(v = 1) {
    if (ecoute) M.ev.emettre('craque', { v, pan: M.souris ? M.souris.x * 0.8 : 0 });
  }
  /** À appeler à chaque image. */
  function image(dt: number): void {
    if (!ecoute) return;
    const pic = (k: number, f = 1) => Math.max(0, 1 - Math.abs(M.position - k) * f);
    M.ev.emettre('ambiance', {
      dt,
      vitesse: Math.abs(M.vitesse),
      chaud: Math.min(
        1,
        M.etapes.reduce((s, k, i) => s + pic(i) * k.ambiance, 0),
      ),
    });
    ecouterGlace(dt);
  }
  /* Chaque cube est écouté : il craque quand il s'ouvre, il fait « toc » quand il se referme. Le son suit donc exactement l'image. */
  let etat = new Float32Array(M.cubes.length);
  const etatC = new Float32Array(52),
    pe = V();
  let repos = 0,
    sable = 0;
  function ecouterGlace(dt: number): void {
    repos -= dt;
    const pan = (p: THREE.Vector3) => clamp(pe.copy(p).project(M.cam).x, -1, 1) * 0.8;
    let ouvre = -1,
      ferme = -1,
      no = 0,
      nf = 0,
      bloc = -1;
    for (let i = 0; i < M.cubes.length; i++) {
      const c = M.cubes[i],
        b = c.s.x < 0.05 ? 0 : c.melt > 0.01 ? c.melt * 0.6 : c.brk,
        a = etat[i];
      etat[i] = b;
      if (a <= 0.3 && b > 0.3) {
        ouvre = i;
        no++;
      } else if (a >= 0.14 && b < 0.14) {
        ferme = i;
        nf++;
      }
    }
    if (banquiseVisible())
      for (let i = 0; i < 52; i++) {
        const b = M.U.uCell.value[i];
        if (etatC[i] <= 0.4 && b > 0.4 && b < 1) bloc = i;
        etatC[i] = b;
      }
    if (repos <= 0) {
      if (bloc >= 0) {
        M.ev.emettre('banquise:fissure', { pan: pan(M.foyers[bloc]) });
        repos = 0.05;
      } else if (ouvre >= 0) {
        M.ev.emettre('cube:ouvre', { i: ouvre, n: no, pan: pan(M.cubes[ouvre].p) });
        repos = 0.045;
      } else if (ferme >= 0) {
        M.ev.emettre('cube:ferme', { i: ferme, n: nf, pan: pan(M.cubes[ferme].p) });
        repos = 0.05;
      }
    }
    // les 23 376 lames en mouvement : une pluie de grains très fins
    if (lamesVisibles() && fr.u > 0.02 && fr.u < 0.98 && Math.abs(M.vitesse) > 0.03 && (sable -= dt) < 0) {
      sable = 0.05 + Math.random() * 0.05;
      M.ev.emettre('lames:grain', {});
    }
  }
  let cranT = 0;
  /** Le grand chiffre monte ou descend d'un cran. */
  function cran(k: number, monte: boolean): void {
    const t = performance.now();
    if (!ecoute || t - cranT < 55) return;
    cranT = t;
    M.ev.emettre('cran', { k, monte });
  }
  /** Une courbe du relief s'efface. */
  function courbe(v: number): void {
    if (ecoute) M.ev.emettre('courbe', { valeur: v });
  }
  /** On survole un cube. */
  function cube(i: number): void {
    if (ecoute) M.ev.emettre('cube:note', { i, pan: M.souris ? M.souris.x * 0.8 : 0 });
  }

  return {
    craque,
    image,
    cran,
    courbe,
    cube,
    ecouter(on: boolean) {
      ecoute = !!on;
    },
    agrandir() {
      const l = new Float32Array(M.cubes.length);
      l.set(etat);
      etat = l;
    },
  };
}
