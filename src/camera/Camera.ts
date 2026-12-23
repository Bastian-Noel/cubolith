/** La caméra : orbite autour de la scène, distance qui s'adapte à l'écran, décalage de la scène dans l'image, légère dérive et suivi de la souris. */
import type { Etape, Monde } from '../moteur/Monde';
import { DEG, lerp } from '../outils/maths';
import type { Pose } from '../scene/etat';

/** Un cadrage calculé pour que les cubes tiennent dans l'image. */
export interface Cadre {
  /** hauteur de scène visible */ distance: number;
  /** décalage de la scène dans l'image, en part de la largeur et de la hauteur */ x: number;
  y: number;
}
/** Marge autour des cubes, en part de leur étendue. */
const MARGE = 1.42;

/** Le cadrage qui montre tous les cubes d'une page, vus sous son angle. */
export function cadrer(P: Pose, [tour, hauteur]: readonly number[], decalage: number, { w, h, fit }: Monde['ecran']): Cadre | undefined {
  const a = tour * DEG,
    e = hauteur * DEG,
    droite = [Math.cos(a), 0, -Math.sin(a)],
    haut = [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)];
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { p, s, berg } of P) {
    if (!s.x || berg) continue;
    const x = p.x * droite[0] + p.z * droite[2],
      y = p.x * haut[0] + p.y * haut[1] + p.z * haut[2],
      rx = (Math.abs(droite[0]) * s.x + Math.abs(droite[2]) * s.z) / 2,
      ry = (Math.abs(haut[0]) * s.x + Math.abs(haut[1]) * s.y + Math.abs(haut[2]) * s.z) / 2;
    x0 = Math.min(x0, x - rx);
    x1 = Math.max(x1, x + rx);
    y0 = Math.min(y0, y - ry);
    y1 = Math.max(y1, y + ry);
  }
  if (!Number.isFinite(x0)) return undefined; // aucun cube
  const H = Math.max((y1 - y0) * MARGE, ((x1 - x0) * MARGE * h) / w, 0.5);
  return { distance: H / fit, x: decalage - ((x0 + x1) / 2 / H) * (h / w), y: (y0 + y1) / 2 / H };
}

/** Recul propre au téléphone, selon le genre de page. */
const zoomMobile = (k: Etape) => k.mz || (k.field ? 1.12 : k.sea ? 0.9 : 0.8);

/** Place la caméra entre les étapes a et b. g : avancement lissé du passage. Rend la hauteur de scène visible et l'angle horizontal. */
export function placerCamera(M: Monde, a: Etape, b: Etape, g: number, t: number, dt: number): { vue: number; az: number } {
  const { cam, ecran, inclinaison: sv } = M,
    k = 1 - Math.exp(-dt * 4);
  sv.sx += (sv.x - sv.sx) * k;
  sv.sy += (sv.y - sv.sy) * k;
  const distance = (x: Etape) => (x.cadre ? x.cadre.distance : x.cam[2] * (ecran.m ? zoomMobile(x) : 1)),
    vue = lerp(distance(a), distance(b), g) * ecran.fit * (1 + Math.sin(Math.PI * g) * 0.12),
    az = (lerp(a.cam[0], b.cam[0], g) - sv.sx * 9 + (M.reduit ? 0 : Math.sin(t * 0.13) * 3)) * DEG,
    el = (lerp(a.cam[1], b.cam[1], g) + sv.sy * 4) * DEG,
    D = vue / (2 * Math.tan(11 * DEG));
  cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(D);
  cam.lookAt(0, 0, 0);
  const cote = (x: Etape) => (x.cadre ? x.cadre.x : ecran.m ? 0 : x.shift),
    bas = (x: Etape) => (x.cadre ? x.cadre.y : ecran.m ? x.mdy || 0 : (x.dy || 0) - 0.02),
    sh = lerp(cote(a), cote(b), g),
    dy = lerp(bas(a), bas(b), g);
  cam.setViewOffset(ecran.w, ecran.h, -sh * ecran.w, -dy * ecran.h, ecran.w, ecran.h);
  M.U.uC.value.set(0.5 + sh, 0.5 - dy);
  return { vue, az };
}
