/** Un montage pas à pas : l'horloge donne le rythme, chaque étape montre une page de plus. */
import { Horloge, scene } from 'cubolith';
import { ETAPES } from './phare-etapes.js';

const page = k => ({
  type: 'matrice',
  groupes: ETAPES.slice(0, k + 1).flatMap(e => e.groupes),
  duree: 1.1,
  transition: { force: 0, ordre: 'bas', decalage: 0.6, entree: 'envol' },
  couleurs: { fond: ['#3f7fe6', '#1d4fae'], encre: '#ffffff', nuit: true },
  camera: { tour: 28 + k * 9, hauteur: 18, distance: 7.6, decalage: innerWidth > 760 ? 0.17 : 0 },
  description: `Le phare, étape ${k + 1} : ${ETAPES[k].nom.toLowerCase()}`,
});
const s = scene('#scene', page(0), { choc: false, fond: { motif: 'grille', nombre: 18, opacite: 0.7, ombre: 0, vitesse: 0 } });

const $ = id => document.getElementById(id);
const lignes = ETAPES.map(({ nom }, i) => {
  const li = document.createElement('li'),
    b = document.createElement('button');
  b.type = 'button';
  b.textContent = nom;
  b.onclick = () => choisir(i);
  li.append(b);
  $('etapes').append(li);
  return li;
});

const horloge = new Horloge({ nombre: ETAPES.length, intervalle: 1500 });
horloge.on('tic', ({ index }) => {
  s.montrer(page(index));
  lignes.forEach((li, i) => {
    li.classList.toggle('faite', i <= index);
    li.firstChild.toggleAttribute('aria-current', i === index);
  });
  $('avant').disabled = index === 0;
  $('apres').disabled = index === ETAPES.length - 1;
});
horloge.on('fin', () => ($('jouer').textContent = 'Tout monter'));

/** Va à une étape et rend la main : l'horloge s'arrête. */
function choisir(i) {
  horloge.arreter();
  $('jouer').textContent = 'Tout monter';
  horloge.aller(i);
}
function jouer() {
  if (horloge.actif) return choisir(horloge.index);
  if (horloge.index === ETAPES.length - 1) horloge.aller(0);
  horloge.demarrer();
  $('jouer').textContent = 'Arrêter';
}
$('avant').onclick = () => choisir(horloge.index - 1);
$('apres').onclick = () => choisir(horloge.index + 1);
$('jouer').onclick = jouer;
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') choisir(horloge.index - 1);
  else if (e.key === 'ArrowRight') choisir(horloge.index + 1);
  else if (e.key === ' ' && !e.target.closest('button, a')) jouer();
  else return;
  e.preventDefault();
});
choisir(0);
