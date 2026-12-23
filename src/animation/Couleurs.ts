/** Les couleurs d'une page : lues une fois, puis mélangées d'une page à l'autre selon l'avancement du passage. */
import * as THREE from 'three';
import type { Etape } from '../moteur/Monde';
import { sseg } from '../outils/maths';
import type { Uniformes } from '../rendu/uniformes';
import { C } from '../scene/etat';

/** Une couleur : '#rrggbb', 'rgb(…)' ou [r, g, b] de 0 à 1. */
export const couleur = (x: any): THREE.Color => (Array.isArray(x) ? new THREE.Color().setRGB(x[0], x[1], x[2]) : new THREE.Color(x));
const BLANC = C('#fff');

/** Les couleurs d'une étape. */
export const coloris = (k: Etape) => ({
  eau: (k.eau || ['#8cc3e6', '#2d6db4']).map(couleur),
  bg: k.bg.map(couleur),
  ice: k.ice.map(couleur),
  alt: k.alt.map(couleur),
  ink: couleur(k.ink),
  via: k.via?.map(couleur),
  tp: couleur(k.tp),
  tn: couleur(k.tn),
  ch: k.ch.map(couleur),
});
export type Coloris = ReturnType<typeof coloris>;

/** Écrit dans les uniforms le mélange de deux coloris ; u : avancement du passage. */
export function melangerCouleurs(U: Uniformes, a: Coloris, b: Coloris, u: number): void {
  const k = sseg(u, 0.15, 0.85),
    milieu = Math.sin(Math.PI * k);
  U.uBgA.value.lerpColors(a.bg[0], b.bg[0], k);
  U.uBgB.value.lerpColors(a.bg[1], b.bg[1], k);
  if (b.via) {
    // une couleur de passage, au milieu du trajet
    const v = milieu ** 1.3 * 0.85;
    U.uBgA.value.lerp(b.via[0], v);
    U.uBgB.value.lerp(b.via[1], v);
  }
  U.uInk.value.lerpColors(a.ink, b.ink, k);
  U.uEauA.value.lerpColors(a.eau[0], b.eau[0], k);
  U.uEauB.value.lerpColors(a.eau[1], b.eau[1], k);
  U.uTrait.value.copy(U.uInk.value).lerp(BLANC, b.via ? milieu * 0.75 : 0);
  for (let i = 0; i < 3; i++) {
    U.uA.value[i].lerpColors(a.ice[i], b.ice[i], k);
    U.uB.value[i].lerpColors(a.alt[i], b.alt[i], k);
    U.uCh.value[i].lerpColors(a.ch[i], b.ch[i], k);
  }
  U.uTp.value.lerpColors(a.tp, b.tp, k);
  U.uTn.value.lerpColors(a.tn, b.tn, k);
}
