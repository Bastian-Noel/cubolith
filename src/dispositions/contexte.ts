/** Ce que reçoit un type de page, pour ranger ses cubes. C'est aussi le contrat de `h.type(nom, (page, numero, ctx) => …)`. */
import type * as THREE from 'three';
import type { TypeDePage } from '../moteur/Monde';
import type { CubeEtat, HasardCube, Pose } from '../scene/etat';

export interface ContexteDeType {
  /** nombre de cubes du réservoir */ readonly N: number;
  /** premier des 12 morceaux perdus de la banquise (40) */ LOST: number;
  /** le hasard propre à chaque cube, toujours le même */ RND: HasardCube[];
  /** hauteur de la surface de l'eau */ SEA: number;
  /** l'axe vertical */ UP: THREE.Vector3;
  /** espacement par défaut entre deux cubes, en multiple de leur taille */ P: number;
  /** repère des lames : colonne et rangée → x et z */ CX(colonne: number): number;
  RZ(rangee: number): number;
  /** range le cube k d'un bloc de w × d cubes */ box(
    s: CubeEtat,
    k: number,
    w: number,
    d: number,
    taille: number,
    x: number,
    y: number,
    z: number,
    pas?: number,
  ): void;
  /** rang du cube i dans une liste de plages [début, fin[ */ rang(plages: any, i: number): number;
  /** une valeur, ou la fonction qui la rend */ val(v: any, ...a: any[]): any;
  /** centre des morceaux de banquise */ readonly HOME: THREE.Vector3[];
  /** les places de toutes les pages */ readonly POSES: Pose[];
  /** l'état affiché des cubes */ cubes: CubeEtat[];
  /** relief : l'état affiché, et un point sur une courbe */ readonly proj: any;
  surIle(...a: any[]): [number, number, number];
  /** sculptures : place de l'objet i */ lieu(i: number): any;
}

export type FabriqueDeType = (page: any, numero: number, ctx: ContexteDeType) => TypeDePage;
