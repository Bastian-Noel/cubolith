/** La résolution : plafonnée selon la qualité choisie, réduite pendant un passage, et baissée si la carte graphique peine (la netteté baisse, pas la fluidité). */
import type { Monde } from './Monde';
import { suggestion } from '../outils/messages';

/** [densité de pixels maximale, part de la résolution gardée pendant un passage] */
const NIVEAUX: Record<string, [number, number]> = { haute: [2, 1], moyenne: [1.5, 0.85], basse: [1, 0.7] };

export function creerQualite(M: Monde) {
  const { opts, renderer, U, ecran } = M,
    nom = opts.qualite || 'haute',
    niveau = NIVEAUX[nom];
  if (!niveau) throw new Error(`qualite : « ${nom} » inconnue. ${suggestion(String(nom), Object.keys(NIVEAUX))}`);
  const maximum = opts.pixelsMax ?? niveau[0],
    enPassage = opts.resolutionPassage ?? niveau[1],
    /** s : échelle actuelle ; top : plus haute échelle tenue ; avg : ms par image ; n : images depuis le dernier réglage */ q = {
      s: 1,
      top: 1,
      avg: 12,
      n: 0,
    };
  let bouge = false;
  U.uLod.value = nom === 'basse' ? 1 : 0;

  function appliquer(): void {
    renderer.setPixelRatio(Math.min(devicePixelRatio, maximum) * q.s * (bouge ? enPassage : 1));
    U.uDpr.value = renderer.getPixelRatio();
    renderer.setSize(ecran.w, ecran.h, false);
  }
  /** Reçoit la durée de chaque image et ajuste l'échelle toutes les 40 images. */
  function mesurer(ms: number): void {
    if (ms > 120) {
      q.n = 0;
      return;
    }
    q.avg += (ms - q.avg) * 0.08;
    if (++q.n < 40) return;
    const avant = q.s;
    if (q.avg > 20 && avant > 0.45) {
      q.top = avant * 0.95;
      q.s = Math.max(0.45, avant * 0.84);
    } else if (q.avg < 17.2 && avant < q.top - 0.02) q.s = Math.min(q.top, avant * 1.07);
    q.n = 0;
    if (avant !== q.s) appliquer();
  }
  function passage(enCours: boolean): void {
    if (enPassage >= 1 || enCours === bouge) return;
    bouge = enCours;
    appliquer();
  }
  return { q, appliquer, mesurer, passage };
}
