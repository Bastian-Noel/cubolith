/**
 * Un champ de lames : une par jour, colonne = jour de l'année (d'avril à mars), rangée = année. Des dizaines de milliers restent fluides.
 * `jours` : un caractère par jour (64 niveaux, de −1 à 1), ou `valeurs` : un nombre de −1 (gel) à 1 (chaleur) par jour, 0 pour rien.
 * `debut` : le premier jour ('1961-01-01').
 */
import * as THREE from 'three';
import { clamp } from '../outils/maths';
import { SHADERS } from '../rendu/shaders';
import type { Monde } from '../moteur/Monde';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Les valeurs d'une page « lames », dans l'ordre du calendrier. */
function lireJours(p: any): number[] {
  if (p.valeurs) return p.valeurs.map((v: number) => clamp(v, -1, 1));
  return [...(p.jours as string)].map(c => (ALPHABET.indexOf(c) - 32) / 31);
}

export function creerLames({ scene, U, ondes: ONDES }: Monde, page: any) {
  const valeurs = lireJours(page),
    debut = new Date((page.debut ?? '1961-01-01') + 'T00:00:00Z'),
    a0 = debut.getUTCFullYear();
  if (!Number.isFinite(+debut)) throw new Error(`lames : debut « ${page.debut} » doit s'écrire AAAA-MM-JJ`);
  const NJ = valeurs.length;
  const jours: any[] = [];
  {
    const d = new Date(debut);
    for (let i = 0; i < NJ; i++) {
      const y = d.getUTCFullYear(),
        s = d.getUTCMonth() < 3 ? y - 1 : y,
        c = Math.round((+d - Date.UTC(s, 3, 1)) / 864e5);
      jours.push([c, s - a0 + 1, valeurs[i], y - a0]);
      d.setUTCDate(d.getUTCDate() + 1);
    }
  }
  const PARCASE = new Map(jours.map((j, i) => [j[1] * 400 + j[0], i]));
  const fg = new THREE.InstancedBufferGeometry();
  {
    const b = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    fg.setAttribute('position', b.attributes.position);
    fg.setAttribute('normal', b.attributes.normal);
    fg.setIndex(b.index);
    const a = new Float32Array(NJ * 4);
    jours.forEach((j, i) => a.set(j, i * 4));
    fg.setAttribute('aD', new THREE.InstancedBufferAttribute(a, 4));
    fg.instanceCount = NJ;
    // place de chaque jour une fois trié : les chauds à gauche, le gel à droite, le reste s'efface
    const rgs: any[][] = Array.from({ length: Math.max(1, ...jours.slice(-1).map(j => j[1] + 1)) }, (): any[] => []),
      t = new Float32Array(NJ);
    jours.forEach((j, i) => rgs[j[1]].push(i));
    for (const l of rgs) {
      const ch = l.filter(i => jours[i][2] < 0).sort((a, b) => jours[a][2] - jours[b][2]);
      l.forEach(i => (t[i] = -1));
      ch.forEach((i, k) => (t[i] = k));
    }
    fg.setAttribute('aS', new THREE.InstancedBufferAttribute(t, 1));
  }
  const FU = {
    ...U,
    uIn: { value: 0 },
    uOut: { value: 0 },
    uPick: { value: -1 },
    uTri: { value: 0 },
    uOnde: { value: ONDES.map(o => o.f) },
  };
  const champ = new THREE.Mesh(
    fg,
    new THREE.ShaderMaterial({ uniforms: FU, vertexShader: SHADERS.lames.vert, fragmentShader: SHADERS.lames.frag }),
  );
  champ.frustumCulled = false;
  champ.renderOrder = 0;
  scene.add(champ);
  return { jours, PARCASE, FU, champ };
}
export type Lames = ReturnType<typeof creerLames>;
