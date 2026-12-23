/** Le fond seul, sans aucun cube : `cubolith/fond` pèse sept fois moins que la lib entière. */
import { fond } from 'cubolith/fond';

const MOTIFS = {
  Courbes: 'courbes',
  Points: 'points',
  Hachures: 'hachures',
  Grille: 'grille',
  // un motif écrit ici même : des bandes dont la largeur suit l'altitude
  Bandes: { glsl: 'smoothstep(.0, .02, sin(p.x * 9. + h * 14. + uTime * .6) - 1. + h * 1.3)' },
};
const NUITS = {
  Vendredi: { couleurs: ['#ff7a59', '#7a1f6b'], encre: '#ffe9c7' },
  Samedi: { couleurs: ['#4b5dff', '#150f52'], encre: '#9ff0e0' },
  Dimanche: { couleurs: ['#12a37a', '#063b3f'], encre: '#f3ffb0' },
};
const formulaire = document.querySelector('form');
const glissieres = [...formulaire.querySelectorAll('input')];
const lire = () => Object.fromEntries(glissieres.map(g => [g.name, +g.value]));

const f = fond('#affiche', { ...NUITS.Vendredi, ...lire(), opacite: 2.5, croix: false });

function choix(id, valeurs, appliquer) {
  const boutons = Object.entries(valeurs).map(([nom, valeur], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = nom;
    b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => {
      for (const x of boutons) x.setAttribute('aria-pressed', x === b);
      f.regler(appliquer(valeur));
    };
    return b;
  });
  document.getElementById(id).append(...boutons);
}
choix('motifs', MOTIFS, motif => ({ motif }));
choix('nuits', NUITS, couleurs => couleurs);
for (const g of glissieres) g.oninput = () => f.regler({ [g.name]: +g.value });
