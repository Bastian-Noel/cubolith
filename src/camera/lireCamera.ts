/** Une caméra de page : un nom, des réglages, ou une base nommée avec des écarts ('+12' ajoute 12, '-5' retire 5). */
import type { CameraReglages } from '../api';

const ANGLES = ['tour', 'hauteur', 'distance', 'decalage'] as const;

export function lireCamera(c: string | CameraReglages | null | undefined, nommees: Record<string, any>): any {
  if (c == null) return {};
  const r: any = typeof c === 'string' ? { base: c } : c;
  const base = r.base ? nommees[r.base] : null;
  if (r.base && !base)
    throw new Error(`caméra inconnue : ${r.base}. Caméras connues : ${Object.keys(nommees).join(', ') || 'aucune (voir h.camera)'}`);
  const m = { ...base, ...r };
  delete m.base;
  for (const k of ANGLES)
    if (typeof r[k] === 'string' && !(k === 'distance' && r[k] === 'auto')) {
      if (!base || !/^[+-]/.test(r[k])) throw new Error(`camera.${k} : « ${r[k]} » doit commencer par + ou - et s'appuyer sur une base`);
      m[k] = (base[k] || 0) + parseFloat(r[k]);
    }
  return m;
}
