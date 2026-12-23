/** Petites fonctions de calcul communes à toute la lib. */

export const DEG = Math.PI / 180;

/** Borne x entre a et b. */
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
/** Interpolation linéaire de a vers b. */
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Part de x entre a et b, bornée de 0 à 1. */
export const seg = (x: number, a: number, b: number): number => clamp((x - a) / (b - a));
/** Courbe douce de 0 à 1 (smoothstep). */
export const soft = (t: number): number => t * t * (3 - 2 * t);
/** seg puis soft : une fenêtre de temps adoucie. */
export const sseg = (x: number, a: number, b: number): number => soft(seg(x, a, b));
/** Accélère puis freine (cubique). */
export const inOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Freine à la fin (cubique). */
export const out3 = (t: number): number => 1 - (1 - t) ** 3;

/** Générateur de hasard à graine fixe (mulberry32) : même graine, même suite. */
export const rng = (s: number) => (): number => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Une valeur, ou une fonction qui la rend. */
export type Val<T, A extends unknown[] = []> = T | ((...a: A) => T);
export const val = <T, A extends unknown[]>(v: Val<T, A>, ...a: A): T => (typeof v === 'function' ? (v as (...a: A) => T)(...a) : v);
