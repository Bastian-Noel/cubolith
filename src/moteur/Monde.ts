/**
 * Le « monde » : l'état partagé par tous les modules du moteur. Il y en a un par scène, donc plusieurs scènes vivent sur la même page sans se gêner.
 * Un module ne garde pour lui que ce qui ne regarde personne d'autre.
 */
import type * as THREE from 'three';
import type { Etiquette, EvenementsHistoire, OptionsMoteur, Page } from '../api';
import type { CatalogueEffets, Depart, Effet } from '../animation/Effets';
import type { Cadre } from '../camera/Camera';
import type { Pointeur } from '../connecteurs/Pointeur';
import type { CatalogueMateriaux } from '../materiaux/Materiaux';
import type { Emetteur } from '../outils/Emetteur';
import type { FondLu } from '../fond/reglages';
import type { Uniformes } from '../rendu/uniformes';
import type { CubeEtat, HasardCube, Pose } from '../scene/etat';

export interface Ecran {
  /** largeur et hauteur en pixels CSS */ w: number;
  h: number;
  /** recul de la caméra pour les écrans étroits */ fit: number;
  /** 1 sur téléphone */ m: number;
}

/** Nombre de cubes d'origine : le plus petit réservoir. */
export const CUBES_MIN = 150;
/** Les cubes 40 à 51 : la cible d'origine des effets « fonte » et « regel », et les morceaux perdus de la banquise. */
export const PERDU = 40;
export const MORCEAUX = 52;

/** Ce qui décide de la page demandée : le défilement, ou des appels à `aller`. */
export interface Conducteur {
  /** étape demandée (fractionnaire pendant un geste) */ cible: number;
  /** dernière étape posée */ depart: number;
  aller(x: number): void;
  poser(x: number): void;
  /** appelé à chaque image */ aimant(ms: number, affichee: number): void;
  detruire(): void;
}

/** L'endroit où la scène est dessinée : la fenêtre entière (`histoire`) ou un bloc de la page (`scene`). */
export interface Hote {
  toile: HTMLCanvasElement;
  taille(): { w: number; h: number };
  mobile(w: number): boolean;
  /** coin haut gauche de la toile dans la fenêtre */ origine(): { x: number; y: number };
  /** les textes que la 3D contourne, un par page */ textes: HTMLElement[];
  /** où poser l'infobulle */ bulles: HTMLElement;
  /** fond transparent */ transparent: boolean;
  /** sans distance de caméra, la lib cadre les cubes */ cadrage: boolean;
  surTaille(f: () => void): void;
  /** après un changement de taille */ apresTaille(etapes: number): void;
  detruire(): void;
}

/** Ce qu'un type de page rend au moteur. */
export interface TypeDePage {
  /** place le cube i ; laisser `s.s` à 0 pour un cube absent */ place(i: number, s: CubeEtat): void;
  /** nombre de cubes nécessaires */ besoin?: () => number;
  /** texte de survol du cube i */ info?: (i: number) => string | undefined;
  /** repères donnés aux étiquettes */ repere?: any;
  /** entrée propre au type, rejouée selon l'avancement u */ neige?: (u: number, B: Pose) => void;
  /** la mer et la banquise */ sea?: 0 | 1;
  /** vue sous l'eau */ sous?: 0 | 1;
  /** champ de lames */ field?: 0 | 1;
  tri?: number; // lames : 0 dans l'ordre du calendrier, 1 triées, entre les deux pendant le changement
  /** dérive réduite */ calme?: 0 | 1;
  /** l'onde et le survol lèvent les cubes au lieu de les écarter */ plat?: 0 | 1;
  elargir?: 0 | 1;
  choc?: number;
  leve?: number;
  retard?: number;
}

/** Une page de l'utilisateur, prête pour le moteur. */
export interface Etape extends TypeDePage {
  page: any;
  nom?: string;
  tp: any;
  tn: any;
  ch: any[];
  bg: any[];
  ice: any[];
  alt: any[];
  ink: any;
  via?: any[];
  eau?: any[];
  nuit: 0 | 1;
  /** tour, hauteur, distance */ cam: [number, number, number];
  shift: number;
  /** la lib calcule la distance pour que tout tienne dans l'image */ auto: boolean;
  cadre?: Cadre;
  mdy?: number;
  readonly dy?: number;
  readonly mz?: number;
  dur?: number;
  haut: 0 | 1;
  /** « fonte » ou « regel » : le nom du groupe visé ('' : les cubes 40 à 51) */ fonte?: string;
  regel?: string;
  effets: Effet[];
  retardEffet?: Depart | null;
  /** étalement des départs */ st?: number;
  /** dispersion et cassures en route, de 0 à 1 */ force: number;
  eviter: boolean;
  assoc: boolean;
  ambiance: number;
  texte: HTMLElement | null;
  labels: () => Etiquette[];
}

/** Les réglages nommés propres à une scène. */
export interface Registre {
  cameras: Record<string, any>;
  types: Record<string, (page: any, n: number, ctx: any) => TypeDePage>;
  effets: CatalogueEffets;
  materiaux: CatalogueMateriaux;
}

/** Une onde de choc : t (secondes, −1 : libre), o (origine), e (sur l'écran), f (pour les lames). */
export interface Onde {
  t: number;
  o: THREE.Vector3;
  e: THREE.Vector3;
  f: THREE.Vector4;
}

export interface Monde {
  opts: OptionsMoteur;
  pages: Page[];
  registre: Registre;
  ev: Emetteur<EvenementsHistoire>;
  ecran: Ecran;
  hote: Hote;
  conducteur: Conducteur;
  pointeur: Pointeur;
  /** mouvement réduit : rien ne bouge tout seul */ reduit: boolean;

  etapes: Etape[];
  /** numéro de la dernière étape */ dernier: number;
  /** numéro de la première page de chaque sorte (−1 : aucune) */ index: {
    relief: number;
    sculptures: number;
    cases: number;
    survolLames: number;
  };
  /** les places de chaque étape */ poses: Pose[];
  /** l'état affiché de chaque cube */ cubes: CubeEtat[];
  hasards: HasardCube[];
  /** centre de chaque morceau de banquise */ foyers: THREE.Vector3[];

  /** position affichée, en étapes */ position: number;
  vitesse: number;
  /** la souris dans la scène, de −1 à 1 (null : ailleurs) */ souris: THREE.Vector2 | null;
  /** la souris sur l'écran, et sa valeur adoucie */ inclinaison: { sx: number; sy: number; x: number; y: number };
  ondes: Onde[];
  /** de 1 à 0 : petit regel de la banquise quand on recommence */ soin: number;

  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  U: Uniformes;
  /** réglages du fond, partagés par tous les shaders qui le montrent */ fond: FondLu;

  /** quelque chose a changé : redessine (sert quand rien ne bouge tout seul) */ reveiller(): void;
}

export const ondesActives = (M: Monde): Onde[] => M.ondes.filter(o => o.t >= 0);
