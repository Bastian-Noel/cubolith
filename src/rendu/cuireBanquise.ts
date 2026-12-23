/** La banquise est un seul bloc, découpé d'avance en 52 morceaux (un par jour de gel) : on le « cuit » dans deux textures 3D.
 *  Rend la place de chaque morceau (les 12 derniers sont les « perdus »). */
import * as THREE from 'three';
import { clamp, rng } from '../outils/maths';
import { V, Q } from '../scene/etat';
import type { Uniformes } from './uniformes';

export function cuireBanquise(U: Uniformes, LOST: number): THREE.Vector3[] {
  const X = 100,
    Y = 52,
    Z = 72,
    H = U.uBB.value,
    g = rng(4),
    vox = new Float32Array(X * Y * Z);
  const q = (x, y, z, o) => o.set(((x + 0.5) / X) * 2 * H.x - H.x, ((y + 0.5) / Y) * 2 * H.y - H.y, ((z + 0.5) / Z) * 2 * H.z - H.z),
    p = V(),
    a = V();
  const sm = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  const B = [
    [0, -0.35, 0, 3.7, 0.55, 2.35, 0, 0, 0],
    [-1.7, 0.75, -0.7, 1.05, 1.15, 0.95, 0.2, 0.5, 0.25],
    [-0.5, 0.45, -1.1, 0.9, 0.85, 0.8, -0.3, 1, 0.1],
    [1.35, 0.35, -0.8, 1, 0.75, 0.85, 0.25, 0.3, -0.3],
    [2.6, 0.05, 0.3, 0.75, 0.5, 0.8, -0.2, 0.8, 0.2],
    [-2.9, 0.05, 0.5, 0.7, 0.5, 0.9, 0.1, 0.4, -0.25],
    [0.2, -1.35, -0.2, 2.1, 0.9, 1.3, 0.2, 0.3, 0.15],
    [-1.2, -1.2, 0.3, 1.3, 0.8, 1, -0.2, 0.7, 0.2],
  ].map(b => ({
    c: V(b[0], b[1], b[2]),
    h: V(b[3], b[4], b[5]),
    q: Q()
      .setFromEuler(new THREE.Euler(b[6], b[7], b[8]))
      .invert(),
  }));
  const CUT = Array.from({ length: 16 }, () => {
    const n = V(g() - 0.5, (g() - 0.4) * 0.9, g() - 0.5).normalize();
    return [n, Math.abs(n.x) * 3.3 + Math.abs(n.y) * 1.45 + Math.abs(n.z) * 2.1 - g() * 0.45];
  });
  const f = p => {
    let d = 9;
    for (const b of B) {
      a.copy(p).sub(b.c).applyQuaternion(b.q);
      const x = Math.abs(a.x) - b.h.x + 0.12,
        y = Math.abs(a.y) - b.h.y + 0.12,
        z = Math.abs(a.z) - b.h.z + 0.12;
      d = sm(d, Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - 0.12, 0.22);
    }
    for (const [n, o] of CUT) d = Math.max(d, p.dot(n) - (o as number));
    return d;
  };
  const inside: any[] = [];
  let i = 0;
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++, i++) {
        vox[i] = f(q(x, y, z, p));
        if (vox[i] < -0.05 && (x + y * 3 + z * 7) % 5 === 0) inside.push(p.clone());
      }
  let S = Array.from({ length: 52 }, () => inside[Math.floor(g() * inside.length)].clone());
  for (let k = 0; k < 7; k++) {
    const sum = S.map(() => V()),
      c = S.map(() => 0);
    for (let j = k % 3; j < inside.length; j += 3) {
      let b = 0,
        bd = 1e9;
      for (let s = 0; s < 52; s++) {
        const d = inside[j].distanceToSquared(S[s]);
        if (d < bd) ((bd = d), (b = s));
      }
      sum[b].add(inside[j]);
      c[b]++;
    }
    S = S.map((s, n) => (c[n] ? sum[n].divideScalar(c[n]) : s));
  }
  const coin = V(1.2, 3.2, 4.2);
  S.sort((a, b) => b.distanceTo(coin) - a.distanceTo(coin)); // les 12 derniers : les plus visibles
  const rg = new Uint16Array(X * Y * Z * 4),
    id = new Uint8Array(X * Y * Z),
    hf = THREE.DataUtils.toHalfFloat,
    sx = S.map(s => s.x),
    sy = S.map(s => s.y),
    sz = S.map(s => s.z);
  i = 0;
  const D = S.map(s => S.map(o => 2 * Math.max(0.001, s.distanceTo(o)))),
    dd = new Float32Array(52);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++, i++) {
        let b = 0,
          e = 0.9,
          l = -0.9;
        if (vox[i] < 0.35) {
          q(x, y, z, p);
          let bd = 1e9;
          for (let s = 0; s < 52; s++) {
            const u = p.x - sx[s],
              v = p.y - sy[s],
              w = p.z - sz[s],
              d = (dd[s] = u * u + v * v + w * w);
            if (d < bd) ((bd = d), (b = s));
          }
          for (let s = 0; s < 52; s++)
            if (s !== b) {
              const m = (dd[s] - bd) / D[b][s];
              if (m < e) e = m;
            }
          let k1 = 0,
            k2 = LOST;
          for (let s = 1; s < LOST; s++) if (dd[s] < dd[k1]) k1 = s;
          for (let s = LOST + 1; s < 52; s++) if (dd[s] < dd[k2]) k2 = s;
          l = clamp((dd[k1] - dd[k2]) / D[k1][k2], -0.9, 0.9);
        }
        rg[i * 4] = hf(vox[i]);
        rg[i * 4 + 1] = hf(e);
        rg[i * 4 + 2] = hf(l);
        id[i] = b;
      }
  const T = (d, f, t, l) => {
    const x = new THREE.Data3DTexture(d, X, Y, Z);
    x.format = f;
    x.type = t;
    x.minFilter = x.magFilter = l;
    x.unpackAlignment = 1;
    x.needsUpdate = true;
    return x;
  };
  U.uBT.value = T(rg, THREE.RGBAFormat, THREE.HalfFloatType, THREE.LinearFilter);
  U.uBI.value = T(id, THREE.RedFormat, THREE.UnsignedByteType, THREE.NearestFilter);

  return S;
}
