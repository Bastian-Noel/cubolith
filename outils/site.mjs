/**
 * Fabrique le site dans _site/ :  node outils/site.mjs   (après `npm run construire`)
 *   site/        l'accueil, les démos, le catalogue et l'éditeur, copiés tels quels
 *   docs/*.md    la documentation, convertie en pages (voir documentation.mjs)
 *   lib/         la lib fabriquée et Three.js
 */
import { cp, mkdir, rm } from 'node:fs/promises';
import { documentation } from './documentation.mjs';

const ICI = new URL('../', import.meta.url),
  SITE = new URL('_site/', ICI);
const copier = (de, vers) => cp(new URL(de, ICI), new URL(vers, SITE), { recursive: true });

await rm(SITE, { recursive: true, force: true });
await copier('site/', './');
await mkdir(new URL('lib/', SITE), { recursive: true });
await Promise.all([
  copier('dist/cubolith.min.js', 'lib/cubolith.min.js'),
  copier('dist/fond.min.js', 'lib/fond.min.js'),
  copier('node_modules/three/build/three.module.min.js', 'lib/three.module.min.js'),
  copier(
    'node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2',
    'polices/bricolage-grotesque.woff2',
  ),
  copier('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', 'polices/jetbrains-mono.woff2'),
  copier('node_modules/@fontsource-variable/bricolage-grotesque/LICENSE', 'polices/LICENCE-bricolage-grotesque.txt'),
  copier('node_modules/@fontsource-variable/jetbrains-mono/LICENSE', 'polices/LICENCE-jetbrains-mono.txt'),
  copier('dist/LICENSE-three.txt', 'lib/LICENSE-three.txt'),
  copier('docs/images/', 'images/'),
  copier('docs/schemas/', 'schemas/'),
]);
console.log(`site : ${await documentation(new URL('docs/', ICI), new URL('docs/', SITE))} pages de documentation, dans _site/`);
