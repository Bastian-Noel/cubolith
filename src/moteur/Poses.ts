/** Les places des cubes, page par page : calcul, association automatique, et recomposition quand les données changent. */
import { appliquer, associer } from '../animation/Association';
import { colorier } from '../dispositions/CouleurCube';
import { cadrer, type Cadre } from '../camera/Camera';
import { clamp, lerp, soft } from '../outils/maths';
import { V, copie, neuf, vide, type CubeEtat, type Pose } from '../scene/etat';
import type { Monde } from './Monde';

type Melange = (o: CubeEtat, a: CubeEtat, b: CubeEtat, k: number, i: number, A: Pose, B: Pose, force: number) => void;
interface Recomposition {
  avant: Pose;
  cible: Pose;
  /** l'image en cours : les mêmes objets d'une image à l'autre */ image: Pose;
  cadreAvant?: Cadre;
  cadreCible?: Cadre;
  /** lames : le tri au départ et à l'arrivée */ tri: [number, number];
  /** avancement, de 0 à 1 */ t: number;
  duree: number;
  force: number;
  decalage: number;
}
/** Comment les cubes rejoignent leur nouvelle place quand les données changent. */
export interface ReglagesRecomposition {
  /** en secondes (1,7) */ duree?: number;
  /** dispersion et cassures en route, de 0 à 1 (0,8) */ force?: number;
  /** étalement des départs, de 0 à 0,9 (0,35) */ decalage?: number;
}

export function creerPoses(M: Monde, melange: Melange) {
  const tv = V(),
    memo = new Map<number, { sa: string; sb: string; slot: number[] }>(),
    /** une recomposition par page : deux pages peuvent changer en même temps */ encours = new Map<number, Recomposition>();
  let associationMs = 0;

  function pose(n: number, avant: Pose | undefined): Pose {
    const E = M.etapes[n],
      { position, echelle } = E.page;
    const L = M.cubes.map((_, i) => {
      const s = vide(neuf());
      E.place(i, s);
      if (s.berg) return s;
      if (echelle != null) {
        s.p.multiplyScalar(echelle);
        s.s.multiplyScalar(echelle);
      }
      if (position) s.p.add(tv.fromArray(position));
      return s;
    }) as Pose;
    colorier(L, E.page, M.hasards, nom => M.registre.materiaux.numero(nom));
    E.cadre = E.auto ? cadrer(L, E.cam, E.shift, M.ecran) : undefined;
    L.ici = L.map((s, i) => (s.s.x || s.berg ? i : -1)).filter(i => i >= 0);
    return E.assoc && avant ? associee(n, avant, L) : L;
  }

  /* L'association est gardée tant que les deux pages ne bougent pas : redimensionner la fenêtre ne la recalcule pas. */
  const signature = (L: Pose) => L.map(s => (s.s.x > 0 && !s.berg ? s.p.x + ',' + s.p.y + ',' + s.p.z + ',' + (s.g || '') : '-')).join(';');
  function associee(n: number, A: Pose, nat: Pose): Pose {
    const t0 = performance.now(),
      sa = signature(A),
      sb = signature(nat);
    let m = memo.get(n);
    if (!m || m.sa !== sa || m.sb !== sb) memo.set(n, (m = { sa, sb, slot: associer(A, nat).slot }));
    associationMs += performance.now() - t0;
    return appliquer(nat, m.slot);
  }

  function toutes(): void {
    const P: Pose[] = [];
    M.etapes.forEach((_, n) => {
      P[n] = pose(n, P[n - 1]);
    });
    M.poses = P;
    for (const [n, r] of encours) M.etapes[n].tri = r.tri[1];
    encours.clear();
  }

  /** Les cubes de la page n glissent de leur place affichée vers leur nouvelle place. `triAvant` : le tri des lames affiché jusqu'ici. */
  function recomposer(
    n: number,
    { duree = 1.7, force = 0.8, decalage = 0.35 }: ReglagesRecomposition = {},
    triAvant = M.etapes[n].tri ?? 0,
  ): void {
    const avant = M.poses[n].map(s => {
      const o = neuf();
      copie(o, s);
      return o;
    }) as Pose;
    avant.ici = M.poses[n].ici;
    const E = M.etapes[n],
      cadreAvant = E.cadre,
      cible = pose(n, M.poses[n - 1]),
      cadreCible = E.cadre;
    E.cadre = cadreCible && (cadreAvant ?? cadreCible); // la caméra suit les cubes, sans sauter
    const tri: [number, number] = [triAvant, E.tri ?? 0];
    if (E.field) E.tri = triAvant; // les lames aussi
    const image = M.cubes.map(neuf) as Pose;
    image.provisoire = true;
    image.ici = cible.ici;
    image.natif = cible.natif;
    image.natifPoses = cible.natifPoses;
    encours.set(n, { avant, cible, image, cadreAvant, cadreCible, tri, t: 0, duree, force, decalage });
    M.reveiller();
  }

  function animer(dt: number): void {
    for (const [n, r] of encours) {
      r.t = Math.min(1, r.t + dt / r.duree);
      const { cadreAvant: a, cadreCible: b } = r,
        k = soft(r.t);
      if (a && b) M.etapes[n].cadre = { distance: lerp(a.distance, b.distance, k), x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
      if (M.etapes[n].field) M.etapes[n].tri = lerp(r.tri[0], r.tri[1], r.t); // le shader adoucit déjà
      if (r.t >= 1) {
        M.poses[n] = r.cible;
        encours.delete(n);
        cascade(n);
        continue;
      }
      r.image.forEach((o, i) =>
        melange(o, r.avant[i], r.cible[i], clamp((r.t - M.hasards[i].a * r.decalage) / (1 - r.decalage)), i, r.avant, r.cible, r.force),
      );
      M.poses[n] = r.image;
    }
  }

  /* Les pages « auto » qui suivent se rangent de nouveau d'après la page qui vient de changer, sauf si on les regarde déjà. */
  function cascade(n: number): void {
    if (M.position > n + 1e-3) return;
    for (let k = n + 1; k < M.etapes.length && M.etapes[k].assoc; k++) M.poses[k] = pose(k, M.poses[k - 1]);
  }

  /** Le réservoir a grandi : les places déjà calculées reçoivent des cubes absents. */
  function completer(): void {
    const etendre = (P: Pose) => {
      while (P.length < M.cubes.length) P.push(vide(neuf()));
    };
    M.poses.forEach(etendre);
    for (const r of encours.values()) {
      etendre(r.avant);
      etendre(r.cible);
      etendre(r.image);
    }
  }

  return {
    pose,
    toutes,
    recomposer,
    animer,
    completer,
    oublier: () => memo.clear(),
    /** la place, dans la page n, du cube i (avec l'association auto, ce n'est plus la place i) */ rang: (n: number, i: number) =>
      M.poses[n]?.natif?.[i] ?? i,
    get enCours() {
      return encours.size > 0;
    },
    get associationMs() {
      return associationMs;
    },
  };
}
