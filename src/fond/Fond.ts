/**
 * Le fond : un terrain vu de haut. Son altitude est calculée en petit, dans une texture ; le fond la dessine, et la glace la lit pour le déformer.
 * Le moteur s'en sert derrière ses scènes ; `fond()` (voir seul.ts) l'affiche sans cubes.
 */
import * as THREE from 'three';
import { BASE, inclure, PLEIN_ECRAN } from '../rendu/commun';
import type { Uniformes } from '../rendu/uniformes';
import { V } from '../scene/etat';
import type { FondLu } from './reglages';
import dessin from './shaders/fond.frag.glsl';
import altitudeFrag from './shaders/topo.frag.glsl';

/** Largeur maximale de la texture d'altitude : le terrain est doux, il n'a pas besoin de plus. */
const LARGEUR = 480;
/** Nombre d'ondes de choc suivies à la fois. */
export const ONDES = 6;

export interface Fond {
  /** le plan à mettre dans la scène */ plan: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** glissement du terrain */ sol: THREE.Vector3;
  /** Creuse doucement le terrain sous la souris (point de −1 à 1). */
  creuser(souris: { x: number; y: number } | null, largeur: number, hauteur: number, dt: number): void;
  /** Donne la vue de la caméra. plat : 1 à plat, 0 couché sur l'eau ; vue : hauteur visible ; tour : angle de la caméra. */
  orienter(cam: THREE.Camera, plat: number, vue: number, tour: number): void;
  /** Calcule l'altitude pour cette image. À appeler avant de dessiner la scène. */
  calculer(cam: THREE.Camera, largeur: number, hauteur: number): void;
  detruire(): void;
}

/** Un plan qui couvre l'écran, quelle que soit la caméra. */
function pleinEcran(uniforms: Record<string, THREE.IUniform>, fragmentShader: string, defines: Record<string, string>) {
  const plan = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms, defines, depthTest: false, depthWrite: false, vertexShader: PLEIN_ECRAN, fragmentShader }),
  );
  plan.frustumCulled = false;
  return plan;
}

/** `ondes` : pour chaque onde, son centre (x, y) et son âge (z, −1 si elle est libre). */
export function creerFond(
  renderer: THREE.WebGLRenderer,
  U: Uniformes,
  ondes: THREE.Vector3[],
  { constantes, souris: force }: FondLu,
): Fond {
  const altitude = {
    uNoise: U.uNoise,
    uTime: U.uTime,
    uC: U.uC,
    uBT: U.uBT,
    uBB: U.uBB,
    uSeaY: U.uSeaY,
    uInv: U.uInv,
    uOeil: U.uOeil,
    uDr: U.uDr,
    uDa: U.uDa,
    uAsp: { value: 1 },
    uSol: { value: V() },
    uPlat: { value: 1 },
    uVue: { value: 9 },
    uMain: { value: V() },
    uChoc: { value: ondes },
  };
  const texture = new THREE.WebGLRenderTarget(4, 4, {
      type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
    }),
    calcul = pleinEcran(altitude, altitudeFrag, constantes),
    scene = new THREE.Scene().add(calcul),
    plan = pleinEcran(U, inclure(dessin, { base: BASE }), constantes);
  U.uH.value = texture.texture;
  plan.renderOrder = -10;

  return {
    plan,
    sol: altitude.uSol.value,
    creuser(souris, largeur, hauteur, dt) {
      if (!souris) return;
      const f = 1 - Math.exp(-dt * 5),
        m = altitude.uMain.value;
      m.x += ((souris.x * 0.5 * largeur) / hauteur - m.x) * f;
      m.y += (souris.y * 0.5 - m.y) * f;
      m.z += (force - m.z) * f;
    },
    orienter(cam, plat, vue, tour) {
      const f = altitude.uSol.value;
      cam.updateMatrixWorld();
      U.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      altitude.uPlat.value = plat;
      altitude.uVue.value = vue;
      U.uPV.value.set(plat, vue, U.uSeaY.value);
      U.uGl.value.set((0.36 * f.x + 0.48 * f.y - 0.8 * f.z) / 1.15, (-0.8 * f.x + 0.6 * f.y) / 1.15);
      U.uInv.value.copy(U.uVP.value).invert();
      U.uOeil.value.copy(cam.position);
      U.uDa.value.set(-Math.sin(tour), 0, -Math.cos(tour));
      U.uDr.value.set(Math.cos(tour), 0, -Math.sin(tour));
    },
    calculer(cam, largeur, hauteur) {
      const w = Math.min(LARGEUR, Math.ceil(largeur / 3)),
        h = Math.ceil((w * hauteur) / largeur);
      if (texture.width !== w || texture.height !== h) texture.setSize(w, h);
      altitude.uAsp.value = largeur / hauteur;
      renderer.setRenderTarget(texture);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
    },
    detruire() {
      texture.dispose();
      for (const m of [plan, calcul]) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
