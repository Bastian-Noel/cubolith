// Le survol d'un champ de lames : le jour trouvé est bien la première lame sur le rayon, hauteur comprise.
import * as THREE from 'three';
import { charger, ok } from './outils.mjs';

const { creerLames } = await charger('lames', ["export { creerLames } from './objets/Lames'"]);

// 64 ans de jours, des hauteurs très différentes d'une lame à l'autre
const NJ = 23376,
  valeurs = Array.from({ length: NJ }, (_, i) => Math.sin(i * 12.9898) * Math.cos(i * 0.017)),
  lames = creerLames({ scene: new THREE.Scene(), U: { uTime: { value: 1.7 } }, ondes: [] }, { valeurs });

/* La réponse exacte : on essaie toutes les lames, une par une (mesures de lames.vert.glsl). */
const boites = lames.jours.map(([c, r, v]) => {
  const x = (c - 182.5) * 0.0505,
    z = (r - 32) * 0.158,
    y = Math.sin(x * 0.7 + 1.7 * 0.6) * 0.04,
    h = 0.05 + Math.abs(v) ** 0.8 * 1.9;
  return new THREE.Box3(new THREE.Vector3(x - 0.0215, y, z - 0.0625), new THREE.Vector3(x + 0.0215, y + h, z + 0.0625));
});
function reponseExacte(rayon) {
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
      const attendu = reponseExacte(rayons.ray);
      if (attendu < 0) continue; // entre deux lames : la case entière répond, c'est voulu
      essais++;
      if (lames.viser(rayons.ray) !== attendu) faux++;
    }
}
ok('survol des lames : la lame visée est la première sur le rayon', essais > 200 && !faux, `${essais} essais, ${faux} faux`);

rayons.ray.set(new THREE.Vector3(0, 6, 14), new THREE.Vector3(0, 1, 0));
ok('survol des lames : rien dans le ciel', lames.viser(rayons.ray) === -1);
