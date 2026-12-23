/** Les étapes du montage : chacune ajoute des groupes de cubes à ceux d'avant. */
const TOUR = '.##./#..#/#..#/.##.';
const etage = (y, plus) => ({ matrice: TOUR, taille: 0.46, y, ...plus });
export const ETAPES = [
  {
    nom: 'Poser les rochers',
    groupes: [{ matrice: '.####./######/######/######/######/.####.', taille: 0.46, y: -2.4, materiau: 'pierre' }],
  },
  {
    nom: 'Monter le bas de la tour',
    groupes: [etage(-1.92, { materiau: 'porcelaine' }), etage(-1.44, { materiau: 'plastique', couleur: '#e4362b' })],
  },
  {
    nom: 'Monter le haut de la tour',
    groupes: [
      etage(-0.96, { materiau: 'porcelaine' }),
      etage(-0.48, { materiau: 'plastique', couleur: '#e4362b' }),
      etage(0, { materiau: 'porcelaine' }),
    ],
  },
  {
    nom: 'Fixer la passerelle',
    groupes: [{ matrice: '.####./######/######/######/######/.####.', taille: 0.36, pas: 0.38, y: 0.46, materiau: 'metal' }],
  },
  { nom: 'Installer la lanterne', groupes: [{ matrice: '##/##|##/##', taille: 0.44, y: 0.9, materiau: 'gelee', couleur: '#ffd91a' }] },
  {
    nom: 'Couvrir de cuivre',
    groupes: [
      { matrice: '###/###/###', taille: 0.42, y: 1.86, materiau: 'cuivre' },
      { matrice: '#', taille: 0.42, y: 2.3, materiau: 'cuivre' },
    ],
  },
];
