/**
 * Compile la lib :  node construire.mjs [--surveiller]
 *   dist/cubolith.js             lisible, pour développer
 *   dist/cubolith.min.js         minifié (Three.js à part)
 *   dist/cubolith.bundle.min.js  minifié, Three.js compris
 *   dist/fond.min.js             le fond seul (Three.js à part)
 *   dist/types/               les types
 */
import * as esbuild from 'esbuild';
import { copyFileSync, readFileSync, rmSync } from 'node:fs';
import { glsl, troisLeger } from './outils/greffons.mjs';
import { fabriquerTypes } from './outils/types.mjs';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const commun = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  legalComments: 'none',
  banner: { js: `/*! cubolith ${version} | © 2026 Bastian NOEL | GPL-3.0-or-later | https://www.gnu.org/licenses/gpl-3.0.html */` },
};
const fond = { ...commun, entryPoints: ['src/fond/index.ts'], external: ['three'], plugins: [glsl] };
const sorties = [
  { ...commun, outfile: 'dist/cubolith.js', external: ['three'], plugins: [glsl], define: { __DEV__: 'true' } },
  { ...commun, outfile: 'dist/cubolith.min.js', external: ['three'], plugins: [glsl], define: { __DEV__: 'false' }, minify: true },
  {
    ...commun,
    banner: {
      js: `${commun.banner.js}\n/*! Contient Three.js | © 2010-2024 Three.js Authors | MIT | https://github.com/mrdoob/three.js/blob/dev/LICENSE */`,
    },
    outfile: 'dist/cubolith.bundle.min.js',
    plugins: [glsl, troisLeger],
    define: { __DEV__: 'false' },
    minify: true,
  },
  { ...fond, outfile: 'dist/fond.min.js', define: { __DEV__: 'false' }, minify: true },
];

rmSync(new URL('./dist', import.meta.url), { recursive: true, force: true }); // pas de reste d'une version passée
if (process.argv.includes('--surveiller')) {
  for (const o of sorties) await (await esbuild.context(o)).watch();
  console.log('surveillance…');
} else {
  await Promise.all(
    sorties.map(async o => {
      const { metafile } = await esbuild.build({ ...o, metafile: true });
      console.log(o.outfile, (metafile.outputs[o.outfile].bytes / 1024).toFixed(1) + ' Ko');
    }),
  );
  fabriquerTypes();
  copyFileSync('node_modules/three/LICENSE', 'dist/LICENSE-three.txt'); // Three.js est compris dans cubolith.bundle.min.js
  console.log('types : dist/types/');
}
