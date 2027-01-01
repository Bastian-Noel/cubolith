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

/* Le quadrillage des lames : les mêmes mesures que dans rendu/shaders/lames.vert.glsl. */
const PAS_X = 0.0505, // d'un jour au suivant
  PAS_Z = 0.158, // d'une année à la suivante
  PAS_TRI = 0.145, // d'un jour au suivant, une fois trié
  GAUCHE_TRI = -8.8, // la place du jour le plus chaud, une fois trié
  LARGEUR = 0.043,
  PROFONDEUR = 0.125;
const hauteurDe = (valeur: number) => 0.05 + Math.abs(valeur) ** 0.8 * 1.9;
const HAUTEUR_MAX = hauteurDe(1) + 0.04;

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
  const PARCASE = new Map(jours.map((j, i) => [j[1] * 400 + j[0], i])),
    derniereRangee = jours[NJ - 1]?.[1] ?? -1;
  /** une fois trié : rangée * 400 + rang → numéro du jour */ const PARRANG = new Map<number, number>();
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
      ch.forEach((i, k) => {
        t[i] = k;
        PARRANG.set(jours[i][1] * 400 + k, i);
      });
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

  /** Le numéro du jour dont la lame est la première sur le rayon (−1 : aucune). `large`, `profond` : la taille d'une lame au sol. */
  function premiereLame({ origin: o, direction: d }: THREE.Ray, large: number, profond: number, trie: boolean): number {
    const cases = trie ? PARRANG : PARCASE,
      pas = trie ? PAS_TRI : PAS_X,
      gauche = trie ? GAUCHE_TRI : -182.5 * PAS_X,
      reduite = trie ? 0.72 : 1; // triées, les lames sont un peu moins hautes
    // la partie du rayon entre le sol et le haut des plus grandes lames
    const auSol = (-0.04 - o.y) / d.y,
      enHaut = (HAUTEUR_MAX - o.y) / d.y,
      debutUtile = Math.max(0, Math.min(auSol, enHaut)),
      finUtile = Math.max(auSol, enHaut);
    let trouve = -1,
      distance = Infinity;
    for (let r = 0; r <= derniereRangee; r++) {
      const z = (r - 32) * PAS_Z,
        z1 = (z - profond / 2 - o.z) / d.z,
        z2 = (z + profond / 2 - o.z) / d.z,
        entree = Math.max(debutUtile, Math.min(z1, z2)),
        sortie = Math.min(finUtile, Math.max(z1, z2));
      if (!(entree < sortie) || entree > distance) continue;
      // seules quelques colonnes de cette rangée sont sur le chemin du rayon
      const ca = (o.x + d.x * entree - gauche) / pas,
        cb = (o.x + d.x * sortie - gauche) / pas;
      for (let c = Math.max(0, Math.floor(Math.min(ca, cb))); c <= Math.min(365, Math.ceil(Math.max(ca, cb))); c++) {
        const i = cases.get(r * 400 + c);
        if (i === undefined) continue;
        const x = gauche + c * pas,
          sol = Math.sin(x * 0.7 + FU.uTime.value * 0.6) * 0.04, // le champ ondule doucement
          x1 = (x - large / 2 - o.x) / d.x,
          x2 = (x + large / 2 - o.x) / d.x,
          y1 = (sol - o.y) / d.y,
          y2 = (sol + hauteurDe(jours[i][2]) * reduite - o.y) / d.y,
          a = Math.max(entree, Math.min(x1, x2), Math.min(y1, y2)),
          b = Math.min(sortie, Math.max(x1, x2), Math.max(y1, y2));
        if (a <= b && a < distance) ((distance = a), (trouve = i));
      }
    }
    return trouve;
  }

  /** Le jour sous le rayon de la souris (−1 : aucun). Entre deux lames, on prend la case entière : l'infobulle ne clignote pas. */
  function viser(rayon: THREE.Ray): number {
    const tri = FU.uTri.value;
    if (tri > 0 && tri < 1) return -1; // les lames se déplacent
    const trie = tri === 1,
      i = premiereLame(rayon, trie ? LARGEUR * 2.7 : LARGEUR, PROFONDEUR, trie);
    return i >= 0 ? i : premiereLame(rayon, trie ? PAS_TRI : PAS_X, PAS_Z, trie);
  }

  return { jours, viser, FU, champ };
}
export type Lames = ReturnType<typeof creerLames>;
