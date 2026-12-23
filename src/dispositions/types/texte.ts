/** Un mot ou un nombre écrit en cubes : `mot:'-12'`, `taille` d'un cube (.32). Lettres sans accent, chiffres et ponctuation courante. */
import type { FabriqueDeType } from '../contexte';

/** Police 5 × 7 : une ligne de 5 bits par nombre, du haut vers le bas. */
const POLICE: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 6, 8, 16, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12],
  '-': [0, 0, 0, 14, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '%': [25, 26, 2, 4, 8, 11, 19],
  '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8],
  '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 6, 4, 0, 4],
  ':': [0, 12, 12, 0, 12, 12, 0],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};

/** Les cases allumées d'un mot : [colonne, ligne depuis le bas, numéro de lettre]. */
export function cubesDuMot(mot: string): { cases: [number, number, number][]; largeur: number } {
  const lettres = [
      ...mot
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/−/g, '-'),
    ],
    cases: [number, number, number][] = [];
  lettres.forEach((c, l) => {
    const dessin = POLICE[c];
    if (!dessin) throw new Error(`texte : le caractère « ${c} » n'existe pas dans la police (lettres, chiffres, - + % . , ! ? :)`);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 7; y++) if ((dessin[6 - y] >> (4 - x)) & 1) cases.push([l * 6 + x, y, l]);
  });
  return { cases, largeur: lettres.length * 6 - 1 };
}

export const texte: FabriqueDeType = p => {
  let M = cubesDuMot('');
  const mot = () => String(typeof p.mot === 'function' ? p.mot() : (p.mot ?? ''));
  return {
    calme: 1,
    besoin: () => cubesDuMot(mot()).cases.length,
    place(i, s) {
      if (i === 0) M = cubesDuMot(mot());
      const c = M.cases[i];
      if (!c) return;
      const t = p.taille ?? 0.32,
        pas = p.pas ?? t * 1.07;
      s.p.set((p.x || 0) + (c[0] - (M.largeur - 1) / 2) * pas, (p.y || 0) + (c[1] - 3) * pas, p.z || 0);
      s.s.setScalar(t);
      s.g = 'lettre' + c[2];
    },
    info: i => (M.cases[i] ? p.survol?.({ lettre: M.cases[i][2], cube: i }) : undefined),
  };
};
