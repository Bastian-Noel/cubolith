// Un usage correct de la lib : doit compiler sans aucune erreur.
import { histoire, Pointeur, Horloge, Defilement, type PageColonnes, type PageBarres, type PageMatrice } from '../../../dist/types/index';

const h = histoire({ toile: '#stage', precharger: 'voisines', pointeur: new Pointeur({ ignorerClic: 'button' }) });
const colonnes: PageColonnes = {
  type: 'colonnes',
  nom: 'Colonnes',
  valeurs: [3, 5],
  taille: 0.5,
  chaud: (m, k, v) => (k === v - 1 ? 0.7 : 0),
};
const barres: PageBarres = { type: 'barres', valeurs: [2, 5, 3], hauteur: 0.35, ecart: 0.55, survol: ({ valeur }) => 'valeur ' + valeur };
const matrice: PageMatrice = {
  type: 'matrice',
  groupes: [{ cubes: [0, 10], matrice: '#####/#.#.#', couleur: { degrade: ['#2279cc', '#e8503a'], sur: 'x' } }],
};
h.camera('haute', { tour: 40, hauteur: 28, distance: 9, decalage: 0.17 })
  .page(colonnes)
  .page(barres)
  .page(matrice)
  .page({
    type: 'nuee',
    n: 30,
    camera: { base: 'haute', tour: '+12' },
    couleurs: { fond: ['#fff', '#eee'], encre: '#000' },
    effet: ['vague', { type: 'tourbillon', angle: 3 }],
  })
  .effet('mien', () => (cube, x) => {
    cube.hot = x.bosse;
  });
h.on('etape', e => e.index.toFixed());
h.on('cube:survol', ({ i }) => i >= 0);
h.on('cube:ouvre', ({ n, pan }) => n + pan);
const horloge = new Horloge({ nombre: 4, intervalle: 1350 });
horloge.on('tic', ({ index }) => h.horizon(index));
const d: Defilement = h.defilement;
d.on('arret', ({ index }) => index);
h.pointeur.on('clic', ({ ndc }) => ndc.x + ndc.y);
h.demarrer();
h.donnees('Colonnes', { valeurs: [1, 2, 3] });
h.preparer('Barres');
const ms: number = h.stats().ms;
void ms;

// les autres types de page
h.page({
  type: 'piles',
  categories: [
    { nom: 'janv.', avant: 12, apres: 9 },
    { nom: 'févr.', avant: 10, apres: 8 },
  ],
  ecart: 1.22,
  survol: i => String(i),
});
h.page({
  type: 'cases',
  groupes: [
    { mesures: 33, prevus: 35, y: 0.5 },
    { mesures: 27, prevus: 19, y: -2.55, chaud: 0.36 },
  ],
  pas: 0.665,
});
h.page({
  type: 'carte',
  points: [
    [0, 0, 0.5],
    [1, 0, 1],
  ],
  y: -0.4,
  flocons: 3,
  choc: 1.9,
  survol: ({ part }) => (part >= 1 ? 'stable' : 'baisse'),
});
h.page({ type: 'lames', jours: 'abc', tri: true, survol: ({ jour, valeur }) => jour + ':' + valeur });
h.page({
  type: 'relief',
  contours: {},
  villes: ['Brest'],
  ville: () => 'Brest',
  jours: nom => [nom],
  surHorizon: i => void i,
  horizonAuto: false,
});
h.page({
  type: 'sculptures',
  objets: [
    { forme: 'arbre', couleur: '#2fa75a', lacet: 0.5 },
    { forme: 'velo', couleur: [1, 0.5, 0] },
  ],
});
h.page({ type: 'banquise', eclats: 22, perdus: true, chaleur: { dessous: 91, dessus: 9 } });
h.page({ type: 'tas', groupes: [{ cubes: [0, 40], colonnes: 5, profondeur: 4, restent: 41 }] });
h.page({
  type: 'matrice',
  association: 'auto',
  groupes: [
    { nom: 'perdus', cubes: [0, 4], matrice: { plan: [2, 2] } },
    { nom: 'restent', cubes: [4, 8], matrice: '##/##' },
  ],
  transition: {
    chemin: 'arc',
    hauteur: 2,
    decalage: 0.5,
    ordre: 'centre',
    entree: 'dissoudre',
    sortie: ['envol', { type: 'saut' }],
    groupes: { perdus: { chemin: 'chute', decalage: 0.7, ordre: (i, A, B, r, n, d0) => d0 } },
  },
});
h.page({
  type: 'colonnes',
  valeurs: [1, 2],
  transition: {
    chemin: (cube, x) => {
      cube.p.y += x.bosse;
    },
    ordre: 'haut',
  },
});
const assoc: number = h.stats().association;
h.choc(0, 0);
const sous: { i: number; info: string | undefined } = h.toucher(0.1, -0.2);
h.on('bulle', ({ texte, x, y }) => texte + x + y);
void sous;
void assoc;

// les nouveautés de la 0.3
import { scene, type Materiau } from '../../../dist/types/index';
const marbre: Materiau = { couleur: '#eeeeee', glsl: 'return vec4(s.albedo,1.);' };
const bloc = scene(
  '#bloc',
  {
    type: 'anneau',
    materiau: 'bois',
    parts: [{ nom: 'a', valeur: 2, couleur: '#fff' }],
    transition: { chemin: 'courbe', eviter: true, force: 0.2 },
  },
  { fond: false, inclinaison: false, materiaux: { marbre } },
);
bloc.montrer({ type: 'colonnes', valeurs: [1, 2] });
bloc.donnees(0, { valeurs: [2, 3] }, { duree: 1 });
bloc.serie(0, { max: 5 }).ajouter(4);
bloc.image().then(b => b.size);
const oeil: { distance: number; dy: number } = bloc.regarder({ tour: 30, dy: 0.1 });
void oeil;
bloc.detruire();

// les étiquettes
import { Etiquettes, type Etiquette } from '../../../dist/types/index';
const record: Etiquette = { texte: 'record', point: [0, 2, 0], style: 'grand', decalage: [60, -40], annee: 2022 };
bloc.montrer({ type: 'colonnes', valeurs: [1, 2], etiquettes: () => [record] });
new Etiquettes(bloc).detruire();
new Etiquettes(h, {
  dans: '#labs',
  marges: { haut: 60 },
  placer: ({ annee }, { point, largeur }) => (annee ? { x: point.x + largeur, y: point.y, trait: { x: 0, y: 0 } } : false),
});
