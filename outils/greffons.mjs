/** Les greffons d'esbuild : les shaders en texte, et un Three.js réduit à ce que la lib utilise (pour la version tout compris). */
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compacter, compacterGabarits } from './compacter.mjs';

/** Inclut les fichiers .glsl comme du texte, sans commentaires ni espaces inutiles. */
export const glsl = {
  name: 'glsl',
  setup(b) {
    b.onLoad({ filter: /\.glsl$/ }, async ({ path }) => {
      return { contents: `export default ${JSON.stringify(compacter(await readFile(path, 'utf8')))};`, loader: 'js' };
    });
    b.onLoad({ filter: /[\\/](Materiaux|shaderMateriaux)\.ts$/ }, async ({ path }) => ({
      contents: compacterGabarits(await readFile(path, 'utf8')),
      loader: 'ts',
    }));
  },
};

const SHADERS = fileURLToPath(new URL('../node_modules/three/src/renderers/shaders/', import.meta.url));
/** Les shaders de Three.js que la lib peut demander : la matière simple (cadres de « cases ») et les fonds. */
const GARDES = ['meshbasic', 'background', 'backgroundCube', 'cube'];

function morceauxUtiles() {
  const vus = new Set(),
    lire = texte => {
      for (const [, nom] of texte.matchAll(/#include <(\w+)>/g)) {
        if (vus.has(nom)) continue;
        vus.add(nom);
        lire(readFileSync(`${SHADERS}ShaderChunk/${nom}.glsl.js`, 'utf8'));
      }
    };
  for (const nom of GARDES) lire(readFileSync(`${SHADERS}ShaderLib/${nom}.glsl.js`, 'utf8'));
  return vus;
}

/** Casque de réalité virtuelle : la lib ne s'en sert pas. Seul reste ce que WebGLRenderer interroge à chaque image. */
const SANS_CASQUE = `import { EventDispatcher } from '../../core/EventDispatcher.js';
export class WebXRManager extends EventDispatcher {
  constructor() { super(); this.enabled = false; this.isPresenting = false; }
  dispose() {} setAnimationLoop() {} getEnvironmentBlendMode() {} hasDepthSensing() { return false; }
}`;

export const troisLeger = {
  name: 'three-leger',
  setup(b) {
    const utiles = morceauxUtiles();
    b.onResolve({ filter: /^three$/ }, () => ({ path: fileURLToPath(new URL('../node_modules/three/src/Three.js', import.meta.url)) }));
    b.onLoad({ filter: /[\\/]ShaderChunk[\\/]\w+\.glsl\.js$/ }, ({ path }) =>
      utiles.has(path.match(/(\w+)\.glsl\.js$/)[1]) ? null : { contents: "export default '';" },
    );
    b.onLoad({ filter: /[\\/]ShaderLib[\\/]\w+\.glsl\.js$/ }, ({ path }) =>
      GARDES.includes(path.match(/(\w+)\.glsl\.js$/)[1]) ? null : { contents: "export const vertex = '', fragment = '';" },
    );
    b.onLoad({ filter: /[\\/]WebXRManager\.js$/ }, ({ path }) => ({ contents: SANS_CASQUE, resolveDir: path.replace(/[^\\/]+$/, '') }));
  },
};
