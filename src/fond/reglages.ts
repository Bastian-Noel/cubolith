/** Les réglages du fond, traduits en constantes de shader. Sans réglage, aucune constante n'est posée : c'est le fond d'origine. */
import { avertir, suggestion } from '../outils/messages';

/** Les motifs livrés. `courbes` : des courbes de niveau, retracées sans arrêt par une pointe. */
export type MotifFond = 'courbes' | 'grille' | 'points' | 'hachures' | 'uni';

export interface ReglagesFond {
  /**
   * Le dessin du fond, ou le tien : une expression GLSL qui rend un nombre de 0 à 1.
   * Elle reçoit `p` (place sur le terrain, vec2), `h` (altitude, de 0 à 1 environ), `px` (taille d'un pixel) et `uTime` (secondes).
   */
  motif?: MotifFond | { glsl: string };
  /** courbes : nombre de niveaux (30) · autres motifs : nombre de répétitions sur la hauteur */ nombre?: number;
  /** épaisseur du trait (1) */ epaisseur?: number;
  /** force du trait (1) ; 0 : invisible */ opacite?: number;
  /** vitesse du tracé et du terrain (1) ; 0 : immobile */ vitesse?: number;
  /** taille des collines (1) ; 2 : deux fois plus larges */ echelle?: number;
  /** deux courbes sur dix en tirets (oui) */ tirets?: boolean;
  /** petites croix de carte (oui pour les courbes, non pour les autres motifs) */ croix?: boolean;
  /** ombre des pentes (1) */ ombre?: number;
  /** creux sous la souris (1) ; 0 : aucun */ souris?: number;
}

/** Une constante par réglage : son nom dans les shaders. */
const NOMBRES = {
  nombre: 'FOND_NOMBRE',
  epaisseur: 'FOND_EPAISSEUR',
  opacite: 'FOND_OPACITE',
  vitesse: 'FOND_VITESSE',
  echelle: 'FOND_ECHELLE',
  ombre: 'FOND_OMBRE',
} as const;
/** L'expression de chaque motif, et le nombre de répétitions qui lui va. */
const MOTIFS: Record<Exclude<MotifFond, 'courbes'>, { glsl: string; nombre: number }> = {
  grille: { glsl: 'grille(p,px)', nombre: 16 },
  points: { glsl: 'points(p,h,px)', nombre: 34 },
  hachures: { glsl: 'hachures(p,h,px)', nombre: 40 },
  uni: { glsl: '0.', nombre: 1 },
};
const CLES = ['motif', 'tirets', 'croix', 'souris', ...Object.keys(NOMBRES)];

export interface FondLu {
  /** constantes à poser dans tous les shaders qui montrent le fond */ constantes: Record<string, string>;
  /** le fond d'origine, ou un autre motif */ courbes: boolean;
  /** force du creux sous la souris */ souris: number;
}

const reel = (x: number): string => (Number.isInteger(x) ? x + '.' : String(x));

export function lireFond(r: ReglagesFond | boolean | undefined): FondLu {
  const lu: FondLu = { constantes: {}, courbes: true, souris: 1 };
  if (!r || r === true) return lu;
  for (const cle of Object.keys(r)) if (!CLES.includes(cle)) avertir(`fond : réglage « ${cle} » inconnu. ${suggestion(cle, CLES)}`);
  const C = lu.constantes,
    { motif = 'courbes' } = r;
  if (motif !== 'courbes') {
    const m = typeof motif === 'string' ? MOTIFS[motif] : { glsl: motif.glsl, nombre: 20 };
    if (!m?.glsl)
      throw new Error(`fond : motif « ${String(motif)} » inconnu. ${suggestion(String(motif), ['courbes', ...Object.keys(MOTIFS)])}`);
    C.FOND_MOTIF = `(${m.glsl.replace(/\s+/g, ' ').trim()})`; // une constante tient sur une ligne
    C.FOND_NOMBRE = reel(m.nombre);
    lu.courbes = false;
  }
  for (const [cle, constante] of Object.entries(NOMBRES)) {
    const v = r[cle as keyof typeof NOMBRES];
    if (v == null) continue;
    if (!(Number.isFinite(v) && v >= 0)) throw new Error(`fond : ${cle} doit être un nombre positif (reçu : ${String(v)})`);
    // ceux qui divisent ne peuvent pas être nuls
    C[constante] = reel(cle === 'nombre' || cle === 'echelle' || cle === 'epaisseur' ? Math.max(v, 0.01) : v);
  }
  if (r.tirets === false) C.FOND_TIRETS = '0.';
  const croix = r.croix ?? lu.courbes;
  if (!croix) C.FOND_CROIX = '0.';
  lu.souris = r.souris ?? 1;
  return lu;
}
