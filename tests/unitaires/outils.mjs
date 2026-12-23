/** Ce que les tests sans navigateur partagent. */
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { glsl } from '../../outils/greffons.mjs';

export const RACINE = fileURLToPath(new URL('../../', import.meta.url));

/** Un contrôle : une ligne dans la console, et un code de sortie 1 si l'un d'eux rate. */
export function ok(quoi, vrai, detail = '') {
  console.log(vrai ? 'ok   ' : 'ECHEC', quoi, detail);
  if (!vrai) process.exitCode = 1;
}
/** Le message de l'erreur que `f` lève. */
export function message(f) {
  try {
    f();
    return "pas d'erreur";
  } catch (e) {
    return e.message;
  }
}
/** Compile des morceaux internes de la lib et les charge. `exports` : ["export { eviter } from './animation/eviter'", …] */
export async function charger(nom, exports) {
  const dossier = path.join(RACINE, 'node_modules/.cache/cubolith'), // dans node_modules : l'import de « three » y marche
    outfile = path.join(dossier, nom + '.mjs');
  mkdirSync(dossier, { recursive: true });
  await build({
    stdin: { contents: exports.join(';'), resolveDir: path.join(RACINE, 'src'), loader: 'ts' },
    bundle: true,
    format: 'esm',
    external: ['three'],
    plugins: [glsl],
    outfile,
    define: { __DEV__: 'true' },
    logLevel: 'error',
  });
  return import(pathToFileURL(outfile));
}
