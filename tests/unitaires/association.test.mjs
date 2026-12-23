// l'association automatique (src/animation/Association.ts) et les réglages de transition (Transition.ts), sans navigateur.
import * as THREE from 'three';
import { associer, hongrois, lireTransition } from '../../dist/cubolith.js';
import { ok } from './outils.mjs';
const cube = (x, y, z, g, present = true, berg = 0) => ({
  p: new THREE.Vector3(x, y, z),
  q: new THREE.Quaternion(),
  s: new THREE.Vector3(present ? 1 : 0, present ? 1 : 0, present ? 1 : 0),
  hot: 0,
  brk: 0,
  raw: 0,
  melt: 0,
  pale: 0,
  berg,
  tin: 0,
  cr: 0,
  cg: 0,
  cb: 0,
  ca: 0,
  cell: 0,
  g,
});
let graine = 7;
const hasard = () => (graine = (graine * 1664525 + 1013904223) >>> 0) / 4294967296;
const permutation = (slot, N) => slot.length === N && new Set(slot).size === N && slot.every(k => k >= 0 && k < N);
const dist = (a, b) => a.p.distanceTo(b.p);

// 1) l'affectation de coût minimal : on la compare à la recherche exhaustive
function exhaustif(c, n, m) {
  let meilleur = Infinity;
  const pris = Array(m).fill(false);
  const rec = (i, s) => {
    if (s >= meilleur) return;
    if (i === n) {
      meilleur = s;
      return;
    }
    for (let j = 0; j < m; j++)
      if (!pris[j]) {
        pris[j] = true;
        rec(i + 1, s + c[i * m + j]);
        pris[j] = false;
      }
  };
  rec(0, 0);
  return meilleur;
}
{
  let faux = 0;
  for (let t = 0; t < 40; t++) {
    const n = 2 + Math.floor(hasard() * 5),
      m = n + Math.floor(hasard() * 3),
      c = new Float64Array(n * m).map(() => hasard() * 10);
    const rep = hongrois(c, n, m);
    let s = 0;
    for (let i = 0; i < n; i++) s += c[i * m + rep[i]];
    if (new Set(rep).size !== n || Math.abs(s - exhaustif(c, n, m)) > 1e-9) faux++;
  }
  ok('hongrois : le coût est minimal (40 tirages comparés à la recherche exhaustive)', faux === 0, faux + ' faux');
}

// 2) une association est toujours une permutation, quelles que soient les présences
{
  let faux = 0;
  for (let t = 0; t < 60; t++) {
    const N = 30,
      A = [],
      B = [];
    for (let i = 0; i < N; i++) {
      A.push(cube(hasard() * 8, hasard() * 8, hasard() * 8, hasard() < 0.5 ? 'a' : 'b', hasard() < 0.7));
      B.push(cube(hasard() * 8, hasard() * 8, hasard() * 8, hasard() < 0.5 ? 'a' : 'b', hasard() < 0.6));
    }
    if (!permutation(associer(A, B).slot, N)) faux++;
  }
  ok('associer rend toujours une permutation (60 tirages, présences et groupes variés)', faux === 0, faux + ' faux');
}

// 3) en 2D, des trajets droits de somme minimale ne se croisent pas
{
  const ccw = (a, b, c) => (c.p.y - a.p.y) * (b.p.x - a.p.x) > (b.p.y - a.p.y) * (c.p.x - a.p.x),
    croise = (a, b, c, d) => ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  let croisements = 0,
    tousMieux = true;
  for (let t = 0; t < 20; t++) {
    const N = 14,
      A = [],
      B = [];
    for (let i = 0; i < N; i++) {
      A.push(cube(hasard() * 10, hasard() * 10, 0, ''));
      B.push(cube(hasard() * 10, hasard() * 10, 0, ''));
    }
    const { slot } = associer(A, B);
    for (let i = 0; i < N; i++) for (let k = i + 1; k < N; k++) if (croise(A[i], B[slot[i]], A[k], B[slot[k]])) croisements++;
    const total = s => A.reduce((x, a, i) => x + dist(a, B[s[i]]), 0);
    if (total(slot) > total([...Array(N).keys()]) + 1e-9) tousMieux = false;
  }
  ok('2D : aucun croisement de trajets (20 tirages de 14 cubes)', croisements === 0, croisements + ' croisements');
  ok('2D : jamais plus long que « le cube k va à la place k »', tousMieux);
}

// 4) les groupes : un cube ne va que vers un groupe du même nom, tant qu'il y en a
{
  const A = [cube(0, 0, 0, 'x'), cube(1, 0, 0, 'x'), cube(9, 0, 0, 'y'), cube(10, 0, 0, 'y')],
    B = [cube(9.5, 0, 0, 'x'), cube(10.5, 0, 0, 'x'), cube(0.5, 0, 0, 'y'), cube(1.5, 0, 0, 'y')];
  const { slot, paires } = associer(A, B);
  ok(
    "groupes : « x » reste avec « x » même s'il est plus loin",
    slot[0] < 2 && slot[1] < 2 && slot[2] >= 2 && slot[3] >= 2 && paires === 4,
    JSON.stringify(slot),
  );
}
{
  const A = [cube(0, 0, 0, 'x'), cube(1, 0, 0, 'x')],
    B = [cube(5, 0, 0, 'zzz'), cube(6, 0, 0, 'zzz')];
  const { slot } = associer(A, B);
  ok(
    "groupes de noms différents : les restes s'apparient entre groupes, par distance",
    permutation(slot, 2) && slot[0] === 0 && slot[1] === 1,
    JSON.stringify(slot),
  );
}

// 4 bis) naissances et disparitions
{
  const A = [cube(0, 0, 0, 'g'), cube(1, 0, 0, 'g'), cube(0, 0, 0, 'g', false), cube(0, 0, 0, 'g', false)],
    B = [cube(0, 0, 0, 'g'), cube(1, 0, 0, 'g'), cube(2, 0, 0, 'g'), cube(3, 0, 0, 'g')];
  const { slot, paires } = associer(A, B);
  ok(
    'naissances : 2 cubes présents, 4 places : 2 paires, les 2 places en trop reçoivent les cubes absents',
    paires === 2 && permutation(slot, 4) && slot[2] >= 2 && slot[3] >= 2,
    JSON.stringify(slot),
  );
}
{
  const A = [cube(0, 0, 0, 'g'), cube(1, 0, 0, 'g'), cube(2, 0, 0, 'g'), cube(3, 0, 0, 'g')],
    B = [cube(0, 0, 0, 'g'), cube(1, 0, 0, 'g'), cube(0, 0, 0, 'g', false), cube(0, 0, 0, 'g', false)];
  const { slot, paires } = associer(A, B);
  ok(
    'disparitions : 4 cubes, 2 places : 2 paires, les 2 cubes en trop vont vers des places absentes',
    paires === 2 && permutation(slot, 4) && slot[0] === 0 && slot[1] === 1,
    JSON.stringify(slot),
  );
}
{
  const A = [cube(0, 0, 0, '', true, 1), cube(1, 0, 0, '', true, 1)],
    B = [cube(0, 0, 0, ''), cube(1, 0, 0, '')];
  const { slot, paires } = associer(A, B);
  ok("la banquise n'est pas associée (elle porte son propre mouvement)", paires === 0 && permutation(slot, 2));
}
try {
  associer([cube(0, 0, 0)], [cube(0, 0, 0), cube(1, 0, 0)]);
  ok('tailles différentes : erreur claire', false);
} catch (e) {
  ok('tailles différentes : erreur claire', /1 cubes d'un côté, 2 places/.test(e.message), e.message);
}

// 5) l'appariement rapide (très grands groupes) reste une permutation, sans croisement des rangs
{
  const N = 40,
    A = [],
    B = [];
  for (let i = 0; i < N; i++) {
    A.push(cube(hasard() * 6, hasard() * 6, hasard() * 6, 'g'));
    B.push(cube(hasard() * 6, hasard() * 6, hasard() * 6, 'g'));
  }
  const { slot } = associer(A, B, { maxExact: 10 });
  ok('appariement rapide (au-delà de maxExact) : une permutation', permutation(slot, N));
}
// et il tient pour 2000 cubes en quelques dizaines de ms
{
  const N = 2000,
    A = [],
    B = [];
  for (let i = 0; i < N; i++) {
    A.push(cube(hasard() * 20, hasard() * 20, hasard() * 20, 'g'));
    B.push(cube(hasard() * 20, hasard() * 20, hasard() * 20, 'g'));
  }
  const t0 = performance.now(),
    { slot } = associer(A, B);
  const ms = performance.now() - t0;
  ok("2000 cubes : une permutation en moins d'une demi-seconde", permutation(slot, N) && ms < 500, ms.toFixed(0) + ' ms');
}
{
  const N = 150,
    A = [],
    B = [];
  for (let i = 0; i < N; i++) {
    A.push(cube(hasard() * 10, hasard() * 10, hasard() * 10, 'g'));
    B.push(cube(hasard() * 10, hasard() * 10, hasard() * 10, 'g'));
  }
  const t0 = performance.now();
  for (let k = 0; k < 20; k++) associer(A, B);
  const ms = (performance.now() - t0) / 20;
  ok('150 cubes : moins de 10 ms par association', ms < 10, ms.toFixed(2) + ' ms');
}

// 6) transitions
const X = (bosse, A, B, e = 0.5) => ({
  u: 0.5,
  k: 0.5,
  e,
  bosse,
  i: 0,
  n: 10,
  A,
  B,
  r: { a: 0.5, b: 0.5, c: 0.5, d: 0.5, axis: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion() },
  t: 0,
  tv: new THREE.Vector3(),
  tq: new THREE.Quaternion(),
});
{
  const t = lireTransition({ chemin: 'arc', hauteur: 2 }),
    c0 = cube(0, 0, 0, 'g'),
    A = cube(0, 0, 0, 'g'),
    B = cube(1, 0, 0, 'g');
  t.effets[0](c0, X(0, A, B));
  const bas = c0.p.y;
  t.effets[0](c0, X(1, A, B));
  ok('chemin « arc » : rien au départ, la hauteur au milieu', bas === 0 && Math.abs(c0.p.y - 2) < 1e-9, c0.p.y);
}
{
  const t = lireTransition({ chemin: 'chute', hauteur: 1 }),
    c = cube(0, 0, 0, 'g'),
    A = cube(0, 0, 0, 'g'),
    B = cube(0, 0, 0, 'g');
  t.effets[0](c, X(0, A, B, 0));
  const a = c.p.y;
  t.effets[0](c, X(0, A, B, 1));
  ok("chemin « chute » : zéro au départ et à l'arrivée", a === 0 && c.p.y === 0);
}
{
  const t = lireTransition({ entree: 'envol', sortie: 'dissoudre' }),
    A = cube(0, 0, 0, 'g', false),
    B = cube(0, 0, 0, 'g'),
    nu = cube(0, 0, 0, 'g'),
    s0 = nu.p.y;
  t.effets.forEach(f => f(nu, X(1, A, B)));
  const monte = nu.p.y > s0,
    taille = nu.s.x === 1;
  const sort = cube(0, 0, 0, 'g');
  t.effets.forEach(f => f(sort, X(1, cube(0, 0, 0, 'g'), cube(0, 0, 0, 'g', false))));
  ok(
    'entree : seulement pour un cube absent avant ; sortie : seulement pour un cube absent après',
    monte && taille && sort.s.x < 1 && sort.p.y === 0,
    `monte=${monte} sortie.s=${sort.s.x.toFixed(2)}`,
  );
}
{
  const t = lireTransition({ groupes: { perdus: { chemin: 'arc', hauteur: 3 } } }),
    c1 = cube(0, 0, 0, 'perdus'),
    c2 = cube(0, 0, 0, 'autre');
  t.effets.forEach(f => f(c1, X(1, cube(0, 0, 0, 'perdus'), cube(0, 0, 0, 'perdus'))));
  t.effets.forEach(f => f(c2, X(1, cube(0, 0, 0, 'autre'), cube(0, 0, 0, 'autre'))));
  ok('un réglage de groupe ne touche que ce groupe', Math.abs(c1.p.y - 3) < 1e-9 && c2.p.y === 0);
}
{
  const t = lireTransition({ decalage: 0.6, ordre: 'ordre' }),
    r = {};
  const A = cube(0, 0, 0, 'g'),
    B = cube(0, 0, 0, 'g');
  ok(
    "décalage : le départ est étalé selon `st` (0,6) et l'ordre",
    t.st === 0.6 && Math.abs(t.retardEffet(5, A, B, r, 11, 0.3) - (0.5 * 0.6) / 0.6) < 1e-9,
    String(t.retardEffet(5, A, B, r, 11, 0.3)),
  );
}
{
  const t = lireTransition({ decalage: 0.5, groupes: { lent: { decalage: 0.8, ordre: 'hasard' } } }),
    A = cube(0, 0, 0, 'lent'),
    B = cube(0, 0, 0, 'lent'),
    r = { a: 1 };
  ok(
    "décalage par groupe : l'étalement de la page devient le plus grand, et un groupe peut aller plus loin",
    t.st === 0.8 &&
      Math.abs(t.retardEffet(0, A, B, r, 10, 0.2) - 1) < 1e-9 &&
      Math.abs(t.retardEffet(0, cube(0, 0, 0, 'g'), cube(0, 0, 0, 'g'), r, 10, 0.5) - (0.5 * 0.5) / 0.8) < 1e-9,
    String(t.retardEffet(0, A, B, r, 10, 0.2)),
  );
}
{
  const t = lireTransition({ chemin: 'arc' });
  ok("sans décalage ni ordre : les départs restent ceux d'origine", t.retardEffet === null && t.st === undefined);
}
{
  const t = lireTransition(null);
  ok('sans transition : rien du tout', t.effets.length === 0 && t.retardEffet === null && t.st === undefined);
}
for (const [nom, spec, re] of [
  ['décalage hors limites', { decalage: 1.2 }, /entre 0 et 0,9/],
  ['chemin inconnu', { chemin: 'zigzag' }, /chemin « zigzag » inconnu/],
  ['ordre inconnu', { ordre: 'diagonale' }, /ordre « diagonale » inconnu/],
  ['décalage de groupe hors limites', { groupes: { a: { decalage: -1 } } }, /groupes\.a\.decalage/],
]) {
  try {
    const t = lireTransition(spec);
    t.retardEffet && 0;
    ok('erreur claire : ' + nom, false);
  } catch (e) {
    ok('erreur claire : ' + nom, re.test(e.message), e.message);
  }
}
{
  const t = lireTransition({ ordre: 'centre' }),
    A = cube(0, 0, 0, 'g'),
    B = cube(9, 0, 0, 'g');
  ok(
    'ordre « centre » : un cube au centre part tout de suite, au bord en dernier',
    t.retardEffet(0, A, A, {}, 1, 0) === 0 && t.retardEffet(0, B, B, {}, 1, 0) === 1,
  );
}
