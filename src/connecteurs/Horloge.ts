/**
 * Connecteur d'horloge : des étapes jouées à intervalle régulier, sans défilement ni clic.
 * Il envoie `tic` à chaque étape ; c'est le site qui décide ce que ça veut dire (changer l'horizon, avancer une animation, allumer un bouton).
 *
 *   const h = new Horloge({ nombre: 4, intervalle: 1350 });
 *   h.on('tic', ({ index }) => lib.horizon(index));
 *   h.demarrer();               // joue les étapes 0, 1, 2, 3 puis s'arrête (boucle:true pour recommencer)
 *   h.aller(2);                 // saute à une étape, comme un clic sur un bouton : l'horloge repart de là
 *   h.arreter();                // pause ; demarrer() reprend où elle en était
 *
 * Le temps vient de `requestAnimationFrame` (l'horloge s'arrête quand l'onglet est caché). Pour un test ou une animation
 * pilotée à la main, `new Horloge({ manuel: true })` ne compte que ce qu'on lui donne avec `avancer(ms)`.
 */
import { Emetteur } from '../outils/Emetteur';

export interface EvenementsHorloge {
  [k: string]: unknown;
  /** une étape commence (la première, 0, à `demarrer()`) */
  tic: { index: number; nombre: number; temps: number };
  /** la dernière étape est passée et l'horloge ne boucle pas */
  fin: { nombre: number };
}

export interface OptionsHorloge {
  /** nombre d'étapes */
  nombre: number;
  /** durée d'une étape, en millisecondes (1000) */
  intervalle?: number;
  /** recommencer après la dernière étape (false) */
  boucle?: boolean;
  /** ne compter que le temps donné à `avancer()` (false) */
  manuel?: boolean;
}

export class Horloge extends Emetteur<EvenementsHorloge> {
  readonly nombre: number;
  readonly intervalle: number;
  readonly boucle: boolean;
  readonly manuel: boolean;
  /** étape en cours (−1 avant le premier `demarrer()`) */
  index = -1;
  /** temps écoulé dans l'étape en cours, en millisecondes */
  temps = 0;
  /** vrai tant que l'horloge tourne */
  actif = false;
  private derniere = 0;
  private trame = 0;

  constructor(o: OptionsHorloge) {
    super();
    if (!(o.nombre >= 1)) throw new Error('Horloge : `nombre` doit valoir au moins 1');
    this.nombre = Math.floor(o.nombre);
    this.intervalle = o.intervalle ?? 1000;
    this.boucle = !!o.boucle;
    this.manuel = !!o.manuel;
    if (!(this.intervalle > 0)) throw new Error('Horloge : `intervalle` doit être positif');
  }

  /** Lance (ou reprend) l'horloge. La première fois, l'étape 0 commence tout de suite. */
  demarrer(): this {
    if (this.actif) return this;
    this.actif = true;
    if (this.index < 0) this.aEtape(0);
    if (!this.manuel) {
      this.derniere = performance.now();
      this.trame = requestAnimationFrame(this.boucleTemps);
    }
    return this;
  }

  /** Met l'horloge en pause. */
  arreter(): this {
    this.actif = false;
    if (this.trame) cancelAnimationFrame(this.trame);
    this.trame = 0;
    return this;
  }

  /** Saute à une étape : elle commence tout de suite, et l'horloge repart de là (si elle tournait). */
  aller(index: number): this {
    this.aEtape(Math.max(0, Math.min(this.nombre - 1, Math.floor(index))));
    return this;
  }

  /** Donne du temps à l'horloge (en millisecondes). Seul moyen de la faire avancer en mode `manuel`. */
  avancer(ms: number): this {
    if (!this.actif) return this;
    this.temps += ms;
    while (this.actif && this.temps >= this.intervalle) {
      this.temps -= this.intervalle;
      if (this.index + 1 < this.nombre) this.aEtape(this.index + 1, this.temps);
      else if (this.boucle) this.aEtape(0, this.temps);
      else {
        this.actif = false;
        this.temps = 0;
        this.emettre('fin', { nombre: this.nombre });
      }
    }
    return this;
  }

  private aEtape(i: number, reste = 0): void {
    this.index = i;
    this.temps = reste;
    this.emettre('tic', { index: i, nombre: this.nombre, temps: reste });
  }

  private boucleTemps = (t: number): void => {
    if (!this.actif) return;
    // un onglet caché envoie de très longs intervalles : on ne rattrape pas plus d'une étape
    const dt = Math.min(t - this.derniere, this.intervalle);
    this.derniere = t;
    this.avancer(dt);
    if (this.actif) this.trame = requestAnimationFrame(this.boucleTemps);
  };
}
