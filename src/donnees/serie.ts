/** Une série qui avance : chaque nouvelle valeur entre à droite, la plus ancienne sort. Pour les pages « barres », « colonnes » et tout type qui lit `valeurs`. */
import type { ReglagesRecomposition } from '../moteur/Poses';

export interface OptionsSerie extends ReglagesRecomposition {
  /** combien de valeurs garder ; sans lui, autant qu'au départ */ max?: number;
}
export interface Serie {
  ajouter(...valeurs: number[]): void;
  readonly valeurs: readonly number[];
}
interface Cible {
  M: { pages: { nom?: string }[] };
  numero(x: string | number): number;
  donnees(x: string | number, nouvelles: Record<string, unknown>, comment?: ReglagesRecomposition): void;
}

export function creerSerie(cible: Cible, page: string | number, { max, duree = 0.7, force = 0, decalage = 0 }: OptionsSerie = {}): Serie {
  const p: any = cible.M.pages[cible.numero(page)];
  if (!Array.isArray(p.valeurs)) throw new Error(`serie : la page « ${p.nom ?? page} » n'a pas de « valeurs »`);
  let valeurs: number[] = [...p.valeurs];
  const taille = max ?? valeurs.length;
  if (!(taille >= 1)) throw new Error('serie : max doit valoir au moins 1');
  return {
    ajouter(...nouvelles) {
      const faux = nouvelles.find(v => !Number.isFinite(v));
      if (faux !== undefined) throw new Error(`serie.ajouter : « ${faux} » n'est pas un nombre`);
      valeurs = [...valeurs, ...nouvelles].slice(-taille);
      cible.donnees(page, { valeurs }, { duree, force, decalage });
    },
    get valeurs() {
      return valeurs;
    },
  };
}
