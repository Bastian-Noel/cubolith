/** Les cubes de glace : un seul dessin instancié. Un cube fissuré envoie aussi ses trois coins. */
import * as THREE from 'three';
import { out3, seg } from '../outils/maths';
import { Q, V, type Cassure } from '../scene/etat';
import { shaderCubes } from './shaderMateriaux';
import type { Monde } from '../moteur/Monde';

const COINS = 3;
/** Quatre nombres par morceau : place et taille, rotation, centre et numéro de coin, demi-tailles, cassure, états, matière, couleur, matériau. */
const ATTRIBUTS = ['aT', 'aQ', 'aC', 'aH', 'aR', 'aM', 'aX', 'aK', 'aZ'];
interface Morceau {
  t: THREE.Vector3;
  q: THREE.Quaternion;
  c: THREE.Vector3;
  h: THREE.Vector3;
  d: number;
  i: number;
  id: number;
}

export class Glacons {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private geo = new THREE.InstancedBufferGeometry();
  private att: THREE.InstancedBufferAttribute[] = [];
  private pcs: Morceau[] = [];
  private ordre: Morceau[] = [];
  private tq = Q();
  /** nombre de matériaux dans le shader en place */ private habits = 0;

  constructor(
    private ctx: Monde,
    private casse: Cassure[],
  ) {
    const b = new THREE.BoxGeometry(1, 1, 1);
    this.geo.setAttribute('position', b.attributes.position);
    this.geo.setIndex(b.index);
    this.agrandir();
    this.mesh = new THREE.Mesh(this.geo, this.shader());
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    ctx.scene.add(this.mesh);
  }

  private shader(): THREE.ShaderMaterial {
    const { utilises, trouver } = this.ctx.registre.materiaux,
      { vert, frag } = shaderCubes(utilises.map(nom => trouver.call(this.ctx.registre.materiaux, nom)!));
    this.habits = utilises.length;
    return new THREE.ShaderMaterial({
      uniforms: this.ctx.U,
      defines: { ...this.ctx.fond.constantes },
      transparent: true,
      vertexShader: vert,
      fragmentShader: frag,
    });
  }

  /** Prévoit la place de tous les cubes (à rappeler quand leur nombre a grandi). */
  agrandir(): void {
    const max = this.ctx.cubes.length * (1 + COINS);
    this.geo.dispose(); // les anciens tampons quittent la carte graphique ; les nouveaux y vont à la prochaine image
    this.att = ATTRIBUTS.map(k => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      this.geo.setAttribute(k, a);
      return a;
    });
    while (this.pcs.length < max) this.pcs.push({ t: V(), q: Q(), c: V(), h: V(), d: 0, i: 0, id: 0 });
  }

  /** Envoie l'état des cubes à la carte graphique, du plus loin au plus proche. */
  ecrire(t: number): void {
    const { casse, pcs, ordre, tq } = this,
      { cubes, hasards: rnd } = this.ctx,
      reduit = this.ctx.reduit,
      cam = this.ctx.cam;
    if (this.habits !== this.ctx.registre.materiaux.utilises.length) {
      this.mesh.material.dispose(); // une page a demandé un matériau de plus
      this.mesh.material = this.shader();
    }
    let n = 0;
    for (let i = 0; i < cubes.length; i++) {
      const s = cubes[i],
        S = s.s.x;
      if (S < 0.004 || s.s.y < 0.004) continue;
      const sy = s.s.y / S,
        f = casse[i];
      let o = pcs[n++];
      o.i = i;
      o.id = 0;
      o.c.set(0, 0, 0);
      o.h.set(0.5, sy / 2, 0.5);
      o.q.copy(s.q);
      o.t.copy(s.p);
      if (s.brk > 0.001)
        for (let k = 0; k < COINS; k++) {
          o = pcs[n++];
          const c = f.coins[k],
            re = Math.min(1, f.rad[k] + 0.15),
            fly = out3(seg(s.brk, 0.12, 1));
          o.i = i;
          o.id = k + 1;
          o.h.set(re / 2, Math.min(re, sy) / 2, re / 2);
          o.c.set(c.x * (0.5 - o.h.x), c.y * (sy / 2 - o.h.y), c.z * (0.5 - o.h.z));
          o.t
            .copy(o.c)
            .addScaledVector(c, fly * (0.16 + f.push[k] * 0.4))
            .multiplyScalar(S)
            .applyQuaternion(s.q)
            .add(s.p);
          if (!reduit) o.t.y += Math.sin(t * 0.9 + i * 3 + k * 2) * 0.035 * fly * S;
          o.q.copy(s.q).multiply(tq.setFromAxisAngle(f.axis[k], fly * (0.35 + f.push[k] * 1.1)));
        }
    }
    ordre.length = n;
    for (let k = 0; k < n; k++) {
      ordre[k] = pcs[k];
      pcs[k].d = pcs[k].t.distanceToSquared(cam.position);
    }
    ordre.sort((a, b) => b.d - a.d);
    const [T, qq, c, h, r, m, x, K, Z] = this.att;
    ordre.forEach((o, k) => {
      const s = cubes[o.i],
        S = s.s.x,
        sy = s.s.y / S,
        f = casse[o.i],
        l = Math.min(1, sy * 1.1);
      T.setXYZW(k, o.t.x, o.t.y, o.t.z, S);
      qq.setXYZW(k, o.q.x, o.q.y, o.q.z, o.q.w);
      c.setXYZW(k, o.c.x, o.c.y, o.c.z, o.id);
      h.setXYZW(k, o.h.x, o.h.y, o.h.z, rnd[o.i].d);
      r.setXYZW(k, f.rad[0], f.rad[1], f.rad[2], f.rad[3] * l * (1 - s.melt * 0.6));
      m.setXYZW(k, s.brk > 0.001 ? s.brk : 0, s.hot, s.raw, s.pale);
      x.setXYZW(k, sy, f.code, s.melt, s.tin);
      K.setXYZW(k, s.cr, s.cg, s.cb, s.ca);
      Z.setXYZW(k, s.mat, s.mat2, s.mix, 0);
    });
    for (const a of this.att) a.needsUpdate = true;
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
  }
}
