// Les calculs internes : groupes, parts, texte, évitement, transition, shaders, fond.
import { createHash } from 'node:crypto';
import { charger, message, ok } from './outils.mjs';

const L = await charger('interieur', [
  "export * from './dispositions/groupes'",
  "export { repartir } from './dispositions/types/anneau'",
  "export { cubesDuMot } from './dispositions/types/texte'",
  "export { eviter } from './animation/eviter'",
  "export { lireTransition } from './animation/Transition'",
  "export { shaderCubes } from './rendu/shaderMateriaux'",
  "export { MATERIAUX, CatalogueMateriaux } from './materiaux/Materiaux'",
  "export { SHADERS } from './rendu/shaders'",
  "export { lireFond } from './fond/reglages'",
]);

// parts
const parts = L.repartir([30, 50, 20], 60);
ok('repartir : la somme est exacte', parts.join() === '18,30,12', parts.join());
let faux = 0;
for (let k = 1; k < 200; k++) {
  const v = [((k * 7) % 13) + 1, ((k * 5) % 11) + 1, ((k * 3) % 17) + 1];
  if (L.repartir(v, 40).reduce((a, b) => a + b) !== 40) faux++;
}
ok('repartir : somme exacte sur 199 tirages', !faux, faux + ' faux');

// groupes
ok(
  'rang et total sur plusieurs plages',
  L.total([
    [0, 4],
    [10, 13],
  ]) === 7 &&
    L.rang(
      [
        [0, 4],
        [10, 13],
      ],
      11,
    ) === 5,
  `${L.total([
    [0, 4],
    [10, 13],
  ])} ${L.rang(
    [
      [0, 4],
      [10, 13],
    ],
    11,
  )}`,
);

// texte
const mot = L.cubesDuMot('17');
ok(
  'texte : « 17 » donne des cubes, sans doublon',
  mot.cases.length > 10 && new Set(mot.cases.map(c => c.slice(0, 2).join())).size === mot.cases.length,
  mot.cases.length + ' cubes',
);
ok(
  'texte : une lettre inconnue est signalée',
  message(() => L.cubesDuMot('漢')) !== "pas d'erreur",
  message(() => L.cubesDuMot('漢')).slice(0, 80),
);

// évitement : deux cubes qui se croisent de face
const face = {
  n: 2,
  rayon: () => 0.6,
  place(i, u, q) {
    q[0] = (i ? 1 : -1) * (3 - 6 * u);
    q[1] = q[2] = 0;
    q[3] = Math.sin(Math.PI * u);
  },
};
const E = L.eviter(face);
let proche = Infinity;
for (let u = 0; u <= 1; u += 0.02) {
  const a = [],
    b = [];
  face.place(0, u, a);
  face.place(1, u, b);
  proche = Math.min(proche, Math.hypot(...[0, 1, 2].map(d => a[d] + E[d] * a[3] - b[d] - E[3 + d] * b[3])));
}
ok('éviter : deux cubes de face se contournent', proche > 0.9, proche.toFixed(2));
ok('éviter : même résultat à chaque calcul', E.join() === L.eviter(face).join());
ok(
  'éviter : rien à faire, aucun écart',
  L.eviter({
    n: 2,
    rayon: () => 0.5,
    place(i, u, q) {
      q[0] = i * 5;
      q[1] = q[2] = 0;
      q[3] = 1;
    },
  }).every(x => x === 0),
);

// transition
ok(
  'transition : force 1 sans réglage, 0 avec « eviter »',
  L.lireTransition(null).force === 1 &&
    L.lireTransition({ eviter: true }).force === 0 &&
    L.lireTransition({ eviter: true, force: 0.5 }).force === 0.5,
);
ok('transition : force hors bornes refusée', /force/.test(message(() => L.lireTransition({ force: 3 }))));

// le shader de la glace, compacté : tout changement involontaire se voit ici
const empreinte = t => createHash('sha256').update(t.replace(/\s+/g, '')).digest('hex').slice(0, 16);
const sans = L.shaderCubes([]);
ok('sans matériau, le shader de la glace est rendu tel quel', sans === L.SHADERS.cube);
ok('et il n’a pas changé', empreinte(sans.vert + sans.frag) === '04c534f6aae7a7a5', empreinte(sans.vert + sans.frag));
const avec = L.shaderCubes(Object.values(L.MATERIAUX));
ok(
  'avec tous les matériaux, le shader se construit',
  /matiere13/.test(avec.frag) && /aZ/.test(avec.vert),
  Object.keys(L.MATERIAUX).length + ' matériaux',
);
const cat = new L.CatalogueMateriaux();
ok(
  'catalogue : un numéro par matériau, la glace vaut 0',
  cat.numero('glace') === 0 && cat.numero('or') === 1 && cat.numero('bois') === 2 && cat.numero('or') === 1,
);
ok(
  'catalogue : une faute de frappe est corrigée',
  /bois/.test(message(() => cat.numero('boi'))),
  message(() => cat.numero('boi')),
);

// fond
ok(
  'fond : sans réglage, aucune constante (le fond d’origine)',
  !Object.keys(L.lireFond(undefined).constantes).length && L.lireFond(undefined).courbes,
);
const points = L.lireFond({ motif: 'points', nombre: 50, vitesse: 0 }).constantes;
ok(
  'fond : un motif et ses réglages deviennent des constantes',
  points.FOND_MOTIF === '(points(p,h,px))' && points.FOND_NOMBRE === '50.' && points.FOND_VITESSE === '0.',
  JSON.stringify(points),
);
ok(
  'fond : un motif à soi tient sur une ligne',
  L.lireFond({ motif: { glsl: 'fract(p.x\n *9.)' } }).constantes.FOND_MOTIF === '(fract(p.x *9.))',
);
ok(
  'fond : motif inconnu et nombre négatif refusés',
  /points/.test(message(() => L.lireFond({ motif: 'point' }))) && /positif/.test(message(() => L.lireFond({ epaisseur: -1 }))),
);
