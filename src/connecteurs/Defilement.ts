/**
 * Connecteur de défilement : transforme le défilement de la page en une position d'étape (0 à `etapes`), avec l'aimant qui ramène toujours la page sur une étape.
 * Il ne sait rien des pages ni de la 3D : il n'envoie que des nombres. C'est le site qui décide de ce qu'ils veulent dire.
 *
 *   const d = new Defilement({ etapes: 15 });
 *   d.on('position', ({ total, sens }) => …);   // pendant que la personne défile : total = 3.38 veut dire entre l'étape 3 et l'étape 4
 *   d.on('arret', ({ index }) => …);            // l'aimant a posé la page sur l'étape `index`
 *   d.aller(5);                                  // un bouton « suivant », un clic dans la barre…
 */
import { Emetteur } from '../outils/Emetteur';

export interface EvenementsDefilement {
  [k: string]: unknown;
  /** la personne fait défiler : position fractionnaire et sens (+1 vers le bas) */
  position: { total: number; sens: number };
  /** la page vient d'être posée sur une étape (aimant, clavier, bouton) */
  arret: { index: number };
}

export interface OptionsDefilement {
  /** numéro de la dernière étape (15 pour 16 pages) */
  etapes: number;
  /** délai, en ms, après le dernier geste avant que l'aimant agisse (110) */
  delai?: number;
}

const borne = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));

export class Defilement extends Emetteur<EvenementsDefilement> {
  /** étape demandée (fractionnaire pendant un geste) */
  cible = 0;
  /** dernière étape sur laquelle la page s'est posée */
  depart = 0;
  /** défilement lancé par le code (aller) : on ignore ses propres événements */
  auto = -1;
  private touche = false;
  private readonly fin = new AbortController();
  private dernier = 0;
  private readonly delai: number;
  private readonly etapes: number;

  constructor(o: OptionsDefilement) {
    super();
    this.etapes = o.etapes;
    this.delai = o.delai ?? 110;
    const signal = this.fin.signal;
    addEventListener(
      'scroll',
      () => {
        if (this.auto >= 0 && Math.abs(scrollY - this.auto) < 2) return;
        this.auto = -1;
        const avant = this.cible;
        this.cible = borne(scrollY / this.maxS()) * this.etapes;
        this.dernier = performance.now();
        this.emettre('position', { total: this.cible, sens: Math.sign(this.cible - avant) || 1 });
      },
      { passive: true, signal },
    );
    addEventListener(
      'touchstart',
      () => {
        this.touche = true;
      },
      { passive: true, signal },
    );
    for (const e of ['touchend', 'touchcancel'])
      addEventListener(
        e,
        () => {
          this.touche = false;
          this.dernier = performance.now();
        },
        { passive: true, signal },
      );
  }

  private maxS(): number {
    return Math.max(1, document.documentElement.scrollHeight - innerHeight);
  }

  /** Va à l'étape x (arrondie) : fait défiler la page jusque-là. */
  aller(x: number): void {
    this.cible = this.depart = borne(Math.round(x), 0, this.etapes);
    scrollTo(0, this.etapes ? (this.cible / this.etapes) * this.maxS() : 0);
    this.auto = scrollY;
    this.emettre('arret', { index: this.cible });
  }

  /** Pose la position sans faire défiler (tests, reprise). */
  poser(x: number): void {
    this.cible = x;
    this.auto = scrollY;
    this.depart = Math.round(x);
  }

  /** Arrête d'écouter la page. */
  detruire(): void {
    this.fin.abort();
  }

  /** L'aimant : à appeler à chaque image avec le temps et la position affichée. Une fois le geste fini, ramène la page sur l'étape la plus proche dans le sens du geste. */
  aimant(ms: number, affichee: number): void {
    if (this.auto >= 0 || this.touche || ms - this.dernier < this.delai) return;
    const d = this.cible - this.depart;
    this.aller(
      Math.abs(d) < 0.07
        ? this.depart
        : d > 0
          ? Math.max(this.depart + 1, Math.ceil(Math.max(this.cible - 0.15, affichee - 0.02)))
          : Math.min(this.depart - 1, Math.floor(Math.min(this.cible + 0.15, affichee + 0.02))),
    );
  }
}
