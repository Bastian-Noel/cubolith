/**
 * Le grand chiffre d'une page : une image placée derrière la glace, redessinée pendant qu'il monte.
 * Il vient du réglage `chiffre` de la page (`'−17'`, ou `{ valeur:'−17', de:40 }`), sinon de l'attribut `data-n` de son texte.
 */
import * as THREE from 'three';
import { clamp, lerp, seg } from '../outils/maths';
import type { Monde } from './Monde';

const FMT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

interface Chiffre {
  t: THREE.CanvasTexture;
  /** valeur de départ et d'arrivée */ deb: number;
  fin: number;
  /** avancement du compteur */ k: number;
  /** texte affiché */ vu: string;
  /** rectangle à l'écran : x, y, largeur, hauteur */ r: THREE.Vector4;
  montre(v: number): void;
}

export function creerGrandChiffre(
  M: Monde,
  textes: HTMLElement[],
  valeurRelief: () => number,
  surCran: (k: number, monte: boolean) => void,
) {
  const chiffres: (Chiffre | null)[] = [];
  const reglage = (n: number) => {
    const c = M.etapes[n].page.chiffre;
    return c == null ? null : typeof c === 'object' ? c : { valeur: c };
  };
  const texteDe = (n: number): string | undefined => reglage(n)?.valeur?.toString() ?? textes[n]?.dataset.n;
  const departDe = (n: number): number => +(reglage(n)?.de ?? textes[n]?.dataset.de ?? 0);

  function dessiner(n: number, de?: number): void {
    // le grand chiffre est une image placée derrière la glace, redessinée pendant qu'il monte
    const txt = texteDe(n);
    chiffres[n]?.t.dispose();
    if (!txt) {
      chiffres[n] = null;
      return;
    }
    const lu = txt.match(/^(\D*)([\d\s]*\d(?:,\d+)?)(.*)$/);
    if (!lu) throw new Error(`grand chiffre : « ${txt} » ne contient pas de nombre`);
    const [, av, val, ap] = lu,
      dec = val.split(',')[1]?.length ?? 0, // autant de décimales que dans le texte : « 0,37 » en garde deux
      fin = +val.replace(/\s/g, '').replace(',', '.'),
      deb = de ?? departDe(n);
    const ecrit = (v: number) => av + (dec ? v.toFixed(dec).replace('.', ',') : FMT.format(v).replace(/\s/g, ' ')) + ap;
    const m = M.ecran.m,
      long = txt.length,
      w = M.ecran.w,
      h = M.ecran.h,
      k = Math.min(M.renderer.getPixelRatio(), 2),
      c = document.createElement('canvas'),
      x = c.getContext('2d')!;
    const police = (s: number) => {
      x.font = `800 ${s}px ${M.opts.police ?? '"Mona Sans","Helvetica Neue",Arial,sans-serif'}`;
      try {
        x.fontStretch = 'expanded';
      } catch {}
      x.letterSpacing = -s * 0.045 + 'px';
    };
    police(100);
    const large = Math.max(...[deb, fin, fin * 0.88].map(v => x.measureText(ecrit(v)).width)) / 100,
      maxW = m ? w * 0.9 : long < 3 ? w * 0.44 : long < 6 ? w * 0.375 : w * 0.46,
      S = Math.min(maxW / large, m ? w * 0.42 : M.etapes[n].haut ? h * 0.18 : h * 0.5);
    const W = S * Math.max(large, x.measureText(ecrit(Math.max(deb, fin)).replace(/\d/g, '0')).width / 100) * 1.06,
      H = S * 1.02;
    c.width = Math.ceil(W * k);
    c.height = Math.ceil(H * k);
    x.scale(k, k);
    police(S);
    x.fillStyle = '#fff';
    x.textBaseline = 'alphabetic';
    const t = new THREE.CanvasTexture(c);
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    const pad = clamp(w * 0.036, 18, 60),
      bas = m ? h * 0.2 + S * 0.4 : M.etapes[n].haut ? h * 0.222 : h * 0.585,
      o = (chiffres[n] = {
        t,
        deb,
        fin,
        k: M.reduit ? 1 : 0,
        vu: '',
        r: new THREE.Vector4(pad / w, 1 - (bas + S * 0.22) / h, W / w, H / h),
        montre(v: number) {
          const s = ecrit(v);
          if (s === o.vu) return;
          o.vu = s;
          x.clearRect(0, 0, W + 4, H + 4);
          x.fillText(s, -S * 0.02, S * 0.8);
          t.needsUpdate = true;
        },
      });
    o.montre(M.reduit ? fin : deb);
    M.renderer.initTexture(t);
  }
  function compter(pos: number, dt: number): void {
    if (M.reduit) {
      chiffres[M.index.relief]?.montre(valeurRelief());
      return;
    }
    chiffres.forEach((c, n) => {
      if (!c) return;
      if (n === M.index.relief) {
        c.montre(valeurRelief());
        return;
      }
      const d = Math.abs(pos - n);
      if (d < 0.24 && c.k < 1) {
        c.k = Math.min(1, c.k + dt / 1.5);
        const av = c.vu;
        c.montre(lerp(c.deb, c.fin, 1 - (1 - c.k) ** 4));
        if (c.vu !== av) surCran(c.k, c.fin > c.deb);
      } else if (d > 0.6 && c.k > 0) {
        c.k = 0;
        c.deb = departDe(n);
        c.montre(c.deb);
      }
    });
  }

  /** Envoie au shader les chiffres des deux étapes du passage. */
  function appliquer(n: number, u: number, pos: number, dt: number): void {
    const U = M.U,
      na = chiffres[n],
      nb = chiffres[n + 1];
    U.uNa.value = na ? 1 - seg(u, 0.06, 0.34) : 0;
    U.uNb.value = nb ? seg(u, 0.7, 0.97) : 0;
    compter(pos, dt);
    if (na) {
      U.uNA.value = na.t;
      U.uRA.value.copy(na.r);
    }
    if (nb) {
      U.uNB.value = nb.t;
      U.uRB.value.copy(nb.r);
    }
  }

  const tous = () => {
    for (const c of chiffres.splice(M.etapes.length)) c?.t.dispose();
    M.etapes.forEach((_, n) => dessiner(n));
    M.reveiller();
  };
  return { dessiner, tous, appliquer, detruire: () => chiffres.forEach(c => c?.t.dispose()) };
}
