/**
 * Les types de page : chacun range les cubes à sa façon. `place(i, s)` donne la place du cube i dans l'état s.
 * Pour en ajouter un : `h.type('mon-type', (page, numero, ctx) => ({ place(i, s) { … } }))` ; `ctx` est décrit dans contexte.ts.
 */
import type { TypeDePage } from '../moteur/Monde';
import type { ContexteDeType, FabriqueDeType } from './contexte';
import { typeMatrice } from './Matrice';
import { anneau } from './types/anneau';
import { banquise } from './types/banquise';
import { barres } from './types/barres';
import { carte } from './types/carte';
import { cases } from './types/cases';
import { colonnes } from './types/colonnes';
import { lames } from './types/lames';
import { libre } from './types/libre';
import { nuee } from './types/nuee';
import { piles } from './types/piles';
import { relief } from './types/relief';
import { sculptures } from './types/sculptures';
import { surface } from './types/surface';
import { tas } from './types/tas';
import { texte } from './types/texte';

const matrice: FabriqueDeType = (p, n, ctx) => typeMatrice(p, n, { POSES: () => ctx.POSES, RND: ctx.RND });

export const TYPES: Record<string, FabriqueDeType> = {
  matrice,
  tas,
  piles,
  barres,
  colonnes,
  nuee,
  cases,
  carte,
  surface,
  anneau,
  texte,
  libre,
  lames,
  relief,
  sculptures,
  banquise,
};

/** Construit la fabrique d'un nom de type ; les types du site passent après ceux de la lib. */
export const typeDePage = (nom: string, ajoutes: Record<string, FabriqueDeType>, page: any, n: number, ctx: ContexteDeType): TypeDePage =>
  (TYPES[nom] ?? ajoutes[nom])(page, n, ctx);
