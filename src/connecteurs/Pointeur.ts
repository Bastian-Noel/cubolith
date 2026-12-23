/**
 * Connecteur de pointeur : suit la souris et les clics, et dit où ils tombent dans la scène.
 * Il ne sait pas ce qu'il y a sous le pointeur (cube, jour, rien) : la lib le calcule, le site décide quoi en faire.
 * Un pointeur au-dessus d'un élément à ignorer (ton texte, ta barre) ne touche pas la scène.
 *
 *   const p = new Pointeur({ ignorerDeplacement: '.carte, nav', ignorerClic: 'button, a' });
 *   histoire({ pointeur: p, … });            // sinon la lib en crée un avec les réglages par défaut
 *   p.on('clic', ({ ndc }) => …);
 */
import { Emetteur } from '../outils/Emetteur';

/** Un point en coordonnées de scène : x et y de −1 à 1, y vers le haut. */
export interface Point {
  x: number;
  y: number;
}

export interface EvenementsPointeur {
  [k: string]: unknown;
  /** la souris bouge. nx, ny : −1 à 1 sur l'écran, y vers le bas (pour une légère inclinaison de la caméra). ndc : le même point en coordonnées de scène, ou null s'il est sur un élément à ignorer. */
  deplace: { nx: number; ny: number; ndc: Point | null };
  /** un clic ailleurs que sur un élément à ignorer. x, y : en pixels. */
  clic: { x: number; y: number; ndc: Point };
}

export interface OptionsPointeur {
  /** n'écoute que cet élément, et compte les points dans son rectangle (sinon : toute la fenêtre) */ zone?: Element;
  /** sélecteur des éléments au-dessus desquels la souris ne touche pas la scène ('section,nav,header') */
  ignorerDeplacement?: string;
  /** sélecteur des éléments dont le clic ne touche pas la scène ('button,a,nav,header') */
  ignorerClic?: string;
}

export class Pointeur extends Emetteur<EvenementsPointeur> {
  /** dernière position, de −1 à 1 sur l'écran */
  nx = 0;
  ny = 0;
  /** dernière position en coordonnées de scène, ou null */
  ndc: Point | null = null;

  private readonly fin = new AbortController();

  constructor(o: OptionsPointeur = {}) {
    super();
    const { zone } = o,
      deplacement = o.ignorerDeplacement ?? (zone ? '' : 'section,nav,header'),
      clic = o.ignorerClic ?? (zone ? '' : 'button,a,nav,header'),
      { signal } = this.fin;
    const dessus = (e: Event, selecteur: string) => !!selecteur && !!(e.target as Element | null)?.closest?.(selecteur);
    /** le point, de −1 à 1, dans la fenêtre ou dans la zone */
    const lire = (e: MouseEvent): Point => {
      if (!zone) return { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
      const r = zone.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
    };
    const cible: EventTarget = zone ?? window;
    cible.addEventListener(
      'pointermove',
      ev => {
        const e = ev as PointerEvent;
        if (e.pointerType !== 'mouse') return;
        const { x, y } = lire(e);
        this.nx = x;
        this.ny = y;
        this.ndc = dessus(e, deplacement) ? null : { x, y: -y };
        this.emettre('deplace', { nx: x, ny: y, ndc: this.ndc });
      },
      { signal },
    );
    // la souris quitte la zone : plus rien n'est survolé
    zone?.addEventListener(
      'pointerleave',
      () => {
        this.ndc = null;
        this.emettre('deplace', { nx: 0, ny: 0, ndc: null });
      },
      { signal },
    );
    cible.addEventListener(
      'click',
      ev => {
        const e = ev as MouseEvent;
        if (dessus(e, clic)) return;
        const { x, y } = lire(e);
        this.emettre('clic', { x: e.clientX, y: e.clientY, ndc: { x, y: -y } });
      },
      { signal },
    );
  }

  /** Arrête d'écouter la souris. */
  detruire(): void {
    this.fin.abort();
  }
}
