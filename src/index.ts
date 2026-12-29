/** Porte d'entrée de la lib : ce qui est exporté ici est public, le reste est interne. */
export { histoire, scene, MER } from './histoire';
export { Defilement } from './connecteurs/Defilement';
export type { EvenementsDefilement, OptionsDefilement } from './connecteurs/Defilement';
export { Pointeur } from './connecteurs/Pointeur';
export type { EvenementsPointeur, OptionsPointeur, Point } from './connecteurs/Pointeur';
export { Horloge } from './connecteurs/Horloge';
export type { EvenementsHorloge, OptionsHorloge } from './connecteurs/Horloge';
export { Etiquettes } from './interface/Etiquettes';
export type { ContexteEtiquette, OptionsEtiquettes, PlaceEtiquette } from './interface/Etiquettes';
export { fond } from './fond/seul';
export type { FondSeul, OptionsFond } from './fond/seul';
export type { MotifFond, ReglagesFond } from './fond/reglages';
export { lireEffets, nomsEffets, registrerEffet } from './animation/Effets';
export type { Effet, ContexteEffet, Depart, SpecEffet } from './animation/Effets';
export { associer, hongrois } from './animation/Association';
export { lireTransition } from './animation/Transition';
export type { ResultatAssociation } from './animation/Association';
export type { ReglagesTransition } from './animation/Transition';
export type {
  OptionsHistoire,
  OptionsMoteur,
  OptionsScene,
  Commandes,
  Scene,
  PageSurface,
  PageAnneau,
  PageTexte,
  PageLibre,
  Histoire,
  Page,
  PageMatrice,
  PageColonnes,
  PageBarres,
  PageNuee,
  PageTas,
  PagePiles,
  PageCases,
  PageCarte,
  PageLames,
  PageRelief,
  PageSculptures,
  PageBanquise,
  PageConnue,
  GroupeCubes,
  Couleurs,
  Couleur,
  CameraReglages,
  Etiquette,
  EvenementsHistoire,
  Statistiques,
} from './api';
export type { ContexteDeType, FabriqueDeType } from './dispositions/contexte';
export type { OptionsSerie, Serie } from './donnees/serie';
export type { ReglagesRecomposition } from './moteur/Poses';
export type { OptionsFilm } from './interface/film';
export type { Materiau } from './materiaux/Materiaux';
export type { RegleCouleur, ReglageCouleur, ReglageMateriau } from './dispositions/CouleurCube';
