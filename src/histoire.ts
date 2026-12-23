/**
 * Les deux portes d'entrée de la lib.
 *
 *   histoire({ toile:'#stage' }).page({ … }).page({ … }).demarrer()   une histoire en plein écran, qui défile page par page
 *   scene('#bloc', { type:'colonnes', valeurs:[3, 5, 2] })             une scène dans n'importe quel bloc, autant qu'on veut
 */
import { CatalogueEffets } from './animation/Effets';
import { CatalogueMateriaux } from './materiaux/Materiaux';
import type { CameraReglages, EvenementsHistoire, Histoire, OptionsHistoire, OptionsScene, Page, Scene } from './api';
import { Commande } from './connecteurs/Commande';
import { Defilement } from './connecteurs/Defilement';
import { Pointeur } from './connecteurs/Pointeur';
import { hoteBloc } from './hotes/bloc';
import { hoteFenetre } from './hotes/fenetre';
import { decrire } from './interface/accessibilite';
import { filmer } from './interface/film';
import { creerSerie, type OptionsSerie } from './donnees/serie';
import type { ReglagesRecomposition } from './moteur/Poses';
import { demarrer, type Moteur } from './moteur/moteur';
import type { Registre } from './moteur/Monde';
import { Emetteur } from './outils/Emetteur';
import { MER } from './scene/etat';

export { MER };
declare global {
  interface Window {
    /** les crochets de test de l'histoire en cours */ Glace: any;
    /** ceux des scènes, seulement avec ?fige */ GlaceScenes?: any[];
  }
}
const fige = () => /[?&]fige/.test(location.search);

/** Ce que les histoires et les scènes ont en commun. */
function commandes(actif: () => Moteur | null, registre: Registre, ev: Emetteur<EvenementsHistoire>) {
  const moteur = () => {
    const m = actif();
    if (!m) throw new Error("histoire : appelle d'abord demarrer()");
    return m;
  };
  const api = {
    get pointeur() {
      return moteur().M.pointeur;
    },
    camera(nom: string, reglages: any) {
      registre.cameras[nom] = reglages;
      return this;
    },
    effet(nom: string, fabrique: any) {
      registre.effets.ajouter(nom, fabrique);
      return this;
    },
    type(nom: string, fabrique: any) {
      registre.types[nom] = fabrique;
      return this;
    },
    effets: () => registre.effets.noms(),
    materiau(nom: string, m: any) {
      registre.materiaux.ajouter(nom, m);
      return this;
    },
    materiaux: () => registre.materiaux.noms(),
    on: (nom: any, f: any) => ev.on(nom, f),
    aller: (x: string | number) => moteur().aller(x),
    recommencer: () => moteur().recommencer(),
    donnees: (x: string | number, nouvelles: Record<string, unknown>, comment?: ReglagesRecomposition) =>
      moteur().donnees(x, nouvelles, comment),
    serie: (x: string | number, reglages?: OptionsSerie) => creerSerie(moteur(), x, reglages),
    recomposer: (x: string | number) => moteur().recomposer(x),
    chiffre: (x: string | number, de?: number) => moteur().chiffre(x, de),
    horizon: (i: number) => moteur().horizon(i),
    regarder: (c?: CameraReglages) => moteur().regarder(c),
    choc: (x: number, y: number) => moteur().choc(x, y),
    toucher: (x: number, y: number) => moteur().toucher(x, y),
    projeter: (x: number, y: number, z: number) => moteur().projeter(x, y, z),
    audio: (on: boolean) => actif()?.audio(on), // avant demarrer(), il n'y a encore rien à entendre
    craque: (v?: number) => moteur().craque(v),
    preparer: (x: string | number) => moteur().preparer(x),
    stats: () => moteur().stats(),
    image: (type?: string) => moteur().image(type),
    film: (secondes: number, options?: any) => filmer(moteur().M.hote.toile, secondes, options),
    detruire: () => moteur().detruire(),
  };
  return api;
}
const registreNeuf = (): Registre => ({ cameras: {}, types: {}, effets: new CatalogueEffets(), materiaux: new CatalogueMateriaux() });

/** Une histoire en plein écran : des pages que l'on fait défiler. */
export function histoire(opts: OptionsHistoire = {}): Histoire {
  const pages: Page[] = [],
    ecran = { w: 1, h: 1, fit: 1, m: 0 },
    ev = new Emetteur<EvenementsHistoire>(),
    registre = registreNeuf();
  let m: Moteur | null = null;
  const commun = commandes(() => m, registre, ev);
  const h = Object.defineProperties(
    {
      ecran,
      page(p: Page) {
        if (m) throw new Error('histoire : toutes les pages se déclarent avant demarrer()');
        pages.push(p);
        return h;
      },
      pages: () => pages.map(p => ({ nom: p.nom, chapitre: p.chapitre || '' })),
      get defilement() {
        return m?.M.conducteur;
      },
      demarrer() {
        if (m) throw new Error('histoire : demarrer() est déjà passé');
        m = demarrer({
          opts,
          pages,
          registre,
          ev,
          ecran,
          hote: hoteFenetre(opts),
          creerConducteur: etapes => new Defilement({ etapes }),
          fige: fige(),
        });
        window.Glace = m.crochets;
        decrire(m.M, ev);
        return h;
      },
    },
    Object.getOwnPropertyDescriptors(commun),
  ) as unknown as Histoire;
  return h;
}

/** Une scène dans un bloc de la page. `pages` : une page, ou plusieurs entre lesquelles `aller` passe sans défilement. */
export function scene(bloc: string | HTMLElement, pages: Page | Page[], opts: OptionsScene = {}): Scene {
  const liste = Array.isArray(pages) ? [...pages] : [pages],
    ecran = { w: 1, h: 1, fit: 1, m: 0 },
    ev = new Emetteur<EvenementsHistoire>(),
    registre = registreNeuf();
  Object.assign(registre.cameras, opts.cameras);
  Object.assign(registre.types, opts.types);
  for (const [nom, f] of Object.entries(opts.effets || {})) registre.effets.ajouter(nom, f);
  for (const [nom, x] of Object.entries(opts.materiaux || {})) registre.materiaux.ajouter(nom, x);
  const hote = hoteBloc(bloc, opts);
  let m: Moteur;
  try {
    m = demarrer({
      opts: { precharger: 'voisines', ...opts, pointeur: opts.pointeur ?? new Pointeur({ zone: hote.toile }) },
      pages: liste,
      registre,
      ev,
      ecran,
      hote,
      creerConducteur: etapes => new Commande(etapes),
      fige: fige(),
    });
  } catch (e) {
    hote.detruire(); // une page refusée ne laisse pas de toile vide
    throw e;
  }
  if (fige()) (window.GlaceScenes ??= []).push(m.crochets);
  decrire(m.M, ev);
  return Object.defineProperties(
    {
      ecran,
      toile: hote.toile,
      montrer: (p: Page) => m.montrer(p),
      get page() {
        return Math.min(liste.length - 1, Math.round(m.M.position));
      },
    },
    Object.getOwnPropertyDescriptors(commandes(() => m, registre, ev)),
  ) as unknown as Scene;
}
