/**
 * Assemble une scène : l'état partagé (Monde), les objets 3D, les passages, puis la boucle d'images.
 * `histoire()` et `scene()` ne diffèrent que par leur hôte (où dessiner) et leur conducteur (qui choisit la page).
 */
import * as THREE from 'three';
import type { CameraReglages, EvenementsHistoire, OptionsMoteur, Page, Statistiques } from '../api';
import { creerPassage } from '../animation/Passage';
import { cadrer } from '../camera/Camera';
import { lireCamera } from '../camera/lireCamera';
import { Pointeur } from '../connecteurs/Pointeur';
import { lireFond, type ReglagesFond } from '../fond/reglages';
import { creerLames } from '../objets/Lames';
import { creerObjets } from '../objets/Objets3D';
import { creerRelief, lirePageRelief, type Relief } from '../objets/Relief';
import type { Emetteur } from '../outils/Emetteur';
import { clamp } from '../outils/maths';
import { cuireBanquise } from '../rendu/cuireBanquise';
import { Glacons } from '../rendu/Glacons';
import { creerUniformes } from '../rendu/uniformes';
import { CANAUX_BASE, MER, cassures, hasards, neuf } from '../scene/etat';
import { creerEchos } from './Echos';
import { creerEtapes } from './Etapes';
import { creerGrandChiffre } from './GrandChiffre';
import { creerImage } from './Image';
import { CUBES_MIN, PERDU, type Conducteur, type Etape, type Hote, type Monde, type Registre } from './Monde';
import { creerPoses, type ReglagesRecomposition } from './Poses';
import { creerPrechargement } from './Prechargement';
import { creerQualite } from './Qualite';
import { creerSurvol } from './Survol';
import { avertir } from '../outils/messages';

/** Au-delà, la glace devient trop lourde à calculer : la lib refuse et propose une autre voie. */
const CUBES_MAX = 600;
/** Les types qui ont leur propre objet 3D, construit au départ. */
const A_PART = new Set(['banquise', 'lames', 'relief', 'sculptures', 'cases']);
/** En mouvement réduit, durée pendant laquelle on redessine après un changement (ms). */
const EVEIL = 1600;

export interface Depart {
  opts: OptionsMoteur;
  pages: Page[];
  registre: Registre;
  ev: Emetteur<EvenementsHistoire>;
  ecran: Monde['ecran'];
  hote: Hote;
  creerConducteur(etapes: number): Conducteur;
  /** le temps n'avance qu'à la demande, image par image (tests) */ fige: boolean;
}

export function demarrer({ opts, pages, registre, ev, ecran, hote, creerConducteur, fige }: Depart) {
  if (!pages.length) throw new Error('cubolith.js : il faut au moins une page');
  THREE.ColorManagement.enabled = false;
  const preference = matchMedia('(prefers-reduced-motion: reduce)'),
    estReduit = () => (opts.mouvement === 'reduit' ? true : opts.mouvement === 'plein' ? false : preference.matches);
  let eveil = 0,
    detruit = false;
  const reveiller = () => {
    eveil = performance.now() + EVEIL;
  };

  // ── l'état partagé ──
  const M = {
    opts,
    pages,
    registre,
    ev,
    ecran,
    hote,
    fond: lireFond(opts.fond),
    reveiller,
    reduit: estReduit(),
    etapes: [] as Etape[],
    dernier: 0,
    index: { relief: -1, sculptures: -1, cases: -1, survolLames: -1 },
    poses: [],
    cubes: Array.from({ length: CUBES_MIN }, neuf),
    hasards: hasards(CUBES_MIN),
    foyers: [],
    position: 0,
    vitesse: 0,
    souris: null,
    inclinaison: { sx: 0, sy: 0, x: 0, y: 0 },
    ondes: [],
    soin: 0,
  } as unknown as Monde;

  /** Les six sculptures : trois posées sur l'eau, trois dessous. Rend x, y, sens, échelle, largeur visible. */
  function lieu(i: number): [number, number, boolean, number, number] {
    const E = M.etapes[M.index.sculptures],
      H = E.cam[2] * ecran.fit,
      W = (H * ecran.w) / ecran.h,
      c = i % 3,
      bas = i > 2,
      places = E.page.places || {},
      f = ecran.m ? (places.mobile || [0.18, 0.5, 0.82])[c] : (places.ordi || [0.44, 0.655, 0.87])[c],
      e = (E.page.taille ?? 1) * (ecran.m ? Math.min(0.15 * W, 0.1 * H) : Math.min(0.093 * W, 0.142 * H));
    return [(f - 0.5) * W, bas ? MER - e - (ecran.m ? 0.07 : 0.035) * H : MER + e + 0.08, bas, e, W];
  }
  let relief: Relief | null = null;
  const lecteur = creerEtapes(M, () => relief, lieu);
  const lirePage = (p: any, n: number) => lecteur.etape(p?.type === 'relief' ? lirePageRelief(p) : p, n);

  /** Le nombre de cubes suit les pages ; il ne diminue jamais. Rend vrai s'il a grandi. */
  function reserver(E: Etape[]): boolean {
    let besoin = Math.max(M.cubes.length, opts.cubes ?? 0);
    E.forEach((k, n) => {
      const b = k.besoin?.() ?? 0,
        max = opts.cubesMax ?? CUBES_MAX;
      if (b > max)
        throw new Error(
          `page « ${k.nom ?? n} » (${k.page.type}) : ${b} cubes demandés, ${max} au plus (réduis les données, passe par « lames », ou relève cubesMax)`,
        );
      besoin = Math.max(besoin, b);
    });
    if (besoin <= M.cubes.length) return false;
    M.hasards.push(...hasards(besoin).slice(M.hasards.length)); // les premiers ne changent pas : même graine
    while (M.cubes.length < besoin) M.cubes.push(neuf());
    return true;
  }
  const depart = pages.map(lirePage);
  reserver(depart);
  lecteur.charger(depart);
  if (M.index.relief >= 0 && !M.fond.courbes) {
    avertir('fond : une page « relief » dessine sa carte avec les courbes de niveau ; le motif choisi est ignoré');
    M.fond = lireFond({ ...(opts.fond as ReglagesFond), motif: 'courbes', nombre: undefined });
  }

  // ── le rendu ──
  const passage = creerPassage(M);
  M.renderer = new THREE.WebGLRenderer({
    canvas: hote.toile,
    antialias: true,
    powerPreference: 'high-performance',
    ...(hote.transparent ? { alpha: true } : {}),
  });
  M.scene = new THREE.Scene();
  M.cam = new THREE.PerspectiveCamera(22, 1, 1, 260);
  M.U = creerUniformes(passage.goutte);
  const casse = cassures(M.cubes.length),
    glacons = new Glacons(M, casse);
  if (M.etapes.some(k => k.sea)) M.foyers = cuireBanquise(M.U, PERDU);
  const objets = creerObjets(M),
    pageLames = M.etapes.find(k => k.field)?.page,
    lames = pageLames ? creerLames(M, pageLames) : null;

  // ── ce qui réagit ──
  const poses = creerPoses(M, passage.melange),
    echos = creerEchos(
      M,
      passage.fr,
      () => objets.berg.visible,
      () => !!lames?.champ.visible,
    );
  if (M.index.relief >= 0) relief = creerRelief(M, objets.mont, echos.courbe);
  const chiffre = creerGrandChiffre(M, hote.textes, () => relief?.etat.m ?? 0, echos.cran),
    survol = creerSurvol(M, lames, poses.rang, { surCube: echos.cube, surChoc: () => echos.craque(1) }),
    image = creerImage(M, { objets, lames, relief, glacons, passage, chiffre, remuer: survol.remuer, lieu }),
    qualite = creerQualite(M);
  image.charger();
  hote.textes.splice(0, hote.textes.length, ...M.etapes.map((k, i) => k.texte || hote.textes[i]).filter(Boolean));

  function agrandir(E: Etape[]): void {
    if (!reserver(E)) return;
    casse.push(...cassures(M.cubes.length).slice(casse.length));
    glacons.agrandir();
    survol.agrandir();
    echos.agrandir();
    poses.completer();
  }

  // ── les connecteurs ──
  M.pointeur = opts.pointeur || new Pointeur(opts.ignorer);
  M.conducteur = creerConducteur(pages.length - 1);
  const ecoutes = [
    M.pointeur.on('clic', e => {
      if (opts.choc !== false) survol.choc(e.ndc, true); // choc:false : le site décide quand lancer l'onde (h.choc)
    }),
    M.pointeur.on('deplace', e => {
      if (opts.inclinaison !== false) Object.assign(M.inclinaison, { x: e.nx, y: e.ny });
      M.souris = e.ndc ? new THREE.Vector2(e.ndc.x, e.ndc.y) : null;
      reveiller();
    }),
  ];
  const changerPreference = () => {
    M.reduit = estReduit();
    reveiller();
  };
  preference.addEventListener('change', changerPreference);

  function aller(x: number, direct = false): void {
    M.conducteur.aller(x);
    reveiller();
    if (!direct) return;
    M.position = M.conducteur.cible;
    M.vitesse = 0;
  }

  // ── la taille ──
  function redimensionner(): void {
    const deja = M.poses.length,
      { w, h } = hote.taille(),
      r = w / h;
    if (!(w > 0 && h > 0)) return; // bloc caché : on attend qu'il ait une taille
    ecran.w = w;
    ecran.h = h;
    ecran.m = hote.mobile(w) ? 1 : 0;
    ecran.fit = ecran.m ? Math.max(1, 1.22 / r) : Math.max(1, 1.5 / r);
    M.cam.aspect = r;
    if (deja) poses.toutes();
    qualite.appliquer();
    hote.apresTaille(pages.length - 1);
    chiffre.tous();
    image.oublierTexte();
    aller(M.conducteur.depart);
  }
  poses.toutes();
  hote.surTaille(redimensionner);
  redimensionner();
  document.fonts?.load('800 100px ' + (opts.police ?? '"Mona Sans"'), '0123456789').then(() => {
    if (!detruit) chiffre.tous();
  });

  // ── la boucle ──
  let horloge = 0,
    dernierMs = 0,
    precedent = fige ? 0 : performance.now(),
    etapeVue = -1,
    trame = 0,
    visible = true,
    dessinees = 0;
  const temps = (ms: number) => (M.reduit ? 3 : ms / 1000);

  /** Rapproche la position affichée de la position demandée : un ressort amorti, à vitesse plafonnée (jamais de passage brutal). */
  function avancer(dt: number): void {
    const cible = M.conducteur.cible;
    if (M.reduit) {
      M.position = cible;
      return;
    }
    const duree = M.etapes[Math.min(M.dernier, Math.floor(M.position) + 1)].dur || 2.4,
      max = Math.max(1.5 / duree, Math.abs(cible - M.position) * 1.1),
      pas = dt / 2;
    for (let i = 0; i < 2; i++) {
      M.vitesse = clamp(M.vitesse + ((cible - M.position) * 11 - M.vitesse * 6.7) * pas, -max, max);
      M.position += M.vitesse * pas;
    }
    if (Math.abs(cible - M.position) < 0.0006 && Math.abs(M.vitesse) < 0.004) {
      M.position = cible;
      M.vitesse = 0;
    }
  }
  /** En mouvement réduit, rien ne bouge tout seul : on ne redessine qu'après un changement. */
  const auRepos = (ms: number) => M.reduit && ms > eveil && M.conducteur.cible === M.position && !poses.enCours && dessinees > 0;

  function tick(ms: number): void {
    const dt = clamp((ms - precedent) / 1000, 0, 0.05);
    qualite.mesurer(ms - precedent);
    precedent = dernierMs = ms;
    qualite.passage(Math.abs(M.position - Math.round(M.position)) > 0.02);
    M.conducteur.aimant(ms, M.position);
    if (!fige && auRepos(ms)) return;
    avancer(dt);
    M.soin = Math.max(0, M.soin - dt / 1.5);
    poses.animer(dt);
    image.dessiner(M.position, temps(ms), dt);
    dessinees++;
    survol.survol();
    const k = Math.min(pages.length - 1, Math.round(M.position));
    if (k !== etapeVue) {
      etapeVue = k;
      ev.emettre('etape', { index: k });
    }
    echos.image(dt);
  }
  function boucle(ms: number): void {
    trame = 0;
    if (detruit || !visible) return;
    tick(ms);
    relancer();
  }
  function relancer(): void {
    if (!fige && !detruit && visible && !trame) trame = requestAnimationFrame(boucle);
  }
  /* Hors de l'écran, la scène ne coûte rien. (Un onglet caché n'envoie déjà plus d'images.) */
  const oeil = new IntersectionObserver(L => {
    visible = L[L.length - 1].isIntersecting;
    relancer();
  });
  if (!fige) oeil.observe(hote.toile);

  // ── les commandes ──
  const prechargement = creerPrechargement(M, image.dessiner, () => image.dessiner(M.position, temps(dernierMs), 0));

  /** Change les données d'une page : ses cubes glissent vers leur nouvelle place. Données refusées : la page garde les anciennes. */
  function donnees(qui: string | number, nouvelles: Record<string, unknown>, comment?: ReglagesRecomposition): void {
    const n = lecteur.numero(qui),
      page: any = pages[n],
      E = M.etapes[n],
      avant = Object.fromEntries(Object.keys(nouvelles).map(c => [c, page[c]])),
      avantE = { ...E };
    Object.assign(page, nouvelles);
    try {
      const lue = lirePage(page, n);
      agrandir([lue]);
      Object.assign(E, lue);
      poses.recomposer(n, comment, avantE.tri);
      if ('chiffre' in nouvelles) chiffre.dessiner(n);
      if ('couleurs' in nouvelles) image.charger();
    } catch (e) {
      Object.assign(page, avant);
      Object.assign(E, avantE);
      throw e;
    }
  }

  /**
   * Déplace tout de suite la caméra de la page affichée, sans toucher aux réglages qu'on ne donne pas.
   * Rend le cadrage complet, en nombres : un cadrage automatique se lit donc avant d'être modifié à la main.
   */
  function regarder(reglages: CameraReglages = {}): { tour: number; hauteur: number; distance: number; decalage: number; dy: number } {
    const n = Math.min(pages.length - 1, Math.round(M.position)),
      E = M.etapes[n];
    if (Object.keys(reglages).length) {
      const page: Page = pages[n],
        avant = page.camera;
      page.camera = { ...lireCamera(avant, registre.cameras), ...reglages };
      try {
        const lue = lirePage(page, n),
          { cam, shift, auto } = lue;
        Object.assign(E, { cam, shift, auto });
        Object.defineProperty(E, 'dy', { configurable: true, get: () => lue.dy });
        E.cadre = auto ? cadrer(M.poses[n], cam, shift, ecran) : undefined;
      } catch (e) {
        page.camera = avant;
        throw e;
      }
      reveiller();
    }
    const c = E.cadre;
    return {
      tour: E.cam[0],
      hauteur: E.cam[1],
      distance: c?.distance ?? E.cam[2],
      decalage: c?.x ?? E.shift,
      dy: c ? c.y + 0.02 : (E.dy ?? 0),
    };
  }

  /** Remplace la page affichée par une autre : les cubes vont de l'une à l'autre, sans défilement. */
  function montrer(page: Page): void {
    if (A_PART.has(page.type))
      throw new Error(`montrer : le type « ${page.type} » a son propre objet 3D ; crée une nouvelle scène pour lui`);
    const n = Math.min(pages.length - 1, Math.round(M.position)),
      ancienne = M.etapes[n],
      suivante = lirePage(page, 1);
    agrandir([suivante]);
    const pose = M.poses[Math.round(M.position)];
    pages.splice(0, pages.length, pages[n], page);
    lecteur.charger([Object.assign(Object.create(ancienne), { assoc: false }), suivante]);
    poses.oublier();
    M.poses = [pose, poses.pose(1, pose)];
    M.position = M.vitesse = 0;
    M.conducteur.detruire();
    M.conducteur = creerConducteur(1);
    image.charger();
    chiffre.tous();
    prechargement.oublier();
    etapeVue = 0;
    aller(1);
  }

  function detruire(): void {
    if (detruit) return;
    detruit = true;
    cancelAnimationFrame(trame);
    oeil.disconnect();
    preference.removeEventListener('change', changerPreference);
    ecoutes.forEach(f => f());
    if (!opts.pointeur) M.pointeur.detruire();
    M.conducteur.detruire();
    prechargement.detruire();
    chiffre.detruire();
    relief?.detruire();
    survol.detruire();
    M.scene.traverse(o => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose();
    });
    objets.fond.detruire();
    for (const u of Object.values(M.U)) if ((u.value as any)?.isTexture) (u.value as any as THREE.Texture).dispose();
    M.renderer.dispose();
    M.renderer.forceContextLoss(); // rend tout de suite la carte graphique : un navigateur n’accepte qu’une quinzaine de toiles 3D
    hote.detruire();
  }

  const q = qualite.q;
  const stats = (): Statistiques => ({
    ms: q.avg,
    fps: q.avg ? 1000 / q.avg : 0,
    echelle: q.s,
    pixels: M.renderer.getPixelRatio(),
    appels: M.renderer.info.render.calls,
    triangles: M.renderer.info.render.triangles,
    cubes: M.cubes.filter(s => s.s.x > 0.004 && s.s.y > 0.004).length,
    reserve: M.cubes.length,
    images: dessinees,
    prets: [...prechargement.prets],
    association: poses.associationMs,
  });
  const image64 = (type = 'image/png') => {
    image.dessiner(M.position, temps(dernierMs), 0); // l'image doit être lue juste après avoir été dessinée
    return new Promise<Blob>((oui, non) =>
      hote.toile.toBlob(b => (b ? oui(b) : non(new Error('image : le navigateur a refusé la capture'))), type, 0.95),
    );
  };

  prechargement.demarrer(opts.precharger ?? 'tout');
  relancer();

  /** Les crochets de test : avancer image par image, lire les places. */
  const crochets = {
    pas(n = 1) {
      for (let i = 0; i < n; i++) tick((horloge += 1000 / 60));
    },
    poses: () =>
      M.poses.map(L => L.map(s => [...s.p.toArray(), ...s.q.toArray(), ...s.s.toArray(), ...CANAUX_BASE.map(c => s[c]), s.cell])),
    voir(x: number) {
      M.position = x;
      M.vitesse = 0;
      M.conducteur.poser(x);
    },
    cubes: () => M.cubes.map(s => [...s.p.toArray(), ...s.s.toArray()]),
    aller,
    dessiner: image.dessiner,
    renderer: M.renderer,
    qualite: q,
    stats,
    get position() {
      return M.position;
    },
  };

  return {
    M,
    crochets,
    stats,
    aller: (x: string | number) => aller(lecteur.numero(x)),
    recommencer() {
      M.soin = 1.6;
      aller(0, true);
    },
    audio: echos.ecouter,
    craque: echos.craque,
    preparer(x: string | number) {
      const n = lecteur.numero(x);
      prechargement.preparer(n - 1);
      prechargement.preparer(n);
    },
    donnees,
    regarder,
    montrer,
    recomposer: (x: string | number) => poses.recomposer(lecteur.numero(x)),
    chiffre: (x: string | number, de?: number) => {
      chiffre.dessiner(lecteur.numero(x), de);
      reveiller();
    },
    horizon(i: number) {
      if (!relief) throw new Error('horizon : aucune page de type « relief »');
      relief.horizon(i);
    },
    choc: (x: number, y: number) => survol.choc({ x, y }, false),
    toucher: survol.toucher,
    image: image64,
    projeter: image.projeter,
    numero: lecteur.numero,
    detruire,
  };
}
export type Moteur = ReturnType<typeof demarrer>;
