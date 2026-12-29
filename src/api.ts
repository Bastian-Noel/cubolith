/**
 * Les types publics de la lib : ce que le site écrit (options, pages) et ce qu'il reçoit (événements).
 * Ils donnent l'autocomplétion et la vérification dans un éditeur ; la lib ne les lit pas à l'exécution.
 */
import type { ReglagesFond } from './fond/reglages';
import type { Defilement } from './connecteurs/Defilement';
import type { Pointeur } from './connecteurs/Pointeur';
import type { Materiau } from './materiaux/Materiaux';
import type { RegleCouleur, ReglageCouleur, ReglageMateriau } from './dispositions/CouleurCube';
import type { OptionsSerie, Serie } from './donnees/serie';
import type { ReglagesRecomposition } from './moteur/Poses';
import type { FabriqueDeType } from './dispositions/contexte';
import type { OptionsFilm } from './interface/film';
import type { SpecEffet, Fabrique } from './animation/Effets';
import type { ReglagesTransition } from './animation/Transition';

/** Une couleur : '#rrggbb', '#rgb', 'rgb(r,g,b)', ou [r, g, b] de 0 à 1. */
export type Couleur = string | [number, number, number];

/** Les réglages communs aux histoires et aux scènes. */
export interface OptionsMoteur {
  /** le connecteur de souris et de clics (un par défaut) */ pointeur?: Pointeur;
  /** éléments au-dessus desquels la souris et les clics ne touchent pas la scène */ ignorer?: {
    ignorerDeplacement?: string;
    ignorerClic?: string;
  };
  /** 'haute' (par défaut, l'image d'origine) | 'moyenne' | 'basse' : plafond de pixels et résolution pendant les passages */ qualite?:
    'haute' | 'moyenne' | 'basse';
  /** plafond de la densité de pixels (2 en haute, 1,5 en moyenne, 1 en basse) */ pixelsMax?: number;
  /** part de la résolution gardée pendant un passage, de 0 à 1 (1, .85, .7 selon la qualité) */ resolutionPassage?: number;
  /** false : la lib n'affiche plus sa bulle de survol, elle envoie « bulle » et « bulle:fin » et c'est ton interface qui l'affiche */ infobulle?: boolean;
  /** false : un clic ne lance plus l'onde de choc ; c'est ton code qui l'appelle avec choc(x, y) */ choc?: boolean;
  /** false : la caméra ne penche plus vers la souris */ inclinaison?: boolean;
  /** 'tout' : toutes les pages sont préparées avant l'affichage · 'voisines' : la première, puis celles d'à côté pendant les temps morts · false : aucune.
   *  Par défaut : 'tout' pour une histoire, 'voisines' pour une scène */ precharger?: 'tout' | 'voisines' | false;
  /** 'auto' (par défaut) suit le réglage du système · 'reduit' : rien ne bouge tout seul · 'plein' : toujours animé */ mouvement?:
    'auto' | 'reduit' | 'plein';
  /** cubes réservés d'avance ; sinon leur nombre suit les pages */ cubes?: number;
  /** au-delà, une page est refusée avec un message (600) */ cubesMax?: number;
  /** le fond : false (transparent, la page se voit derrière), ou ses réglages (motif, nombre, epaisseur, vitesse…) */ fond?:
    boolean | ReglagesFond;
  /** police du grand chiffre, comme en CSS : '"Mona Sans",Arial' */ police?: string;
}

export interface OptionsHistoire extends OptionsMoteur {
  /** le canevas ('#stage') : obligatoire */ toile?: string;
  /** un élément de texte par page, dans l'ordre ('main > section') : la 3D évite sa zone */ textes?: string;
  /** l'élément qui donne sa hauteur au défilement ('#scroller') */ defilement?: string;
  /** où mettre l'infobulle du survol ('#labs') */ etiquettes?: string;
}

export interface OptionsScene extends OptionsMoteur {
  /** vrai : cadrage de téléphone (scène centrée, textes en haut) */ mobile?: boolean;
  /** caméras, types et effets nommés, pour cette scène seulement */ cameras?: Record<string, CameraReglages>;
  types?: Record<string, FabriqueDeType>;
  effets?: Record<string, Fabrique>;
  materiaux?: Record<string, Materiau>;
}

export interface Couleurs {
  /** dégradé du fond : [haut, bas] */ fond?: readonly Couleur[];
  /** couleur du texte */ encre?: Couleur;
  /** glace : [clair, moyen, profond], ou un nom ('bleu', 'indigo', 'violet', 'turquoise') */ glace?: readonly Couleur[] | string;
  reflet?: readonly Couleur[] | string;
  eau?: readonly Couleur[];
  /** teinte des cubes violets, des cubes verts, de la chaleur */ violet?: readonly number[];
  vert?: readonly number[];
  chaud?: readonly (readonly number[])[];
  via?: unknown;
  /** fond sombre, texte clair */ nuit?: boolean;
}

export interface CameraReglages {
  /** angle autour de la scène, en degrés ('+12' : 12 de plus que la base) */ tour?: number | string;
  /** angle de plongée */ hauteur?: number | string;
  /** hauteur de scène visible ; 'auto' : la lib cadre tous les cubes (c'est ce que fait une scène quand rien n'est donné) */ distance?:
    number | string;
  /** décale la scène dans l'image, en part de la largeur */ decalage?: number | string;
  /** descend (+) ou monte (−) la scène dans l'image, en part de la hauteur ; sans effet quand la lib cadre elle-même */ dy?: number;
  /** le nom d'une caméra déclarée avec histoire().camera(nom, …) */ base?: string;
}

/** Un texte accroché à un point de la scène (voir `Etiquettes`, qui les affiche). */
export interface Etiquette {
  /** `\n` : à la ligne */ texte: string;
  /** l'endroit montré, dans la scène */ point: readonly [x: number, y: number, z: number];
  /** une ou plusieurs classes CSS, au choix */ style?: string;
  /** écart en pixels [droite, bas] ; s'il monte ou descend, un trait relie l'étiquette à son point */ decalage?: readonly [
    droite: number,
    bas: number,
  ];
  /** ce que tu veux retrouver dans `placer` */ [reglage: string]: unknown;
}

/** Ce que toutes les pages ont en commun. Les réglages d'un type de page (`valeurs`, `groupes`, `points`…) viennent en plus. */
export interface Page {
  nom?: string;
  /** pour ta barre de chapitres */ chapitre?: string;
  /** le type de page : 'matrice', 'colonnes', 'barres', 'nuee', 'tas', 'piles', 'cases', 'carte', 'lames', 'relief', 'sculptures', 'banquise', ou un type ajouté avec histoire().type() */ type: string;
  couleurs?: Couleurs;
  /** le nom d'une caméra, ses réglages, ou une base avec des écarts */ camera?: string | CameraReglages;
  /** déplace tous les cubes de la page */ position?: [number, number, number];
  /** agrandit tous les cubes de la page */ echelle?: number;
  /** durée du passage vers cette page, en secondes */ duree?: number;
  /** comment les cubes arrivent : 'fonte', 'regel', un effet du catalogue, des réglages { type, … }, une fonction, ou une liste */ effet?:
    SpecEffet | SpecEffet[];
  /** 'cle' (par défaut) : le cube numéro k va à la place numéro k, c'est toi qui numérotes · 'auto' : la lib associe chaque cube à la place la plus proche (distance totale minimale, par groupe). Pas sur la première page, ni avec l'effet fonte ou regel, ni juste avant. */ association?:
    'cle' | 'auto';
  /** comment les cubes vont de la page d'avant à celle-ci : chemin, décalage, ordre de départ, entrée, sortie, et ces réglages par groupe */ transition?: ReglagesTransition;
  /** chaleur de l'ambiance sonore, de 0 à 1 */ ambiance?: number;
  /** le texte de l'infobulle : reçoit l'information du cube ou du jour touché */ survol?: (info: any) => string;
  /** le grand chiffre derrière la glace : '−17', ou { valeur, de } pour compter depuis `de` */ chiffre?:
    string | number | { valeur: string | number; de?: number };
  /** ce que disent les lecteurs d'écran ; sinon un résumé des données */ description?: string;
  /** les étiquettes de la page, affichées par `new Etiquettes(histoire)` ou par ton code */ etiquettes?: (repere: any) => Etiquette[];
  /** 'glace' (par défaut), 'verre', 'metal', 'or', 'cuivre', 'bois', 'pierre', 'porcelaine', 'plastique', 'carton', 'neige', 'braise', 'gelee', 'neon', ou le tien ; ou une fonction du cube */ materiau?: ReglageMateriau;
  /** règles de couleur et de matériau, par plage ou par groupe */ colorier?: RegleCouleur[];
  /** un sélecteur : le texte de la page */ texte?: string;
  /** texte en haut de l'écran plutôt qu'à côté */ texteEnHaut?: boolean;
  /** réglages propres au type de page */ [reglage: string]: unknown;
}

/** Un groupe de cubes : une plage [début, fin[ de numéros, une disposition, une place, des matières. */
export interface GroupeCubes {
  /** le nom du groupe : avec association:'auto', un cube ne rejoint qu'un groupe du même nom (défaut : g0, g1…) */ nom?: string;
  /** plage de numéros [début, fin[, ou plusieurs ; sans elle, la lib numérote à la suite */ cubes?: [number, number] | [number, number][];
  /** combien de cubes, si ni `cubes` ni la matrice ne le disent */ nombre?: number;
  /** texte '#####/#.#.#', tableaux, ou { plan:[largeur, profondeur], couches, remplir } */ matrice?: unknown;
  x?: number;
  y?: number;
  z?: number;
  taille?: number;
  pas?: number;
  /** chaleur : 0 à 1, ou (rang) => 0 à 1 */ chaud?: number | ((rang: number) => number);
  /** couleur propre aux cubes du groupe */ couleur?: ReglageCouleur;
  materiau?: ReglageMateriau;
  force?: number;
  [reglage: string]: unknown;
}

export interface PageMatrice extends Page {
  type: 'matrice';
  groupes: GroupeCubes[];
}
export interface PageColonnes extends Page {
  type: 'colonnes';
  valeurs: number[];
  taille?: number;
  ecart?: number;
  pas?: number;
  x?: number;
  y?: number;
  z?: number;
  desordre?: number;
  chaud?: (colonne: number, rang: number, valeur: number) => number;
}
export interface PageBarres extends Page {
  type: 'barres';
  /** une série de valeurs, ou */ valeurs?: number[];
  /** plusieurs séries { valeurs, y } */ series?: { valeurs: number[]; y?: number | (() => number) }[];
  /** écart entre deux barres (.3) */ ecart?: number;
  /** hauteur d'une unité (.1), ou une fonction (valeur, index, série) => hauteur */ hauteur?:
    number | ((v: number, j: number, g: number) => number);
  x?: number | ((j: number, g: number) => number);
  y?: number;
  z?: number;
  signe?: boolean;
  /** épaisseur des barres (.235) */ largeur?: number;
  profondeur?: number;
  /** au-dessus, la barre chauffe */ seuil?: number;
  forme?: (j: number, g: number, v: number) => { largeur?: number; profondeur?: number; chaud?: number; teinte?: number };
}
export interface PageNuee extends Page {
  type: 'nuee';
  n?: number;
  zone?: [number, number, number];
  centre?: [number, number, number];
  taille?: [number, number];
  chaud?: (i: number) => number;
  tourner?: boolean;
}

export interface PageTas extends Page {
  type: 'tas';
  groupes: {
    nom?: string;
    cubes?: [number, number] | [number, number][];
    nombre?: number;
    colonnes: number;
    profondeur: number;
    taille?: number;
    pas?: number;
    x?: number;
    y?: number;
    z?: number;
    chaud?: number | ((rang: number) => number);
    eclats?: number | ((rang: number) => number);
    restent?: number;
  }[];
}
export interface PagePiles extends Page {
  type: 'piles';
  /** une colonne par catégorie : le nom, le nombre de cubes avant, après. Les cubes en trop flottent au-dessus, cassés et rouges. */ categories?: {
    nom: string;
    avant: number;
    apres: number;
  }[];
  /** même chose en tableaux : [[nom, avant, après]] */ donnees?: [string, number, number][];
  ecart?: number;
  pas?: number;
  taille?: number;
  taillePerdu?: number;
  saut?: number;
  bas?: number;
}
export interface PageCases extends Page {
  type: 'cases';
  /** chaque groupe : combien de jours mesurés et prévus, à quelle hauteur ; au-delà du prévu, les cubes rougissent */ groupes: {
    mesures: number;
    prevus: number;
    y: number;
    chaud?: number;
  }[];
  pas?: number;
  hauteur?: number;
  centre?: number;
  taille?: number;
  tailleExces?: number;
}
export interface PageCarte extends Page {
  type: 'carte';
  /** un point par cube : [colonne, ligne, part restante de 0 à 1] */ points: [number, number, number][];
  taille?: number;
  ecart?: number;
  hauteurs?: [number, number];
  /** décalage vertical de la carte (−.4) */ y?: number;
  /** un flocon qui fond pour n points (3) ; plus n est petit, plus il y a de flocons */ flocons?: number;
  /** force de l'onde de choc (1,9), hauteur de lever (.5), retard entre points (.56) */ choc?: number;
  leve?: number;
  retard?: number;
  survol?: (info: { part: number }) => string;
}
export interface PageLames extends Page {
  type: 'lames';
  /** un caractère par jour (64 niveaux), ou */ jours?: string;
  /** un nombre par jour, de −1 (gel) à 1 (chaleur) ; 0 : rien */ valeurs?: number[];
  /** le premier jour ('1961-01-01') */ debut?: string;
  /** range les jours chauds par année */ tri?: boolean;
  survol?: (info: { jour: number; valeur: number }) => string;
}
export interface PageRelief extends Page {
  type: 'relief';
  /** une seule forme : un polygone [[x, y], …], à n'importe quelle échelle */ contour?: [number, number][] | number[];
  /** et ses quatre valeurs, de la plus haute à la plus basse ; [médiane, basse, haute] pour montrer une fourchette */ niveaux?: (
    number | [number, number, number]
  )[];
  /** plusieurs formes : les contours par nom, de −1000 à 1000 */ contours?: unknown;
  /** leurs noms */ villes?: string[];
  /** la forme affichée */ ville?: () => string;
  /** pour une forme : ses quatre valeurs [médiane, basse, haute] */ jours?: (nom: string) => unknown;
  /** appelé quand l'horizon change */ surHorizon?: (i: number) => void;
  /** secondes par horizon (1,35), ou false pour choisir avec h.horizon(i) */ horizonAuto?: number | false;
}
export interface PageSculptures extends Page {
  type: 'sculptures';
  objets: { forme: 'arbre' | 'ble' | 'cloche' | 'velo' | 'maison' | 'eolienne'; couleur: Couleur; lacet?: number }[];
  places?: unknown;
  taille?: number;
}
export interface PageBanquise extends Page {
  type: 'banquise';
  /** nombre d'éclats */ eclats?: number;
  /** cache les morceaux perdus */ perdus?: boolean;
  /** coupe : vue sous l'eau */ coupe?: boolean;
  /** cubes de chaleur dans l'eau et au-dessus */ chaleur?: { dessous: number; dessus: number };
}

export interface PageSurface extends Page {
  type: 'surface';
  /** une rangée par ligne, de l'arrière vers l'avant */ valeurs: number[][];
  /** hauteur d'une unité (.2) */ hauteur?: number;
  taille?: number;
  ecart?: number;
  /** au-dessus, la case chauffe */ seuil?: number;
}
export interface PageAnneau extends Page {
  type: 'anneau';
  parts: { nom?: string; valeur: number; couleur?: Couleur; materiau?: string }[];
  /** cubes par tour (60) */ n?: number;
  rayon?: number;
  tours?: number;
  taille?: number;
  /** false : anneau debout, face à nous */ couche?: boolean;
}
export interface PageTexte extends Page {
  type: 'texte';
  /** lettres, chiffres, - + % . , ! ? : */ mot: string | number | (() => string);
  taille?: number;
  pas?: number;
}
type Place =
  | [number, number, number]
  | { p: [number, number, number]; taille?: number | [number, number, number]; chaud?: number; tour?: number; groupe?: string };
export interface PageLibre extends Page {
  type: 'libre';
  /** la place de chaque cube, ou */ places?: Place[];
  /** une fonction, avec `n` cubes */ place?: (i: number) => Place | null;
  n?: number;
  taille?: number;
}

/** Une page d'un type connu : ses réglages sont complétés et vérifiés. */
export type PageConnue =
  | PageMatrice
  | PageColonnes
  | PageBarres
  | PageNuee
  | PageTas
  | PagePiles
  | PageCases
  | PageCarte
  | PageLames
  | PageRelief
  | PageSculptures
  | PageBanquise
  | PageSurface
  | PageAnneau
  | PageTexte
  | PageLibre;

/** Les événements envoyés par la lib. */
export interface EvenementsHistoire {
  [nom: string]: unknown;
  /** la page affichée change */ etape: { index: number };
  /** à chaque image */ image: {
    pos: number;
    kn: number;
    dt: number;
    type: string;
    etiquettes: Etiquette[];
    relief: unknown;
    rangeeY: unknown;
    lieu: unknown;
    projeter: (x: number, y: number, z: number) => { x: number; y: number };
  };
  /** la couleur du texte suit la scène */ couleurs: { ink: string; nuit: boolean; fond: unknown };
  /** (son) à chaque image, si le site écoute : */ ambiance: { dt: number; vitesse: number; chaud: number };
  'cube:ouvre': { i: number; n: number; pan: number };
  'cube:ferme': { i: number; n: number; pan: number };
  'cube:note': { i: number; pan: number };
  /** le cube sous la souris (−1 : aucun) */ 'cube:survol': { i: number };
  'banquise:fissure': { pan: number };
  'lames:grain': Record<string, never>;
  cran: { k: number; monte: boolean };
  courbe: { valeur: number };
  craque: { v: number; pan: number };
  /** un passage est préparé (voir precharger) */ pret: { index: number };
  /** (avec infobulle:false) le texte de survol, et où l'afficher en pixels ; envoyé à chaque image tant qu'il est visible */ bulle: {
    texte: string;
    x: number;
    y: number;
    cube: number;
  };
  /** (avec infobulle:false) plus rien à survoler : cache ta bulle */ 'bulle:fin': Record<string, never>;
}

export interface Statistiques {
  ms: number;
  fps: number;
  echelle: number;
  pixels: number;
  appels: number;
  triangles: number;
  /** cubes visibles, cubes réservés */ cubes: number;
  reserve: number;
  /** images dessinées depuis le départ */ images: number;
  prets: number[];
  /** temps passé à associer les cubes, en ms, depuis le départ */ association: number;
}

/** Ce qu'on peut demander à une histoire comme à une scène. */
export interface Commandes {
  /** largeur, hauteur ; m : 1 sur téléphone */ readonly ecran: { w: number; h: number; fit: number; m: number };
  readonly pointeur: Pointeur;
  aller(page: string | number): void;
  recommencer(): void;
  camera(nom: string, reglages: CameraReglages): this;
  type(nom: string, fabrique: (page: any, n: number, ctx: any) => { place(i: number, s: any): void; [k: string]: unknown }): this;
  effet(nom: string, fabrique: Fabrique): this;
  effets(): string[];
  /** ajoute un matériau : { glsl, couleur, relief, arrondi, transparent } */
  materiau(nom: string, m: Materiau): this;
  materiaux(): string[];
  on<K extends keyof EvenementsHistoire & string>(nom: K, f: (e: EvenementsHistoire[K]) => void): () => void;
  /** change les données d'une page : ses cubes glissent. Refusées, elles ne changent rien */
  donnees(page: string | number, nouvelles: Record<string, unknown>, comment?: ReglagesRecomposition): void;
  /** des valeurs qui arrivent en continu : `serie.ajouter(v)` ajoute la dernière et retire la plus ancienne */
  serie(page: string | number, reglages?: OptionsSerie): Serie;
  recomposer(page: string | number): void;
  chiffre(page: string | number, depuis?: number): void;
  horizon(i: number): void;
  audio(ecoute: boolean): void;
  craque(v?: number): void;
  /** déplace tout de suite la caméra de la page affichée ; rend le cadrage complet, en nombres (sans argument : le lit seulement) */
  regarder(camera?: CameraReglages): { tour: number; hauteur: number; distance: number; decalage: number; dy: number };
  /** lance l'onde de choc au point (x, y), de -1 à 1 (utile avec choc:false) */
  choc(x: number, y: number): void;
  /** le cube sous un point (de -1 à 1) et le texte de survol de la page ; i vaut -1 s'il n'y en a pas */
  toucher(x: number, y: number): { i: number; info: string | undefined };
  /** un point de la scène, en pixels dans la toile */
  projeter(x: number, y: number, z: number): { x: number; y: number };
  preparer(page: string | number): void;
  stats(): Statistiques;
  /** l'image affichée ('image/png', 'image/jpeg', 'image/webp') */
  image(type?: string): Promise<Blob>;
  /** une vidéo de la scène, telle qu'elle bouge pendant ce temps */
  film(secondes: number, options?: OptionsFilm): Promise<Blob>;
  /** arrête tout et libère la carte graphique */
  detruire(): void;
}

/** Ce que rend `histoire()`. */
export interface Histoire extends Commandes {
  /** ajoute une page. Pour un type connu, les réglages sont complétés et vérifiés. */
  page(p: PageConnue): Histoire;
  /** une page d'un type que tu as ajouté avec h.type() : réglages libres */
  page<T extends string>(p: Page & { type: T } & (T extends PageConnue['type'] ? never : unknown)): Histoire;
  pages(): { nom?: string; chapitre: string }[];
  readonly defilement: Defilement;
  demarrer(): Histoire;
}

/** Ce que rend `scene()`. */
export interface Scene extends Commandes {
  readonly toile: HTMLCanvasElement;
  /** le numéro de la page affichée */ readonly page: number;
  /** remplace la page affichée : les cubes vont de l'une à l'autre */
  montrer(page: Page): void;
}
