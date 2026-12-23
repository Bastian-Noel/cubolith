/** Ce que tous les shaders partagent : le bruit, le grand chiffre et le fond, que la glace déforme. */
import commun from './shaders/commun.glsl';
import chiffre from './shaders/chiffre.glsl';
import courbes from '../fond/shaders/courbes.glsl';

export const BASE = [commun, chiffre, courbes].join('\n');

/** Vertex shader des quadrilatères plein écran. */
export const PLEIN_ECRAN = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

/** Remplace chaque `#pragma inclure x` par le morceau x. */
export const inclure = (texte: string, morceaux: Record<string, string>): string =>
  texte.replace(/#pragma inclure (\w+)/g, (_, nom: string) => morceaux[nom]);
