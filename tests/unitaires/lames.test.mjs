// Le survol d'un champ de lames : le jour trouvé est bien la première lame sur le rayon, hauteur comprise.
import * as THREE from 'three';
import { charger, ok } from './outils.mjs';

const { creerLames } = await charger('lames', ["export { creerLames } from './objets/Lames'"]);

// 64 ans de jours, des hauteurs très différentes d'une lame à l'autre
const NJ = 23376,
  valeurs = Array.from({ length: NJ }, (_, i) => Math.sin(i * 12.9898) * Math.cos(i * 0.017)),
  lames = creerLames({ scene: new THREE.Scene(), U: { uTime: { value: 1.7 } }, ondes: [] }, { valeurs });

/* La réponse exacte : on essaie toutes les lames, une par une (mesures de lames.vert.glsl). */
const boite = (x, z, large, h) => {
  const y = Math.sin(x * 0.7 + 1.7 * 0.6) * 0.04;
  return new THREE.Box3(new THREE.Vector3(x - large / 2, y, z - 0.0625), new THREE.Vector3(x + large / 2, y + h, z + 0.0625));
};
const hauteur = v => 0.05 + Math.abs(v) ** 0.8 * 1.9,
  calendrier = lames.jours.map(([c, r, v]) => boite((c - 182.5) * 0.0505, (r - 32) * 0.158, 0.043, hauteur(v)));

// une fois triés : dans chaque rangée, les jours chauds du plus chaud au moins chaud ; les autres n'ont plus de lame
const tries = [],
  rangees = Map.groupBy(
    lames.jours.map(([, r, v], i) => ({ i, r, v })).filter(({ v }) => v < 0),
    ({ r }) => r,
  );
for (const [r, chauds] of rangees)
  chauds
    .sort((a, b) => a.v - b.v)
    .forEach(({ i, v }, k) => (tries[i] = boite(k * 0.145 - 8.8, (r - 32) * 0.158, 0.1161, hauteur(v) * 0.72)));

function reponseExacte(boites, rayon) {
  const point = new THREE.Vector3();
  let jour = -1,
    distance = Infinity;
  boites.forEach((boite, i) => {
    if (!rayon.intersectBox(boite, point)) return;
    const d = point.distanceTo(rayon.origin);
    if (d < distance) ((distance = d), (jour = i));
  });
  return jour;
}

const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100),
  rayons = new THREE.Raycaster();
for (const [nom, tri, boites] of [
  ['calendrier', 0, calendrier],
  ['triées', 1, tries],
]) {
  lames.FU.uTri.value = tri;
  let essais = 0,
    faux = 0;
  for (const tour of [-20, 0, 10, 35]) {
    const angle = (tour * Math.PI) / 180;
    camera.position.set(Math.sin(angle) * 13.6, 6.7, Math.cos(angle) * 13.6);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    for (let x = -0.9; x <= 0.9; x += 0.15)
      for (let y = -0.6; y <= 0.6; y += 0.12) {
        rayons.setFromCamera(new THREE.Vector2(x, y), camera);
        const attendu = reponseExacte(boites, rayons.ray);
        if (attendu < 0) continue; // entre deux lames : la case entière répond, c'est voulu
        essais++;
        if (lames.viser(rayons.ray) !== attendu) faux++;
      }
  }
  ok(`survol des lames (${nom}) : la lame visée est la première sur le rayon`, essais > 200 && !faux, `${essais} essais, ${faux} faux`);
}
lames.FU.uTri.value = 0.5;
ok('survol des lames : rien pendant que les lames se rangent', lames.viser(rayons.ray) === -1);
lames.FU.uTri.value = 0;

rayons.ray.set(new THREE.Vector3(0, 6, 14), new THREE.Vector3(0, 1, 0));
ok('survol des lames : rien dans le ciel', lames.viser(rayons.ray) === -1);
