/** Les cases vides du type « cases » : une case en fil de fer par jour prévu. `K` : la page de type « cases ». */
import * as THREE from 'three';
import type { Etape } from '../moteur/Monde';

export function creerCadres(scene: THREE.Scene, K: Etape | undefined) {
  const v: any[] = [],
    e = 0.011,
    h = (K?.page.pas ?? 0.665) / 2 - 0.012,
    b = new THREE.BoxGeometry(1, 1, 1),
    P0 = b.attributes.position,
    ix = b.index!.array;
  if (K)
    K.page.groupes.forEach((G, g) => {
      for (let k = 0; k < G.prevus; k++) {
        const x = K.repere.x(k),
          y = K.repere.y(g, k);
        for (const [a, c] of [
          [-h, -h],
          [-h, h],
          [h, -h],
          [h, h],
        ])
          for (const [dx, dy, dz, sx, sy, sz] of [
            [0, a, c, h + e, e, e],
            [a, 0, c, e, h + e, e],
            [a, c, 0, e, e, h + e],
          ])
            for (const i of ix) v.push(x + dx + P0.getX(i) * 2 * sx, y + dy + P0.getY(i) * 2 * sy, dz + P0.getZ(i) * 2 * sz);
      }
    });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, color: '#cfe3ff' }));
  m.renderOrder = 1;
  m.visible = false;
  scene.add(m);
  return m;
}
