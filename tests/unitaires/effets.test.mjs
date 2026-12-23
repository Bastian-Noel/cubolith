// le catalogue d'effets de passage (src/animation/Effets.ts), sans navigateur.
import * as THREE from 'three';
import { lireEffets, nomsEffets, registrerEffet } from '../../dist/cubolith.js';
import { ok } from './outils.mjs';
const cube = (x = 2, y = 0, z = 0) => ({
  p: new THREE.Vector3(x, y, z),
  q: new THREE.Quaternion(),
  s: new THREE.Vector3(1, 1, 1),
  hot: 0,
  brk: 0,
  raw: 0,
  melt: 0,
  pale: 0,
  berg: 0,
  tin: 0,
  cr: 0,
  cg: 0,
  cb: 0,
  ca: 0,
  cell: 0,
});
const X = (bosse, A = cube(), B = cube()) => ({
  u: 0.5,
  k: 0.5,
  e: 0.5,
  bosse,
  i: 3,
  n: 10,
  A,
  B,
  r: { a: 0.5, b: 0.5, c: 0.5, d: 0.5, axis: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion() },
  t: 0,
  tv: new THREE.Vector3(),
  tq: new THREE.Quaternion(),
});
const egaux = (a, b) =>
  a.p.distanceTo(b.p) < 1e-9 &&
  a.q.angleTo(b.q) < 1e-9 &&
  a.s.distanceTo(b.s) < 1e-9 &&
  a.brk === b.brk &&
  a.raw === b.raw &&
  a.pale === b.pale;

const noms = nomsEffets();
ok(
  'le catalogue contient les 9 effets',
  ['eclater', 'tourbillon', 'saut', 'dissoudre', 'envol', 'vague', 'ligne', 'hasard', 'ordre'].every(n => noms.includes(n)),
  noms.join(','),
);

// effets de mouvement : rien au départ ni à l'arrivée (bosse = 0), quelque chose au milieu (bosse = 1)
for (const nom of ['eclater', 'tourbillon', 'saut', 'dissoudre', 'envol']) {
  const { effets } = lireEffets(nom),
    f = effets[0];
  const a = cube(),
    b = cube();
  f(a, X(0));
  ok(`${nom} : sans effet au départ et à l'arrivée`, egaux(a, b));
  const c = cube();
  f(c, X(1));
  ok(`${nom} : agit au milieu du passage`, !egaux(c, b));
}
{
  const c = cube(2, 0, 0);
  lireEffets({ type: 'tourbillon', angle: Math.PI }).effets[0](c, X(1));
  ok('tourbillon : demi-tour autour du centre', Math.abs(c.p.x + 2) < 1e-9 && Math.abs(c.p.z) < 1e-9, c.p.toArray().join());
}
{
  const c = cube();
  lireEffets({ type: 'saut', hauteur: 3, hasard: 0 }).effets[0](c, X(1));
  ok('saut : monte de la hauteur demandée', Math.abs(c.p.y - 3) < 1e-9);
}
{
  const c = cube();
  lireEffets({ type: 'dissoudre' }).effets[0](c, X(1));
  ok('dissoudre : le cube rétrécit et givre', c.s.x < 0.2 && c.pale === 1, `${c.s.x} ${c.pale}`);
}

// effets de départ
{
  const r = lireEffets({ type: 'vague', centre: [0, 0, 0], rayon: 10 }).retardEffet,
    A = cube(3, 0, 4);
  ok('vague : un cube à 5 de distance, rayon 10 → 0,5', Math.abs(r(0, A, cube(), X(0).r, 10) - 0.5) < 1e-9);
}
{
  const r = lireEffets({ type: 'ligne', axe: 'x', de: -5, a: 5 }).retardEffet;
  ok(
    "ligne : au milieu de l'axe → 0,5 ; hors bornes → 0 ou 1",
    Math.abs(r(0, cube(0), cube(), X(0).r, 10) - 0.5) < 1e-9 &&
      r(0, cube(-9), cube(), X(0).r, 10) === 0 &&
      r(0, cube(9), cube(), X(0).r, 10) === 1,
  );
}
{
  ok('hasard : le hasard du cube', lireEffets('hasard').retardEffet(0, cube(), cube(), X(0).r, 10) === 0.5);
  ok('ordre : le numéro du cube', Math.abs(lireEffets('ordre').retardEffet(3, cube(), cube(), X(0).r, 10) - 3 / 9) < 1e-9);
}
{
  const A = cube();
  A.s.set(0, 0, 0);
  const B = cube(0, 0, 8);
  ok(
    "vague : un cube absent avant part selon sa place d'après",
    Math.abs(lireEffets({ type: 'vague', rayon: 16 }).retardEffet(0, A, B, X(0).r, 10) - 0.5) < 1e-9,
  );
}

// lecture des réglages
ok('rien : aucun effet', lireEffets(undefined).effets.length === 0 && lireEffets(null).retardEffet === null);
ok(
  '« fonte » et « regel » sont ignorés ici (ils sont propres aux 12 jours perdus)',
  lireEffets('fonte').effets.length === 0 && lireEffets('regel').effets.length === 0,
);
{
  const r = lireEffets(['vague', 'envol', { type: 'saut', hauteur: 2 }]);
  ok('une liste cumule : 2 effets de mouvement et un départ', r.effets.length === 2 && typeof r.retardEffet === 'function');
}
{
  let appele = 0;
  const r = lireEffets((c, x) => {
    appele++;
    c.hot = 1;
  });
  const c = cube();
  r.effets[0](c, X(1));
  ok('une fonction directe est un effet', appele === 1 && c.hot === 1);
}
registrerEffet('mien', ({ v = 7 } = {}) => c => {
  c.hot = v;
});
{
  const c = cube();
  lireEffets({ type: 'mien', v: 0.25 }).effets[0](c, X(1));
  ok('un effet ajouté par le site, avec ses réglages', c.hot === 0.25 && nomsEffets().includes('mien'));
}
try {
  lireEffets('tourbilon');
  ok('un nom inconnu est refusé', false);
} catch (e) {
  ok(
    'un nom inconnu est refusé, avec la liste des noms connus',
    /inconnu/.test(e.message) && e.message.includes('tourbillon'),
    e.message.slice(0, 80),
  );
}
try {
  lireEffets(42);
  ok('un réglage absurde est refusé', false);
} catch (e) {
  ok('un réglage absurde est refusé', /effet/.test(e.message), e.message);
}
try {
  registrerEffet('x', 3);
  ok("une fabrique qui n'est pas une fonction est refusée", false);
} catch (e) {
  ok("une fabrique qui n'est pas une fonction est refusée", /fonction/.test(e.message));
}
