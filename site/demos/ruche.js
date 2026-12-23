/** Une histoire qui défile : la lib fait la 3D et les passages, cette page fait les textes, les étapes et le clavier. */
import { histoire } from 'cubolith';

const MIEL = { fond: ['#ffe58a', '#ffc21f'], encre: '#7a4a00' };
const VOL = { force: 0, chemin: 'courbe', hauteur: 1.2, decalage: 0.5, ordre: 'hasard' };
const h = histoire({
  toile: '#scene',
  textes: 'main > section',
  etiquettes: '#bulles',
  precharger: 'voisines',
  fond: { nombre: 14, croix: false, tirets: false },
});
h.camera('ruche', { tour: 30, hauteur: 24, distance: 8.5, decalage: 0.16 });

/** Les alvéoles : des rangées décalées d'un demi-cube. */
const alveoles = Array.from({ length: 46 }, (_, i) => {
  const rangee = Math.floor(i / 8),
    colonne = i % 8;
  return [(colonne - 3.5 + (rangee % 2) / 2) * 0.62, (2.5 - rangee) * 0.55, 0];
});
const estPleine = i => (i * 7) % 10 < 7;

h.page({ nom: 'Le carnet', type: 'nuee', n: 40, zone: [7, 4.5, 4], taille: [0.2, 0.5], materiau: 'or', couleurs: MIEL, camera: 'ruche' });
h.page({
  nom: 'Janvier',
  type: 'matrice',
  groupes: [{ matrice: '.#./###/.#.|###/#.#/###|.#./###/.#.', taille: 0.8, y: -1.2 }],
  association: 'auto',
  transition: VOL,
  materiau: 'or',
  couleurs: { fond: ['#e9eef2', '#b6c8d6'], encre: '#3d5566' },
  camera: { base: 'ruche', tour: '+20' },
});
h.page({
  nom: 'Mars à juillet',
  type: 'colonnes',
  valeurs: [3, 5, 8, 12, 17],
  taille: 0.3,
  ecart: 0.72,
  y: -2.4,
  association: 'auto',
  transition: VOL,
  materiau: 'or',
  survol: ({ colonne, valeur }) =>
    `${['Mars', 'Avril', 'Mai', 'Juin', 'Juillet'][colonne]} : ${(valeur * 500).toLocaleString('fr-FR')} jeunes abeilles`,
  couleurs: { fond: ['#eaf7c9', '#b5dc6a'], encre: '#3d6100' },
  camera: 'ruche',
});
h.page({
  nom: 'L’été',
  type: 'libre',
  places: alveoles,
  taille: 0.52,
  materiau: 'gelee',
  colorier: [{ cubes: [0, 46], couleur: i => (estPleine(i) ? '#ff9d00' : '#fff0b8') }],
  association: 'auto',
  transition: VOL,
  survol: ({ cube }) => (estPleine(cube) ? 'du miel, fermé à la cire' : 'encore vide'),
  couleurs: MIEL,
  camera: { base: 'ruche', tour: 14, hauteur: 6 },
});
h.page({
  nom: 'Septembre',
  type: 'anneau',
  n: 46,
  rayon: 2.1,
  parts: [
    { nom: 'gardé par la ruche', valeur: 67, couleur: '#ff9d00' },
    { nom: 'récolté', valeur: 33, couleur: '#c22f5a' },
  ],
  materiau: 'gelee',
  association: 'auto',
  transition: { ...VOL, chemin: 'spirale' },
  survol: ({ nom, valeur }) => `${valeur} % ${nom}`,
  couleurs: { fond: ['#ffe0d2', '#ffab8a'], encre: '#7a2410' },
  camera: { base: 'ruche', hauteur: 42 },
});
h.page({
  nom: '42 kilos',
  type: 'texte',
  mot: '42 KG',
  taille: 0.22,
  materiau: 'or',
  association: 'auto',
  transition: VOL,
  couleurs: MIEL,
  camera: { base: 'ruche', tour: -16, hauteur: 8 },
});

const pages = h.pages(),
  textes = [...document.querySelectorAll('main > section')],
  aller = i => h.defilement.aller(i);
const boutons = pages.map(({ nom }, i) => {
  const li = document.createElement('li'),
    b = document.createElement('button');
  b.type = 'button';
  b.title = nom;
  b.setAttribute('aria-label', nom);
  b.onclick = () => aller(i);
  li.append(b);
  document.querySelector('#etapes').append(li);
  return b;
});
h.on('etape', ({ index }) => boutons.forEach((b, i) => b.toggleAttribute('aria-current', i === index)));
h.on('image', ({ pos }) =>
  textes.forEach((t, i) => {
    const o = Math.max(0, 1 - Math.abs(pos - i) * 3);
    t.style.opacity = o;
    t.classList.toggle('visible', o > 0.02);
  }),
);
h.on('cube:survol', ({ i }) => (document.body.style.cursor = i >= 0 ? 'pointer' : ''));
document.querySelector('#debut').onclick = () => h.recommencer();
addEventListener('keydown', e => {
  const pas = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (!pas) return;
  e.preventDefault();
  aller(h.defilement.depart + pas);
});
h.demarrer();
