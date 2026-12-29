/**
 * Affiche les étiquettes des pages : un texte accroché à un point de la scène 3D, relié par un trait s'il en est écarté.
 * Facultatif : sans lui, l'événement « image » donne la même liste, et ton code l'affiche comme il veut.
 *
 *   const s = scene('#bloc', { type: 'colonnes', valeurs: [3, 5, 2],
 *     etiquettes: () => [{ texte: 'record', point: [0, 2, 0], style: 'grand', decalage: [60, -40] }] });
 *   new Etiquettes(s);
 *
 * L'apparence est à toi : chaque étiquette porte la classe « lab », plus son `style`, plus « reliee » si elle a un trait.
 */
import type { Commandes, Etiquette, EvenementsHistoire } from '../api';
import { clamp, sseg } from '../outils/maths';

/** Ce que reçoit `placer` : le point montré et la taille de l'étiquette, en pixels. */
export interface ContexteEtiquette {
  point: { x: number; y: number };
  largeur: number;
  hauteur: number;
  /** ce que contient l'événement « image » */ image: EvenementsHistoire['image'];
}

/** Où mettre une étiquette, en pixels. */
export interface PlaceEtiquette {
  /** son milieu */ x: number;
  y: number;
  /** de 0 à 1 ; elle s'ajoute à l'effacement entre deux pages */ opacite?: number;
  /** d'où part le trait vers le point, et le rayon du rond au bout (3) ; sans lui, pas de trait */
  trait?: { x: number; y: number; rayon?: number };
}

export interface OptionsEtiquettes {
  /** l'élément qui reçoit les étiquettes. Il doit couvrir la scène, et c'est alors ton CSS qui les met en `position: absolute` ou `fixed`, en haut à gauche. Sans lui, la lib crée tout. */
  dans?: string | HTMLElement;
  /** le <svg> qui reçoit les traits, de la taille de la scène (créé par la lib) */ traits?: string | SVGSVGElement;
  /** en pixels. cotes : du bord de l'étiquette au bord de la scène (10) ; haut et bas : de son milieu au bord de la scène (24) */
  marges?: { haut?: number; bas?: number; cotes?: number };
  /** part du décalage gardée sur téléphone (0.45) */ decalageMobile?: number;
  /** ta façon de placer une étiquette : rends une place, `false` pour la cacher, ou rien pour laisser faire la lib */
  placer?: (etiquette: Etiquette, contexte: ContexteEtiquette) => PlaceEtiquette | false | void;
}

/** Une étiquette à l'écran : ses éléments sont réutilisés d'une page à l'autre. */
interface Emplacement {
  element: HTMLElement;
  ligne: SVGPathElement;
  contenu: string;
  largeur: number;
  hauteur: number;
}

const SVG = 'http://www.w3.org/2000/svg';
const COUVRE = 'inset:0;width:100%;height:100%;pointer-events:none;';

/** Un trait de (x1, y1) à (x2, y2), fini par un rond de rayon r. */
const dessinerTrait = (x1: number, y1: number, x2: number, y2: number, r: number) =>
  `M${x1} ${y1}L${x2} ${y2}m${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

function trouver<T extends Element>(cible: string | T): T {
  const element = typeof cible === 'string' ? document.querySelector<T>(cible) : cible;
  if (!element) throw new Error(`Etiquettes : l'élément « ${cible} » n'existe pas dans la page`);
  return element;
}

export class Etiquettes {
  private readonly emplacements: Emplacement[] = [];
  private readonly boite: HTMLElement;
  private readonly traits: SVGSVGElement;
  /** les nouvelles étiquettes se rangent avant ce repère, donc sous la bulle de survol */
  private readonly fin = document.createComment('étiquettes');
  private readonly crees: ChildNode[] = [this.fin];
  private readonly ecoutes = new AbortController();
  private readonly arreter: () => void;

  constructor(
    private readonly scene: Pick<Commandes, 'on' | 'ecran'> & { readonly toile?: HTMLCanvasElement },
    private readonly options: OptionsEtiquettes = {},
  ) {
    this.boite = options.dans ? trouver(options.dans) : this.creerBoite();
    this.traits = options.traits ? trouver(options.traits) : this.creerTraits();
    this.boite.append(this.fin);

    // Mesurer un texte est lent : on ne recommence que si son contenu, la fenêtre ou les polices changent.
    const oublier = () => this.emplacements.forEach(e => (e.contenu = ''));
    const { signal } = this.ecoutes;
    addEventListener('resize', oublier, { signal });
    document.fonts.addEventListener('loadingdone', oublier, { signal });
    this.arreter = scene.on('image', image => this.afficher(image));
  }

  /** Retire les étiquettes de la page et arrête de suivre la scène. */
  detruire(): void {
    this.arreter();
    this.ecoutes.abort();
    for (const { element, ligne } of this.emplacements) {
      element.remove();
      ligne.remove();
    }
    this.emplacements.length = 0;
    for (const element of this.crees) element.remove();
  }

  /** Une couche posée sur la scène : juste après la toile d'un bloc, ou par-dessus la fenêtre pour une histoire. */
  private creerBoite(): HTMLElement {
    const { toile } = this.scene,
      boite = document.createElement('div');
    boite.className = 'cubolith-etiquettes';
    boite.style.cssText = `${COUVRE}overflow:hidden;position:${toile ? 'absolute' : 'fixed'}`;
    boite.setAttribute('aria-hidden', 'true'); // la scène a déjà sa description
    if (toile) toile.after(boite);
    else document.body.append(boite);
    this.crees.push(boite);
    return boite;
  }

  private creerTraits(): SVGSVGElement {
    const traits = document.createElementNS(SVG, 'svg');
    traits.style.cssText = `${COUVRE}position:absolute`;
    // des attributs plutôt qu'un style : ton CSS passe devant
    for (const [nom, valeur] of Object.entries({ fill: 'currentColor', stroke: 'currentColor', 'stroke-width': '1.2' }))
      traits.setAttribute(nom, valeur);
    this.boite.append(traits);
    this.crees.push(traits);
    return traits;
  }

  private ajouterEmplacement(): Emplacement {
    const element = document.createElement('span'),
      ligne = document.createElementNS(SVG, 'path');
    if (!this.options.dans) element.style.cssText = 'position:absolute;left:0;top:0;white-space:pre';
    this.fin.before(element);
    this.traits.append(ligne);
    const neuf = { element, ligne, contenu: '', largeur: 0, hauteur: 0 };
    this.emplacements.push(neuf);
    return neuf;
  }

  private afficher(image: EvenementsHistoire['image']): void {
    // elles s'effacent dès qu'on quitte la page
    const opacite = 1 - sseg(Math.abs(image.pos - image.kn), 0.02, 0.09),
      liste = opacite > 0 ? image.etiquettes : [];
    liste.forEach((etiquette, i) => {
      const emplacement = this.emplacements[i] ?? this.ajouterEmplacement(),
        point = image.projeter(...etiquette.point);
      this.remplir(emplacement, etiquette);
      const { largeur, hauteur } = emplacement,
        place = this.options.placer?.(etiquette, { point, largeur, hauteur, image });
      if (place === false) this.cacher(emplacement);
      else this.montrer(emplacement, point, place ?? this.placer(etiquette, emplacement, point), opacite);
    });
    for (let i = liste.length; i < this.emplacements.length; i++) this.cacher(this.emplacements[i]);
  }

  private remplir(emplacement: Emplacement, { texte, style = '', decalage }: Etiquette): void {
    const classe = ['lab', style, decalage?.[1] ? 'reliee' : ''].filter(Boolean).join(' '),
      contenu = `${classe}|${texte}`;
    if (emplacement.contenu === contenu) return;
    const { element } = emplacement;
    element.className = classe;
    element.textContent = texte;
    emplacement.contenu = contenu;
    emplacement.largeur = element.offsetWidth;
    emplacement.hauteur = element.offsetHeight;
  }

  /** La place ordinaire : à côté du point, sans sortir de la scène. */
  private placer(
    { decalage: [dx, dy] = [0, 0] }: Etiquette,
    { largeur, hauteur }: Emplacement,
    point: { x: number; y: number },
  ): PlaceEtiquette {
    const { ecran } = this.scene,
      { haut = 24, bas = 24, cotes = 10 } = this.options.marges ?? {},
      part = ecran.m ? (this.options.decalageMobile ?? 0.45) : 1,
      bord = largeur / 2 + cotes,
      x = clamp(point.x + dx * part, bord, ecran.w - bord),
      y = clamp(point.y + dy * part, haut, ecran.h - bas);
    if (!dy) return { x, y };
    // le trait part du bord de l'étiquette le plus proche du point
    const coin = largeur / 2 - 4,
      sortie = hauteur / 2 + 3;
    return { x, y, trait: { x: clamp(point.x, x - coin, x + coin), y: y + (point.y > y ? sortie : -sortie) } };
  }

  private montrer(
    { element, ligne }: Emplacement,
    point: { x: number; y: number },
    { x, y, opacite = 1, trait }: PlaceEtiquette,
    fondu: number,
  ): void {
    const visible = String(opacite * fondu);
    element.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`;
    element.style.opacity = visible;
    if (trait) ligne.setAttribute('d', dessinerTrait(trait.x, trait.y, point.x, point.y, trait.rayon ?? 3));
    ligne.style.opacity = trait ? visible : '0';
  }

  private cacher({ element, ligne }: Emplacement): void {
    element.style.opacity = '0';
    ligne.style.opacity = '0';
  }
}
