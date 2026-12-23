/** Ce que montre le catalogue : une forme, un matériau ou un passage par entrée. `page` est exactement ce qu'on donne à la lib. */
const vagues = Array.from({ length: 9 }, (_, z) =>
  Array.from({ length: 9 }, (_, x) => Math.round(30 + 26 * Math.sin(x * 0.8) * Math.cos(z * 0.7)) / 10),
);
const annees = n => Array.from({ length: n }, (_, i) => Math.round(12 + i * 0.35 + 9 * Math.sin(i * 1.9) * Math.cos(i * 0.7)));

export const FORMES = {
  Matrice: {
    note: 'Des blocs dessinés comme du texte, avec leurs trous.',
    page: {
      type: 'matrice',
      groupes: [
        { nom: 'grand', matrice: '#####/#...#/#####', taille: 0.8 },
        { nom: 'petit', matrice: '##/##', taille: 0.8, x: 4.2, couleur: '#e8503a' },
      ],
    },
  },
  Colonnes: { note: 'Un tas de cubes par valeur.', page: { type: 'colonnes', valeurs: [3, 5, 2, 7, 4] } },
  Barres: {
    note: 'Un cube étiré par valeur ; au-dessus du seuil, il chauffe.',
    page: { type: 'barres', valeurs: annees(24), hauteur: 0.12, seuil: 22 },
  },
  Piles: {
    note: 'Avant et après, par catégorie.',
    page: {
      type: 'piles',
      categories: [
        { nom: 'hiver', avant: 9, apres: 6 },
        { nom: 'printemps', avant: 5, apres: 3 },
        { nom: 'automne', avant: 6, apres: 5 },
      ],
    },
  },
  Cases: {
    note: 'Le prévu en cases vides, le mesuré en cubes.',
    page: {
      type: 'cases',
      groupes: [
        { mesures: 12, prevus: 15, y: 0.6 },
        { mesures: 14, prevus: 10, y: -1.6, chaud: 0.4 },
      ],
    },
  },
  Anneau: {
    note: 'Les parts d’un tout.',
    page: {
      type: 'anneau',
      n: 60,
      parts: [
        { nom: 'éolien', valeur: 30, couleur: '#2fa75a' },
        { nom: 'hydraulique', valeur: 45, couleur: '#2279cc' },
        { nom: 'solaire', valeur: 25, couleur: '#f0a81c' },
      ],
    },
  },
  Surface: { note: 'Une grille de valeurs, vue comme un paysage.', page: { type: 'surface', valeurs: vagues, hauteur: 0.35, seuil: 5 } },
  Carte: {
    note: 'Un point par lieu : colonne, ligne, part restante.',
    page: {
      type: 'carte',
      points: [
        [1, 0, 0.9],
        [2, 0, 0.8],
        [0, 1, 0.7],
        [1, 1, 0.5],
        [2, 1, 0.6],
        [3, 1, 0.9],
        [0, 2, 0.4],
        [1, 2, 0.3],
        [2, 2, 0.5],
        [3, 2, 0.8],
        [1, 3, 0.2],
        [2, 3, 0.35],
      ],
    },
  },
  Texte: { note: 'Un mot ou un nombre écrit en cubes.', page: { type: 'texte', mot: '−17 %' } },
  Nuée: { note: 'Des cubes dispersés, toujours aux mêmes places.', page: { type: 'nuee', n: 40 } },
  Libre: {
    note: 'Chaque cube est placé à la main.',
    page: {
      type: 'libre',
      places: Array.from({ length: 36 }, (_, i) =>
        [Math.cos(i / 4) * 1.8, i / 11 - 1.6, Math.sin(i / 4) * 1.8].map(v => Math.round(v * 100) / 100),
      ),
      taille: 0.42,
    },
  },
  Sculptures: {
    note: 'Six objets taillés dans la glace.',
    page: {
      type: 'sculptures',
      objets: [
        { forme: 'arbre', couleur: '#2fa75a' },
        { forme: 'ble', couleur: '#e0a21b' },
        { forme: 'cloche', couleur: '#e8503a' },
        { forme: 'velo', couleur: '#2279cc' },
        { forme: 'maison', couleur: '#7a1fd6' },
        { forme: 'eolienne', couleur: '#17a3a3' },
      ],
      places: { ordi: [0.2, 0.5, 0.8] },
    },
  },
};

/** Les pastilles reprennent la couleur de chaque matériau. */
export const MATIERES = {
  glace: ['Glace', '#6fb6ea', 'Le matériau de départ : elle fond, se casse et rougit.'],
  verre: ['Verre', '#cfe9e3', 'On voit le fond à travers, dévié par les arêtes.'],
  gelee: ['Gelée', '#ff5d8f', 'Translucide et molle, avec des arêtes rondes.'],
  metal: ['Métal', '#b4bec9', 'Brossé. À la chaleur, il rougeoie par les arêtes.'],
  or: ['Or', '#ffc24f', 'Un métal jaune, plus chaud.'],
  cuivre: ['Cuivre', '#e58a5b', 'Un métal rouge.'],
  bois: ['Bois', '#d6a067', 'Veiné. À la chaleur, il noircit et braise.'],
  pierre: ['Pierre', '#a9a7a2', 'Granit. À la chaleur, ses fissures s’éclairent.'],
  porcelaine: ['Porcelaine', '#f7f4ee', 'Blanche et vernie.'],
  plastique: ['Plastique', '#ff6a3d', 'Lisse et satiné, pour des couleurs franches.'],
  carton: ['Carton', '#c79a6b', 'Mat, avec la tranche ondulée.'],
  neige: ['Neige', '#f6fbff', 'Tassée, avec quelques cristaux qui brillent.'],
  braise: ['Braise', '#4a2a1e', 'Du charbon qui respire.'],
  neon: ['Néon', '#38f2ff', 'Des arêtes lumineuses, à voir sur un fond sombre.'],
};
const bloc = {
  type: 'matrice',
  groupes: [
    {
      nom: 'bloc',
      matrice: [
        ['###', '###', '###'],
        ['##.', '###', '.##'],
        ['...', '.#.', '...'],
      ]
        .map(c => c.join('/'))
        .join('|'),
      taille: 0.95,
    },
  ],
};
export const pageMatiere = m => ({
  ...bloc,
  materiau: m,
  ...(m === 'neon' ? { couleurs: { fond: ['#241d4d', '#0b0a1e'], encre: '#ffffff' } } : {}),
});

const nuage = { type: 'nuee', n: 36 },
  colonnes = { type: 'colonnes', valeurs: [6, 9, 5, 9, 7] };
/** Un passage : la page de départ, puis celle d'arrivée avec ses réglages. */
export const PASSAGES = {
  Glisser: {
    note: 'Chaque cube prend le chemin le plus court.',
    de: nuage,
    page: { ...colonnes, association: 'auto', transition: { force: 0, decalage: 0.4 } },
  },
  Éclater: {
    note: 'Les cubes se brisent et se reforment à l’arrivée.',
    de: nuage,
    page: { ...colonnes, effet: 'eclater', transition: { decalage: 0.3 } },
  },
  Tourbillon: { note: 'Tout tourne autour du centre.', de: nuage, page: { ...colonnes, effet: 'tourbillon', transition: { force: 0 } } },
  Saut: {
    note: 'Chaque cube bondit, du centre vers les bords.',
    de: nuage,
    page: { ...colonnes, effet: 'saut', transition: { force: 0, ordre: 'centre', decalage: 0.6 } },
  },
  Dissoudre: {
    note: 'Les cubes s’effacent d’un côté et reviennent de l’autre.',
    de: nuage,
    page: { ...colonnes, effet: 'dissoudre', transition: { force: 0 } },
  },
  'S’éviter': {
    note: 'Les trajets se croisent, les cubes se contournent.',
    de: { ...colonnes, valeurs: [9, 7, 5, 3, 1] },
    page: { ...colonnes, valeurs: [1, 3, 5, 7, 9], transition: { eviter: true, decalage: 0.2 } },
  },
  'Changer de matière': {
    note: 'Le nouveau matériau gagne la surface par taches.',
    de: { ...colonnes, materiau: 'bois' },
    page: { ...colonnes, materiau: 'metal', transition: { force: 0, ordre: 'gauche', decalage: 0.6 } },
  },
};
