/** Un tableau de bord : les boutons changent les données (`donnees`) ou la forme (`montrer`), les cubes glissent. */
import { scene } from 'cubolith';

const JOURS = ['Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const PRODUITS = {
  Baguettes: { ventes: [90, 110, 80, 120, 170, 150], materiau: 'bois', invendus: 12 },
  Brioches: { ventes: [30, 40, 30, 50, 120, 140], materiau: 'or', invendus: 5 },
  Fraisiers: { ventes: [10, 20, 20, 40, 90, 110], materiau: 'gelee', invendus: 3 },
};
const COMMUN = {
  transition: { force: 0, decalage: 0.5, chemin: 'arc', hauteur: 0.8 },
  association: 'auto',
  couleurs: { fond: ['#ffe6eb', '#ffc4d0'], encre: '#560d2c' },
};

/** Chaque affichage : une page de la lib, faite à partir du produit choisi. */
const VUES = {
  'Par jour': ({ ventes, materiau }) => ({
    ...COMMUN,
    type: 'colonnes',
    materiau,
    valeurs: ventes.map(v => v / 10),
    taille: 0.5,
    ecart: 1.25,
    y: -4.6,
    camera: { tour: 24, hauteur: 18, distance: 16.5 },
    survol: ({ colonne }) => `${JOURS[colonne]} : ${ventes[colonne]}`,
  }),
  'Du plus fort au plus faible': ({ ventes, materiau }) => {
    const ordre = ventes.map((_, i) => i).sort((a, b) => ventes[b] - ventes[a]);
    return {
      ...COMMUN,
      type: 'colonnes',
      materiau,
      valeurs: ordre.map(i => ventes[i] / 10),
      taille: 0.5,
      ecart: 1.25,
      y: -4.6,
      camera: { tour: -24, hauteur: 18, distance: 16.5 },
      survol: ({ colonne }) => `${JOURS[ordre[colonne]]} : ${ventes[ordre[colonne]]}`,
    };
  },
  'Part de chaque jour': ({ ventes, materiau }) => ({
    ...COMMUN,
    type: 'anneau',
    materiau,
    n: 60,
    rayon: 2.4,
    parts: ventes.map((valeur, i) => ({
      nom: JOURS[i],
      valeur,
      couleur: ['#7a1f45', '#a83260', '#d4577f', '#f08aa5', '#f7b267', '#e07a2f'][i],
    })),
    camera: { tour: 20, hauteur: 38, distance: 9.5 },
    survol: ({ nom, valeur }) => `${nom} : ${Math.round((valeur / somme(ventes)) * 100)} %`,
  }),
};
const somme = L => L.reduce((a, b) => a + b, 0);

let produit = 'Baguettes',
  vue = 'Par jour';
const { association: _, ...premiere } = VUES[vue](PRODUITS[produit]);
const s = scene('#scene', premiere, { fond: { motif: 'points', nombre: 26, opacite: 0.3, vitesse: 0.4 } });
s.on('cube:survol', ({ i }) => (s.toile.style.cursor = i >= 0 ? 'pointer' : ''));

function afficher() {
  const { ventes, invendus } = PRODUITS[produit],
    total = somme(ventes);
  document.querySelector('#total').textContent = total.toLocaleString('fr-FR');
  document.querySelector('#meilleur').textContent = JOURS[ventes.indexOf(Math.max(...ventes))];
  document.querySelector('#invendus').textContent = `${invendus} %`;
  for (const [groupe, choisi] of [
    ['#produits', produit],
    ['#vues', vue],
  ])
    for (const b of document.querySelectorAll(`${groupe} button`)) b.setAttribute('aria-pressed', b.textContent === choisi);
}
function boutons(groupe, noms, choisir) {
  for (const nom of noms) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = nom;
    b.onclick = () => {
      choisir(nom);
      s.montrer(VUES[vue](PRODUITS[produit]));
      afficher();
    };
    document.querySelector(groupe).append(b);
  }
}
boutons('#produits', Object.keys(PRODUITS), nom => (produit = nom));
boutons('#vues', Object.keys(VUES), nom => (vue = nom));
afficher();
