/** Des mesures en direct : `serie.ajouter()` fait entrer une valeur et sortir la plus ancienne. */
import { Horloge, scene } from 'cubolith';

const MESURES = 28;
const $ = id => document.getElementById(id);
let energie = 0,
  temps = 0;
/** Une mesure inventée : un bruit de fond, et l'énergie de la dernière secousse qui retombe. */
function mesurer() {
  temps++;
  energie *= 0.78;
  const fond = 2 + 1.1 * Math.sin(temps * 0.45) + 0.8 * Math.sin(temps * 1.7);
  return Math.round(Math.min(10, Math.max(0.4, fond + energie)) * 10) / 10;
}

const seuil = () => +$('seuil').value;
const s = scene(
  '#scene',
  {
    type: 'barres',
    nom: 'Secousses',
    valeurs: Array.from({ length: MESURES }, mesurer),
    hauteur: 0.36,
    ecart: 0.36,
    largeur: 0.29,
    profondeur: 0.6,
    seuil: seuil(),
    y: -1.2,
    materiau: 'braise',
    survol: ({ valeur }) => `intensité ${valeur.toLocaleString('fr-FR')}`,
    couleurs: { fond: ['#5b1f5a', '#1f0b2e'], encre: '#ff9a6b', nuit: true },
    camera: { tour: 24, hauteur: 14, distance: 7.2, decalage: 0, dy: 0 },
  },
  { choc: false, fond: { motif: 'hachures', nombre: 30, epaisseur: 0.8, opacite: 0.3, vitesse: 2, echelle: 1.4 } },
);
const serie = s.serie('Secousses', { max: MESURES, duree: 0.6 });

function annoncer() {
  const v = serie.valeurs.at(-1),
    alerte = v > seuil();
  $('etat').textContent = alerte
    ? `Alerte : intensité ${v.toLocaleString('fr-FR')}`
    : `Tout est calme : intensité ${v.toLocaleString('fr-FR')}`;
  $('etat').classList.toggle('alerte', alerte);
}
const horloge = new Horloge({ nombre: 1, intervalle: 900, boucle: true });
horloge.on('tic', () => {
  serie.ajouter(mesurer());
  annoncer();
});

$('seuil').oninput = () => {
  $('valeur').textContent = seuil().toLocaleString('fr-FR');
  s.donnees('Secousses', { seuil: seuil() }, { duree: 0.3, force: 0, decalage: 0 });
  annoncer();
};
$('pause').onclick = () => {
  const arret = horloge.actif;
  if (arret) horloge.arreter();
  else horloge.demarrer();
  $('pause').setAttribute('aria-pressed', arret);
  $('pause').textContent = arret ? 'Reprendre' : 'Mettre en pause';
};
$('secousse').onclick = () => {
  energie = 8;
  s.choc(0, -0.2);
};
$('valeur').textContent = seuil().toLocaleString('fr-FR');
horloge.demarrer();
