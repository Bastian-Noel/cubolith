/** Les images de la documentation et du README : pour chacune, la page à montrer et, si elle est animée, comment elle bouge. */
import { FORMES, MATIERES, pageMatiere } from '../../site/catalogue/exemples.js';
import { PLACES, TAILLE } from '../../site/demos/kintsugi-vase.js';
import { ETAPES } from '../../site/demos/phare-etapes.js';

const minuscule = nom =>
  nom
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '');
const VUE = { tour: 28, hauteur: 24 };
/** Va et vient en douceur : 0 → 1 → 0. */
const balancer = k => 0.5 - 0.5 * Math.cos(2 * Math.PI * k);
const adoucir = u => u * u * (3 - 2 * u);
/** Passe par n pages puis revient à la première (la dernière page est la copie de la première), avec une pause sur chacune. */
const tour =
  (n, pause = 0.45) =>
  k => {
    const x = k * n,
      i = Math.floor(x);
    return i + adoucir(Math.max(0, (x - i - pause) / (1 - pause)));
  };

/* ── les formes et les matériaux de la documentation ── */
const formes = Object.fromEntries(
  Object.entries(FORMES).map(([nom, { page }]) => [`formes/${minuscule(nom)}`, { densite: 1.5, pages: { camera: VUE, ...page } }]),
);
const materiaux = Object.fromEntries(
  Object.keys(MATIERES).map(m => [
    `materiaux/${m}`,
    { largeur: 420, hauteur: 420, densite: 1.5, pages: { ...pageMatiere(m), camera: { tour: 32, hauteur: 26 } } },
  ]),
);

/* ── le README ── */
const mot = materiau => ({
  type: 'texte',
  mot: 'CUBOLITH',
  materiau,
  camera: { tour: 0, hauteur: 6 },
  transition: { force: 0, ordre: 'gauche', decalage: 0.75 },
});
const readme = {
  'readme/banniere': {
    largeur: 1100,
    hauteur: 300,
    images: 100,
    qualite: 74,
    pages: ['glace', 'or', 'bois', 'gelee', 'glace'].map(mot),
    position: tour(4, 0.35),
    camera: k => ({ tour: 14 * Math.sin(2 * Math.PI * k), hauteur: 8 + 5 * Math.cos(2 * Math.PI * k) }),
  },
  /* Les mêmes cubes, cinq lectures. */
  'readme/lectures': {
    largeur: 460,
    hauteur: 380,
    images: 110,
    qualite: 72,
    pages: [
      { type: 'nuee', n: 45, zone: [5, 4, 4] },
      { type: 'colonnes', valeurs: [6, 9, 5, 11, 8, 6] },
      {
        type: 'anneau',
        n: 45,
        parts: [
          { valeur: 45, couleur: '#2279cc' },
          { valeur: 30, couleur: '#2fa75a' },
          { valeur: 25, couleur: '#f0a81c' },
        ],
      },
      {
        type: 'surface',
        valeurs: Array.from({ length: 5 }, (_, z) => Array.from({ length: 9 }, (_, x) => 3 + 2 * Math.sin(x * 0.8 + z * 0.9))),
        hauteur: 0.35,
        seuil: 4.6,
      },
      { type: 'nuee', n: 45, zone: [5, 4, 4] },
    ].map((p, i) => ({
      ...p,
      camera: VUE,
      association: i ? 'auto' : 'cle',
      transition: { force: 0, decalage: 0.5, chemin: 'arc', hauteur: 0.8 },
    })),
    position: tour(4, 0.3),
  },
  /* Une pile qui tourne et change de matière. */
  'readme/matieres': {
    largeur: 380,
    hauteur: 380,
    images: 96,
    qualite: 72,
    pages: ['pierre', 'cuivre', 'gelee', 'metal', 'pierre'].map(m => ({
      ...pageMatiere(m),
      camera: { tour: 32, hauteur: 26, distance: 5.4 },
      transition: { force: 0, ordre: 'haut', decalage: 0.6 },
    })),
    position: tour(4, 0.35),
    camera: k => ({ tour: 32 + 360 * k }),
  },
  /* Un bloc de verre qui se casse, puis se referme. */
  'readme/casse': {
    largeur: 420,
    hauteur: 420,
    images: 60,
    qualite: 74,
    pages: [0, 1].map(casse => ({
      ...pageMatiere('porcelaine'),
      camera: { tour: 32, hauteur: 26, distance: 8 },
      effet: 'eclater',
      transition: { decalage: 0.4, ordre: 'haut' },
      nom: String(casse),
    })),
    position: k => 0.62 * balancer(k),
  },
};

/* ── les objets qui ont besoin de leur décor ── */
const etoile = Array.from({ length: 10 }, (_, i) =>
  [Math.sin((i * Math.PI) / 5), Math.cos((i * Math.PI) / 5)].map(v => v * (i % 2 ? 0.55 : 1)),
);
const jours = Array.from({ length: 3652 }, (_, i) => -Math.cos((i / 365.25) * 2 * Math.PI) * (0.7 + 0.3 * Math.sin(i * 0.7)));
const decors = Object.fromEntries(
  Object.entries({
    relief: { type: 'relief', contour: etoile, niveaux: [40, 30, 20, 10], camera: { tour: 20, hauteur: 40, distance: 9 } },
    lames: {
      type: 'lames',
      valeurs: jours,
      debut: '2010-01-01',
      camera: { tour: 25, hauteur: 28, distance: 12.5, decalage: -0.14, dy: 0.12 },
    },
    banquise: {
      type: 'banquise',
      camera: { tour: 30, hauteur: 16, distance: 8 },
      couleurs: { fond: ['#e6f3fb', '#a9d3ee'], encre: '#0a5cab' },
    },
  }).map(([nom, pages]) => [`formes/${nom}`, { densite: 1.5, pages, options: { fond: true } }]),
);

/* ── la couverture de chaque démo ── */
const alveoles = Array.from({ length: 46 }, (_, i) => [
  ((i % 8) - 3.5 + (Math.floor(i / 8) % 2) / 2) * 0.62,
  (2.5 - Math.floor(i / 8)) * 0.55,
  0,
]);
const pleines = alveoles.map((_, i) => i).filter(i => (i * 7) % 10 < 7);
const dores = [12, 28, 29, 49, 50, 73, 74, 96, 97, 115];
const demos = Object.fromEntries(
  Object.entries({
    ruche: {
      type: 'libre',
      places: alveoles,
      taille: 0.52,
      materiau: 'gelee',
      colorier: [{ cubes: [0, 46], couleur: '#fff0b8' }, ...pleines.map(i => ({ cubes: [i, i + 1], couleur: '#ff9d00' }))],
      camera: { tour: 24, hauteur: 12 },
    },
    boulangerie: { type: 'colonnes', valeurs: [5, 7, 4, 8, 11, 9], materiau: 'bois', camera: { tour: 28, hauteur: 20 } },
    volcan: {
      type: 'barres',
      valeurs: [2, 3, 2.4, 4, 3, 9.6, 8, 6.4, 4.8, 3.6, 2.8, 3.4],
      hauteur: 0.36,
      ecart: 0.4,
      largeur: 0.33,
      profondeur: 0.6,
      seuil: 6,
      materiau: 'braise',
      camera: { tour: 26, hauteur: 18 },
    },
    kintsugi: {
      type: 'libre',
      places: PLACES.map(q => ({ ...q, taille: TAILLE })),
      materiau: 'porcelaine',
      colorier: dores.map(i => ({ cubes: [i, i + 1], materiau: 'or' })),
      camera: { tour: 20, hauteur: 16 },
    },
    phare: { type: 'matrice', groupes: ETAPES.flatMap(e => e.groupes), camera: { tour: 28, hauteur: 16 } },
  }).map(([nom, pages]) => [`demos/${nom}`, { largeur: 520, hauteur: 460, densite: 1.5, pages }]),
);
demos['demos/crete'] = {
  densite: 1.5,
  pages: {
    type: 'libre',
    places: [{ p: [0, 0, 0], taille: 0.001 }],
    couleurs: { fond: ['#ff7a59', '#7a1f6b'], encre: '#ffe9c7' },
    camera: { distance: 9 },
  },
  options: { fond: { nombre: 30, epaisseur: 1.6, echelle: 1.2, opacite: 2.5, croix: false } },
};

export const IMAGES = { ...formes, ...materiaux, ...readme, ...decors, ...demos };
