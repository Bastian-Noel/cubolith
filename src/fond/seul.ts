/**
 * Le fond tout seul, sans cubes : un décor vivant pour n'importe quel bloc de page.
 *
 *   import { fond } from 'cubolith/fond';
 *   const f = fond('#entete', { couleurs:['#e9f6ff', '#b9dcf5'], encre:'#0a5cab', motif:'points' });
 *   f.regler({ nombre: 50 });      // change ce qu'on donne, garde le reste
 */
import * as THREE from 'three';
import { couleur } from '../animation/Couleurs';
import type { Couleur } from '../api';
import { Pointeur } from '../connecteurs/Pointeur';
import { hoteBloc } from '../hotes/bloc';
import { creerUniformes } from '../rendu/uniformes';
import { V } from '../scene/etat';
import { creerFond, ONDES, type Fond } from './Fond';
import { lireFond, type ReglagesFond } from './reglages';

export interface OptionsFond extends ReglagesFond {
  /** dégradé selon l'altitude : [bas du relief, haut du relief] */ couleurs?: readonly [Couleur, Couleur];
  /** couleur du trait */ encre?: Couleur;
  /** un clic lance une onde (oui) */ choc?: boolean;
  /** densité de pixels maximale (2) */ pixelsMax?: number;
}
export interface FondSeul {
  readonly toile: HTMLCanvasElement;
  /** Change des réglages, sans toucher aux autres. */
  regler(reglages: OptionsFond): FondSeul;
  /** Lance une onde. x, y : de −1 à 1, y vers le haut. */
  choc(x: number, y: number): FondSeul;
  detruire(): void;
}

/** Durée de vie d'une onde, en secondes. */
const VIE = 5;
/** Durée du premier tracé des courbes, en secondes. */
const TRACE = 2.6;

export function fond(bloc: string | HTMLElement, options: OptionsFond = {}): FondSeul {
  THREE.ColorManagement.enabled = false;
  const hote = hoteBloc(bloc, {}),
    renderer = new THREE.WebGLRenderer({ canvas: hote.toile }),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(22, 1, 1, 260),
    U = creerUniformes(Array.from({ length: 12 }, () => V())),
    ondes = Array.from({ length: ONDES }, () => V(0, 0, -1)),
    pointeur = new Pointeur({ zone: hote.toile.parentElement! }),
    calme = matchMedia('(prefers-reduced-motion: reduce)');
  const reglages: OptionsFond = {};
  let terrain: Fond | null = null,
    trame = 0,
    visible = true,
    avant = 0,
    detruit = false;
  hote.toile.setAttribute('aria-hidden', 'true'); // un décor : rien à lire
  U.uC.value.set(0.5, 0.5);
  U.uShade.value = 0;

  function regler(nouveaux: OptionsFond): void {
    const { couleurs = ['#e9f6ff', '#b9dcf5'], encre = '#0a5cab', choc: _, pixelsMax: __, ...motif } = Object.assign(reglages, nouveaux),
      suivant = creerFond(renderer, U, ondes, lireFond(motif));
    if (terrain) {
      scene.remove(terrain.plan);
      terrain.detruire();
    }
    terrain = suivant;
    scene.add(terrain.plan);
    U.uBgA.value.copy(couleur(couleurs[0]));
    U.uBgB.value.copy(couleur(couleurs[1]));
    U.uInk.value.copy(couleur(encre));
    U.uTrait.value.copy(U.uInk.value);
    dessiner(0);
  }
  function choc(x: number, y: number): void {
    const { w, h } = hote.taille(),
      libre = ondes.find(o => o.z < 0) ?? ondes.reduce((a, b) => (b.z > a.z ? b : a)); // aucune de libre : la plus vieille
    libre.set((x * 0.5 * w) / h, y * 0.5, 0);
  }
  function dessiner(dt: number): void {
    const { w, h } = hote.taille();
    if (!(w > 0 && h > 0) || !terrain) return;
    U.uTime.value += dt;
    U.uTrace.value = calme.matches ? 1 : Math.min(1, U.uTrace.value + dt / TRACE);
    for (const o of ondes) if (o.z >= 0) o.z = o.z + dt > VIE ? -1 : o.z + dt;
    terrain.creuser(pointeur.ndc, w, h, dt);
    terrain.orienter(cam, 1, 9, 0);
    terrain.calculer(cam, w, h);
    renderer.render(scene, cam);
  }
  function redimensionner(): void {
    const { w, h } = hote.taille();
    if (!(w > 0 && h > 0)) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, reglages.pixelsMax ?? 2));
    renderer.setSize(w, h, false);
    U.uDpr.value = renderer.getPixelRatio();
    renderer.getDrawingBufferSize(U.uRes.value);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    dessiner(0);
  }
  function boucle(ms: number): void {
    trame = 0;
    const dt = Math.min(0.05, (ms - avant) / 1000);
    avant = ms;
    dessiner(dt);
    relancer();
  }
  /** Rien ne bouge en mouvement réduit, ni hors de l'écran. */
  function relancer(): void {
    if (!trame && visible && !detruit && !calme.matches) trame = requestAnimationFrame(boucle);
  }

  const oeil = new IntersectionObserver(L => {
    visible = L[L.length - 1].isIntersecting;
    relancer();
  });
  regler(options);
  redimensionner();
  hote.surTaille(redimensionner);
  oeil.observe(hote.toile);
  calme.addEventListener('change', relancer);
  pointeur.on('clic', ({ ndc }) => {
    if (reglages.choc !== false) choc(ndc.x, ndc.y);
  });
  relancer();

  const api: FondSeul = {
    toile: hote.toile,
    regler(r) {
      regler(r);
      return api;
    },
    choc(x, y) {
      choc(x, y);
      return api;
    },
    detruire() {
      if (detruit) return;
      detruit = true;
      cancelAnimationFrame(trame);
      oeil.disconnect();
      calme.removeEventListener('change', relancer);
      pointeur.detruire();
      terrain?.detruire();
      U.uNoise.value.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      hote.detruire();
    },
  };
  return api;
}
