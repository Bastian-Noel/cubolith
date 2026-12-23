/** L'accueil : le code affiché est un vrai formulaire, la scène suit chaque choix. */
import { scene } from 'cubolith';
import { MATIERES } from './catalogue/exemples.js';

const FORMES = {
  texte: { mot: 'CUBOLITH', camera: { tour: -14, hauteur: 10 } },
  colonnes: { valeurs: [4, 7, 5, 9, 12, 8, 10, 6], taille: 0.5, y: -3 },
  anneau: {
    n: 60,
    parts: [
      { nom: 'premier tiers', valeur: 40 },
      { nom: 'le reste', valeur: 60 },
    ],
  },
  surface: {
    valeurs: Array.from({ length: 7 }, (_, z) => Array.from({ length: 11 }, (_, x) => 3 + 2.4 * Math.sin(x * 0.7) * Math.cos(z * 0.8))),
    hauteur: 0.35,
  },
  matrice: { groupes: [{ matrice: '#####/#####/#####/#####|.###./.###./.###./.....|..#../..#../...../.....', taille: 0.9 }] },
  nuee: { n: 70, zone: [9, 5, 5] },
};
/** Hauteur de scène visible, pour que la forme reste au-dessus du titre. */
const RECUL = { texte: 13, colonnes: 14.5, anneau: 8, surface: 9, matrice: 8.8, nuee: 11 };
const EFFETS = ['aucun', 'eclater', 'tourbillon', 'saut', 'dissoudre', 'envol'];
const BLEU = { fond: ['#e6ebff', '#a5b6fb'], encre: '#1b2580' };
const NUIT = { fond: ['#2b2f8f', '#0e1147'], encre: '#ffffff', nuit: true };

const $ = id => document.getElementById(id);
for (const nom of Object.keys(FORMES)) $('forme').append(new Option(`'${nom}'`, nom));
for (const nom of Object.keys(MATIERES)) $('materiau').append(new Option(`'${nom}'`, nom));
for (const nom of EFFETS) $('effet').append(new Option(nom === 'aucun' ? 'null' : `'${nom}'`, nom));

function page() {
  const type = $('forme').value,
    materiau = $('materiau').value,
    effet = $('effet').value,
    sombre = materiau === 'neon' || materiau === 'braise';
  document.body.classList.toggle('nuit', sombre);
  return {
    type,
    materiau,
    ...FORMES[type],
    camera: {
      tour: 28,
      hauteur: 24,
      ...FORMES[type].camera,
      distance: RECUL[type],
      dy: innerWidth < 760 ? -0.2 : -0.08,
    },
    ...(effet === 'aucun' ? {} : { effet }),
    transition: { force: 0, decalage: 0.55, ordre: 'gauche' },
    duree: 1.6,
    couleurs: sombre ? NUIT : BLEU,
  };
}
const s = scene('#scene', page(), { fond: { nombre: 22 } });
document.querySelector('form').onchange = () => s.montrer(page());
document.querySelector('form').onsubmit = e => e.preventDefault();
