/** Les objets 3D de la scène autres que les cubes : banquise, eau, relief (montagne), sculptures, mer, voile de la coupe, et le fond.
 *  Chacun est un bloc de glace calculé dans une boîte, ou un plan plein écran. */
import * as THREE from 'three';
import { PLEIN_ECRAN } from '../rendu/commun';
import { SHADERS, VERTEX_BLOC, fragmentBloc } from '../rendu/shaders';
import { V, C } from '../scene/etat';
import { creerFond, ONDES } from '../fond/Fond';
import { creerCadres } from './Cadres';
import { suggestion } from '../outils/messages';
import { type Monde, type Onde } from '../moteur/Monde';

type Bloc = THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
/** Les formes de sculpture, dans l'ordre du shader. */
export const FORMES = ['arbre', 'ble', 'cloche', 'velo', 'maison', 'eolienne'];

export function creerObjets(M: Monde) {
  const { scene, U, renderer, etapes, index } = M;
  const bloc = (map: string, loop: number, k: string, wet: string, snow: 0 | 1, fin?: string): Bloc =>
    new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.ShaderMaterial({
        uniforms: { ...U, uPos: { value: V() }, uHalf: { value: V(1, 1, 1) } },
        defines: { ...M.fond.constantes },
        transparent: true,
        vertexShader: VERTEX_BLOC,
        fragmentShader: fragmentBloc({ map, pas: loop, k, mouille: wet, joints: !!snow, fin }),
      }),
    );
  // cases vides du type « cases » : une case par jour prévu
  const cadres = creerCadres(scene, etapes[index.cases]);
  const berg = bloc(SHADERS.banquise, 56, '.62', '0.', 1);
  berg.material.uniforms.uHalf.value.copy(U.uBB.value);
  berg.frustumCulled = false;
  berg.renderOrder = 1;
  scene.add(berg);
  const eauM = bloc(SHADERS.eau, 40, 'mix(2.2,.72,uLiq)', 'max(.15,uLiq)', 0);
  // la montagne de « Projection » : une marche par jour de gel, dans la même glace que la banquise
  const mont = bloc(SHADERS.reliefMap, 64, '1.5', '0.', 0, SHADERS.reliefFin);
  // les sculptures du type « sculptures »
  const ART: Bloc[] = (etapes[index.sculptures]?.page.objets || []).map(({ couleur, lacet = 0, forme }) => {
    if (!FORMES.includes(forme)) throw new Error(`sculptures : forme « ${forme} » inconnue. ${suggestion(String(forme), FORMES)}`);
    const m = bloc(SHADERS.sculptureMap, 60, '1.5', '0.', 0, SHADERS.sculptureFin);
    Object.assign(m.material.uniforms, {
      uObj: { value: FORMES.indexOf(forme) },
      uEch: { value: 1 },
      uPousse: { value: 0 },
      uLacet: { value: lacet },
      uTein: { value: C(couleur) },
    });
    m.userData.lacet = lacet;
    m.frustumCulled = false;
    m.renderOrder = 3;
    scene.add(m);
    return m;
  });
  // la surface vue en coupe : un voile sur ce qui trempe et un liseré clair
  const voile = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: U,
      defines: { ...M.fond.constantes },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: PLEIN_ECRAN,
      fragmentShader: SHADERS.voile,
    }),
  );
  voile.frustumCulled = false;
  voile.renderOrder = 8;
  scene.add(voile);
  mont.frustumCulled = false;
  mont.renderOrder = 1;
  scene.add(mont);
  eauM.frustumCulled = false;
  eauM.renderOrder = 3;
  scene.add(eauM);
  const mer = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: U,
      defines: { ...M.fond.constantes },
      transparent: true,
      depthWrite: false,
      vertexShader: SHADERS.mer.vert,
      fragmentShader: SHADERS.mer.frag,
    }),
  );
  mer.frustumCulled = false;
  mer.renderOrder = 4;
  scene.add(mer);
  // le fond : son terrain est lu par la glace, il est donc calculé même quand la scène est transparente
  M.ondes.push(...Array.from({ length: ONDES }, (): Onde => ({ t: -1, o: V(), e: V(0, 0, -1), f: new THREE.Vector4(0, 0, 0, -1) })));
  const fond = creerFond(
    renderer,
    U,
    M.ondes.map(o => o.e),
    M.fond,
  );
  fond.plan.visible = !M.hote.transparent;
  scene.add(fond.plan);
  return { berg, eauM, mont, ART, voile, mer, fond, cadres };
}
export type Objets = ReturnType<typeof creerObjets>;
