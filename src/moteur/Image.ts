/** Dessine une image de la scène pour une position entre deux étapes. Chaque élément a sa fonction ; l'ordre des appels compte. */
import * as THREE from 'three';
import { coloris, melangerCouleurs, type Coloris } from '../animation/Couleurs';
import { placerCamera } from '../camera/Camera';
import type { Lames } from '../objets/Lames';
import type { Objets } from '../objets/Objets3D';
import type { Relief } from '../objets/Relief';
import { clamp, lerp, soft, sseg } from '../outils/maths';
import type { Glacons } from '../rendu/Glacons';
import { MER, Q, V } from '../scene/etat';
import { MORCEAUX, PERDU, ondesActives, type Etape, type Monde } from './Monde';

interface Parties {
  objets: Objets;
  lames: Lames | null;
  relief: Relief | null;
  glacons: Glacons;
  passage: { fr: { n: number; u: number }; goutte: THREE.Vector3[]; G: any; evaluer(pos: number, t: number): void };
  chiffre: { appliquer(n: number, u: number, pos: number, dt: number): void };
  remuer(dt: number, kn: number): void;
  lieu(i: number): any[];
}

/** Le chemin du terrain : il part du même côté que la scène, d'une étape à l'autre. */
function terrain(E: Etape[]): THREE.Vector3[] {
  const F = [V()];
  for (let k = 0; k < E.length - 1; k++) {
    const x = E[k + 1].shift - E[k].shift,
      y = (E[k + 1].dy || 0) - (E[k].dy || 0);
    F.push(F[k].clone().add(V(x < -0.01 ? 0.55 : -0.55, y < -0.01 ? -0.22 : 0.22, 0.07)));
  }
  return F;
}

/** Le terrain est-il à plat (1), ou couché sur l'eau (0) ? */
function platitude(a: Etape, b: Etape, u: number): number {
  if (a.sous) return 1;
  if (b.sous) return a.sea ? sseg(u, 0.3, 0.62) : 1;
  if (a.sea) return b.sea ? 0 : sseg(u, 0.04, 0.96);
  return b.sea ? 1 - sseg(u, 0.04, 0.96) : 1;
}
/** Part de mer visible. */
function maree(a: Etape, b: Etape, u: number): number {
  if (a.sous) return 0;
  if (b.sous) return a.sea ? 1 - sseg(u, 0.4, 0.6) : 0;
  if (a.sea && b.sea) return 1;
  return Math.max(a.sea ? 1 - sseg(u, 0.25, 0.8) : 0, b.sea ? sseg(u, 0.15, 0.7) : 0);
}

export function creerImage(M: Monde, P: Parties) {
  const { U, cam, renderer, ecran, cubes } = M,
    { objets, lames, relief, glacons, passage, chiffre } = P,
    { fond } = objets,
    pv = V(),
    lo = V(),
    hi = V(),
    tq = Q();
  let COUL: Coloris[] = [],
    FLUX: THREE.Vector3[] = [],
    texteVu = -1,
    css = '',
    entree = M.reduit ? 1 : 0;

  /** À appeler quand les étapes changent. */
  function charger(): void {
    COUL = M.etapes.map(coloris);
    FLUX = terrain(M.etapes);
    texteVu = -1;
    css = '';
  }
  const projeter = (x: number, y: number, z: number) => {
    pv.set(x, y, z).project(cam);
    return { x: (pv.x * 0.5 + 0.5) * ecran.w, y: (0.5 - pv.y * 0.5) * ecran.h };
  };

  /** La couleur du texte suit la scène : le site l'applique (événement « couleurs »). */
  function annoncerCouleurs(kn: number): void {
    const ink = '#' + U.uInk.value.getHexString(),
      nuit = !!M.etapes[kn].nuit;
    if (css === ink + nuit) return;
    css = ink + nuit;
    M.ev.emettre('couleurs', { ink, nuit, fond: M.etapes[kn].bg });
  }

  /** Les courbes du fond s'effacent sous le texte de la page. */
  function menagerTexte(kn: number): void {
    if (kn === texteVu) return;
    texteVu = kn;
    const T = M.hote.textes[kn];
    if (!T) return void U.uTxt.value.set(-9, -9, 0, 0);
    const q = T.getBoundingClientRect(),
      o = M.hote.origine(),
      { w, h } = ecran;
    U.uTxt.value.set((q.left - o.x + q.width / 2) / w, 1 - (q.top - o.y + q.height / 2) / h, q.width / 2 / w + 0.01, q.height / 2 / h);
  }

  /** Rien ne tombe : tout dérive doucement. */
  function flotter(kn: number, t: number): void {
    if (M.reduit) return;
    const f = M.etapes[kn].calme ? 0.15 : 1;
    for (let i = 0; i < cubes.length; i++) {
      const s = cubes[i];
      if (!s.s.x) continue;
      const r = M.hasards[i];
      s.p.y += Math.sin(t * 0.7 + r.a * 40) * 0.035 * f * (1 + s.raw * 2);
      s.q.premultiply(tq.setFromAxisAngle(r.axis, Math.sin(t * 0.45 + r.b * 40) * (0.03 + s.raw * 0.2) * f));
    }
  }

  /** La mer et la banquise : un seul bloc dont les joints s'ouvrent. */
  function banquise(a: Etape, b: Etape, u: number): number {
    const mr = maree(a, b, u),
      { berg, mer } = objets;
    U.uSea.value = mr;
    mer.visible = mr > 0.002;
    berg.visible = !!(a.sea || (b.sea && u > 0.2));
    if (!berg.visible) return mr;
    const c = U.uCell.value,
      fente = 0.15 * (a.sea && b.sea ? 0 : b.sea ? 1 - sseg(u, 0.84, 1) : sseg(u, 0, 0.06));
    for (let i = 0; i < MORCEAUX; i++) c[i] = b.sea && i >= PERDU ? (a.sea ? 0 : fente) : Math.max(fente, cubes[i].cell);
    for (const onde of ondesActives(M))
      for (let i = 0; i < MORCEAUX; i++) {
        const g = M.foyers[i].distanceTo(onde.o) - onde.t * 6;
        c[i] = Math.max(c[i], 0.11 * Math.exp(-g * g) * Math.exp(-onde.t * 1.3));
      }
    U.uLost.value = b.sea || a.sous ? 1 : soft(clamp(M.soin));
    berg.visible = c.some((x, i) => i < PERDU && x < 1);
    return mr;
  }

  /** La surface monte devant l'objectif quand la caméra plonge. */
  function coupe(a: Etape, b: Etape, u: number): void {
    pv.set(0, MER, 0).project(cam);
    const y = pv.y * 0.5 + 0.5,
      k = a.sous ? 1 : b.sous ? sseg(u, 0.26, 0.64) : 0;
    U.uLigne.value.set(k ? lerp(-0.12, y, k) : -1, 0.0035 + 0.012 * Math.sin(Math.PI * k));
    objets.voile.visible = k > 0;
  }

  function sculptures(pos: number, t: number): void {
    const S = M.index.sculptures;
    objets.ART.forEach((m, i) => {
      const k = S >= 0 && pos > S - 1 ? sseg(pos - S + 1, 0.42 + i * 0.05, 0.74 + i * 0.05) : 0,
        o = m.material.uniforms;
      m.visible = k > 0.02;
      if (!m.visible) return;
      const [x, y, , e] = P.lieu(i);
      o.uEch.value = e;
      o.uPousse.value = k;
      o.uLacet.value = m.userData.lacet + (M.reduit ? 0 : Math.sin(t * 0.4 + i) * 0.16);
      o.uPos.value.set(x, y + (M.reduit ? 0 : Math.sin(t * 0.7 + i * 2) * 0.03 * (i > 2 ? 2 : 0.6)), 0);
      o.uHalf.value.setScalar(e * 1.2);
    });
  }

  /** L'eau d'une fonte ou d'un regel : des gouttes qui se rejoignent. */
  function eau(): void {
    const { eauM } = objets,
      { G, goutte } = passage;
    eauM.visible = !!G.on;
    if (!G.on) return;
    U.uLiq.value = G.liq;
    U.uRouge.value = G.rouge;
    U.uSize.value = G.taille;
    lo.set(9, 9, 9);
    hi.set(-9, -9, -9);
    for (const p of goutte) {
      lo.min(p);
      hi.max(p);
    }
    eauM.material.uniforms.uPos.value.addVectors(lo, hi).multiplyScalar(0.5);
    eauM.material.uniforms.uHalf.value.subVectors(hi, lo).multiplyScalar(0.5).addScalar(0.85);
  }

  function champ(a: Etape, b: Etape, u: number): void {
    if (!lames) return;
    const { FU } = lames;
    FU.uIn.value = b.field && !a.field ? u : 1;
    FU.uOut.value = a.field && !b.field ? u : 0;
    const triA = a.tri ?? 0,
      triB = b.tri ?? 0;
    FU.uTri.value = !a.field ? triB : b.field ? lerp(triA, triB, u) : triA;
    lames.champ.visible = !!((b.field && u > 0) || (a.field && (b.field || u < 0.7)));
  }

  function cadres(pos: number): void {
    const o = M.index.cases < 0 ? 0 : 1 - sseg(Math.abs(pos - M.index.cases), 0.1, 0.5);
    objets.cadres.visible = o > 0.01;
    objets.cadres.material.opacity = o * 0.75;
  }

  /** L'image est prête : le site place ses textes et ses étiquettes (événement « image »). */
  function annoncer(pos: number, kn: number, dt: number): void {
    if (!M.ev.ecoute('image')) return;
    let rangeeY = 0;
    if (relief && kn === M.index.relief) {
      pv.set(0, U.uIle.value.z, -relief.champActuel().ez * relief.etat.ech).project(cam);
      rangeeY = Math.max((0.5 - pv.y * 0.5) * ecran.h - (ecran.m ? 14 : 30), ecran.m ? ecran.h * 0.305 : 150);
    }
    const k = M.etapes[kn];
    M.ev.emettre('image', {
      pos,
      kn,
      dt,
      type: k.page.type,
      etiquettes: k.labels(),
      relief: relief?.etat,
      rangeeY,
      lieu: P.lieu,
      projeter,
    });
  }

  function dessiner(position: number, t: number, dt: number): void {
    entree = Math.min(1, entree + dt / 2.6);
    const pos = clamp(position, 0, M.dernier);
    passage.evaluer(pos, t);
    const { n, u } = passage.fr,
      a = M.etapes[n],
      b = M.etapes[n + 1],
      g = soft(u),
      kn = Math.round(pos);
    melangerCouleurs(U, COUL[n], COUL[n + 1], u);
    fond.sol.lerpVectors(FLUX[n], FLUX[n + 1], g);
    U.uTrace.value = entree;
    fond.creuser(M.souris, ecran.w, ecran.h, dt);
    annoncerCouleurs(kn);
    menagerTexte(kn);
    const { vue, az } = placerCamera(M, a, b, g, t, dt);
    if (relief && M.index.relief >= 0) relief.animer(pos, dt);
    else objets.mont.visible = false;
    fond.orienter(cam, platitude(a, b, u), vue, az);
    renderer.getDrawingBufferSize(U.uRes.value);
    U.uTime.value = t;
    flotter(kn, t);
    P.remuer(dt, kn);
    const mr = banquise(a, b, u);
    coupe(a, b, u);
    sculptures(pos, t);
    eau();
    champ(a, b, u);
    U.uShade.value = a.field ? (b.field ? 0 : g) : b.field ? 1 - g : 1 - mr;
    cadres(pos);
    glacons.ecrire(t);
    chiffre.appliquer(n, u, pos, dt);
    annoncer(pos, kn, dt);
    fond.calculer(cam, ecran.w, ecran.h);
    renderer.render(M.scene, cam);
  }

  return {
    dessiner,
    charger,
    projeter,
    /** la zone de texte doit être relue */ oublierTexte() {
      texteVu = -1;
    },
    /** l'arrivée du tracé est finie */ get posee() {
      return entree >= 1;
    },
  };
}
