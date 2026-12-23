/** Les shaders, assemblés à partir des fichiers .glsl. `#pragma inclure x` insère le morceau x. */
import { BASE, inclure } from './commun';
import glace from './shaders/glace.glsl';
import banquise from './shaders/banquise.glsl';
import cubeVert from './shaders/cube.vert.glsl';
import cubeFrag from './shaders/cube.frag.glsl';
import eau from './shaders/eau.glsl';
import reliefMap from './shaders/relief.map.glsl';
import reliefFin from './shaders/relief.fin.glsl';
import sculptureMap from './shaders/sculpture.map.glsl';
import sculptureFin from './shaders/sculpture.fin.glsl';
import voileFrag from './shaders/voile.frag.glsl';
import merVert from './shaders/mer.vert.glsl';
import merFrag from './shaders/mer.frag.glsl';
import lamesVert from './shaders/lames.vert.glsl';
import lamesFrag from './shaders/lames.frag.glsl';

const MORCEAUX = { base: BASE, glace, banquise };

export const SHADERS = {
  glace,
  banquise,
  cube: { vert: cubeVert, frag: inclure(cubeFrag, MORCEAUX) },
  eau,
  reliefMap,
  reliefFin,
  sculptureMap,
  sculptureFin,
  voile: inclure(voileFrag, MORCEAUX),
  mer: { vert: merVert, frag: inclure(merFrag, MORCEAUX) },
  lames: { vert: lamesVert, frag: lamesFrag },
};

/** Options d'un bloc de glace calculé dans une boîte (banquise, eau, relief, sculptures). */
export interface OptionsBloc {
  /** La fonction de distance (GLSL) : doit définir `float map(vec3 p)` et `gS`. */
  map: string;
  /** Nombre de pas de la marche du rayon. */
  pas: number;
  /** Absorption de la glace (expression GLSL). */
  k: string;
  /** Mouillé, de 0 à 1 (expression GLSL). */
  mouille: string;
  /** Joints entre morceaux (banquise). */
  joints?: boolean;
  /** Code GLSL ajouté à la fin, qui modifie `c` et `a`. */
  fin?: string;
}

/** Fragment shader d'un bloc : même construction que le moteur d'origine, pour un rendu identique. */
export function fragmentBloc({ map, pas, k, mouille, joints = false, fin }: OptionsBloc): string {
  const neige = joints;
  return `varying vec3 vP;uniform vec3 uPos,uHalf;${BASE}${glace}${map}
 vec3 grad(vec3 p){const vec2 e=vec2(.014,-.014);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
 void main(){vec3 rd=normalize(vP-cameraPosition),ex=(uPos+sign(rd)*uHalf-vP)/rd;float far=min(ex.x,min(ex.y,ex.z)),t=0.,d=1.;
  for(int i=0;i<${pas};i++){d=map(vP+rd*t);if(d<.006||t>far)break;t+=d*.85;}
  if(d>.03||t>far)discard;vec3 p=vP+rd*t;float side=gS,ouvert=${neige ? 'smoothstep(0.,.42,gG)' : '1.'};vec3 n=grad(p);
  ${neige ? 'if(ouvert<1.){plein=true;n=normalize(mix(grad(p),n,ouvert));map(p);side=mix(gS,side,ouvert);plein=false;}' : ''}
  ${fin && map.includes('pente(') ? 'vec3 nm=n;lisse=true;n=normalize(mix(pente(p),n,.3));' : ''}
  vec3 r=refract(rd,n,1./1.24),q=p-n*.02;float T=.04;
  for(int i=0;i<9;i++){float m=-map(q+r*T);if(m<.008)break;T+=max(m,.04)*1.25;}
  vec3 n2=grad(q+r*T);
  ${
    neige
      ? `if(ouvert<1.){
   plein=true;float L=.04;for(int i=0;i<9;i++){float m=-map(q+r*L);if(m<.008)break;L+=max(m,.04)*1.25;}
   n2=normalize(mix(grad(q+r*L),n2,ouvert)+vec3(1e-4));T=mix(L,T,ouvert);plein=false;}`
      : ''
  }
  vec3 r2=refract(r,-n2,1.24);if(dot(r2,r2)<.1)r2=reflect(r,-n2);float a;
  vec3 c=glace(p,rd,n,q,r,T,side,p,n,-rd,n2,n2,r2,.37,${k},${neige || fin ? '0.' : 'uRouge'},${mouille},0.,a);
  ${neige ? 'c=mix(c,vec3(1.),smoothstep(.45,.95,n.y)*(.35+.4*noise(p*2.+9.)));a=1.;' : fin || 'a=min(1.,a+.15);'}
  gl_FragColor=vec4(c,a);profondeur(p);}`;
}

export const VERTEX_BLOC =
  'uniform vec3 uPos,uHalf;varying vec3 vP;void main(){vP=uPos+position*2.*uHalf;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}';
