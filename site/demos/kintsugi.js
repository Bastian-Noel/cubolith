/** Un objet à manipuler : un type de page ajouté par la démo, la caméra à la souris, un cube cassé par clic. */
import { scene } from 'cubolith';
import { PLACES, TAILLE } from './kintsugi-vase.js';

const $ = id => document.getElementById(id);
/** L'état de chaque morceau : 'entier', 'casse' ou 'or'. */
const etats = PLACES.map(() => 'entier');

const types = {
  vase: (page, _n, { UP, RND }) => ({
    besoin: () => PLACES.length,
    place(i, s) {
      const q = PLACES[i];
      if (!q) return;
      s.p.fromArray(q.p);
      s.q.setFromAxisAngle(UP, q.tour);
      s.s.setScalar(TAILLE);
      if (page.etats[i] !== 'casse') return;
      // un morceau cassé tombe autour du pied, fissuré
      const r = RND[i],
        angle = q.tour + (r.a - 0.5) * 0.6,
        loin = 2.5 + r.b * 0.9;
      s.p.set(Math.sin(angle) * loin, -4 * TAILLE + r.c * 0.12, Math.cos(angle) * loin);
      s.q.copy(r.q);
      s.brk = 0.75;
      s.raw = 0.35;
    },
  }),
};
const page = (duree = 0.9) => ({
  type: 'vase',
  etats: [...etats],
  duree,
  materiau: i => (etats[i] === 'or' ? 'or' : 'porcelaine'),
  transition: { force: 0, chemin: 'arc', hauteur: 0.7, decalage: 0.3, ordre: 'hasard' },
  couleurs: { fond: ['#dcf3ea', '#8ccab5'], encre: '#0b5a48' },
  camera: { tour, hauteur, distance: 7.4, decalage: innerWidth > 760 ? 0.17 : 0 },
  description: 'Un vase en porcelaine fait de cubes',
});
let tour = 20,
  hauteur = 16;
const s = scene('#scene', page(), { types, choc: false, inclinaison: false, fond: { nombre: 18, croix: false, vitesse: 0.5 } });

function compter() {
  const casses = etats.filter(e => e === 'casse').length,
    dores = etats.filter(e => e === 'or').length;
  $('compte').textContent = casses
    ? `${casses} ${casses > 1 ? 'morceaux' : 'morceau'} à terre`
    : dores
      ? `Réparé : ${dores} ${dores > 1 ? 'morceaux dorés' : 'morceau doré'}`
      : 'Le vase est intact';
  $('reparer').disabled = !casses;
}
function changer() {
  s.montrer(page());
  compter();
}
/** Casse le morceau touché et ses voisins les plus proches. */
function casser(i) {
  const [x, y, z] = PLACES[i].p;
  PLACES.forEach(({ p }, k) => {
    if (Math.hypot(p[0] - x, p[1] - y, p[2] - z) < TAILLE * 1.5) etats[k] = 'casse';
  });
  changer();
}

const zone = $('scene');
let geste = null;
zone.onpointerdown = e => {
  geste = { x: e.clientX, y: e.clientY, tour, hauteur, bouge: false };
  zone.setPointerCapture(e.pointerId);
};
zone.onpointermove = e => {
  if (!geste) return;
  const dx = e.clientX - geste.x,
    dy = e.clientY - geste.y;
  geste.bouge ||= Math.hypot(dx, dy) > 6;
  if (!geste.bouge) return;
  zone.classList.add('tourne');
  tourner(geste.tour - dx * 0.4, geste.hauteur + dy * 0.25);
};
zone.onpointerup = e => {
  if (geste && !geste.bouge) {
    const r = zone.getBoundingClientRect(),
      { i } = s.toucher(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    if (i >= 0 && etats[i] !== 'casse') casser(i);
  }
  geste = null;
  zone.classList.remove('tourne');
};
function tourner(t, h) {
  tour = t;
  hauteur = Math.min(60, Math.max(-4, h));
  s.regarder({ tour, hauteur });
}
zone.onkeydown = e => {
  const [t, h] = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key] ?? [];
  if (t != null) tourner(tour + t, hauteur + h);
  else if (e.key === 'Enter') {
    const entiers = etats.flatMap((etat, i) => (etat === 'casse' ? [] : [i]));
    if (entiers.length) casser(entiers[Math.floor(Math.random() * entiers.length)]);
  } else return;
  e.preventDefault();
};
$('reparer').onclick = () => {
  etats.forEach((e, i) => e === 'casse' && (etats[i] = 'or'));
  changer();
};
$('neuf').onclick = () => {
  etats.fill('entier');
  changer();
};
compter();
