/** Les valeurs partagées par tous les shaders (uniforms). */
import * as THREE from 'three';
import { rng } from '../outils/maths';
import { C, MER, V } from '../scene/etat';

/** Texture de bruit 3D, toujours la même. */
function bruit(): THREE.Data3DTexture {
  const g = rng(77),
    d = new Uint8Array(32 ** 3).map(() => g() * 256),
    t = new THREE.Data3DTexture(d, 32, 32, 32);
  t.format = THREE.RedFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

const trio = () => ({ value: [C(), C(), C()] });
type U<T> = { value: T };

export function creerUniformes(gouttes: THREE.Vector3[]) {
  return {
    uTime: { value: 0 },
    uNoise: { value: bruit() },
    uVP: { value: new THREE.Matrix4() },
    uRes: { value: new THREE.Vector2(1, 1) },
    uDpr: { value: 1 },
    uLod: { value: 0 },
    uBgA: { value: C() },
    uBgB: { value: C() },
    uInk: { value: C() },
    uA: trio(),
    uB: trio(),
    uNA: { value: null } as U<THREE.Texture | null>,
    uNB: { value: null } as U<THREE.Texture | null>,
    uRA: { value: new THREE.Vector4(0, 0, 1, 1) },
    uRB: { value: new THREE.Vector4(0, 0, 1, 1) },
    uNa: { value: 0 },
    uNb: { value: 0 },
    uC: { value: new THREE.Vector2(0.6, 0.5) },
    uH: { value: null } as U<THREE.Texture | null>,
    uTrait: { value: C() },
    uTxt: { value: new THREE.Vector4(0, 0, 0, 0) },
    uTrace: { value: 0 },
    uShade: { value: 1 },
    uCarte: { value: new THREE.Vector4(0, 1, 1, 1) },
    uMont: { value: 0 },
    uVille: { value: null } as U<THREE.Texture | null>,
    uZone: { value: V() },
    uIle: { value: new THREE.Vector4(4, 1, -0.3, 0.85) },
    uPV: { value: V(1, 9, MER) },
    uOeil: { value: V() },
    uDr: { value: V() },
    uDa: { value: V() },
    uGl: { value: new THREE.Vector2() },
    uInv: { value: new THREE.Matrix4() },
    uBT: { value: null } as U<THREE.Texture | null>,
    uBI: { value: null } as U<THREE.Texture | null>,
    uBB: { value: V(5, 2.6, 3.6) },
    uCell: { value: new Float32Array(52) },
    uLost: { value: 0 },
    uSea: { value: 0 },
    uSeaY: { value: MER },
    uGo: { value: gouttes },
    uLiq: { value: 0 },
    uRouge: { value: 0 },
    uSize: { value: 1 },
    uLigne: { value: new THREE.Vector2(-1, 0.004) },
    uEauA: { value: C() },
    uEauB: { value: C() },
    uTp: { value: C() },
    uTn: { value: C() },
    uCh: trio(),
  };
}
export type Uniformes = ReturnType<typeof creerUniformes>;
