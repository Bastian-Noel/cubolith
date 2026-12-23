/**
 * Petit serveur de fichiers, pour développer et tester :  node outils/serveur.mjs [port]
 *   /cubolith/…   le site fabriqué (_site), à la même adresse que sur GitHub Pages
 *   /…            le dossier du projet (pages de test, dist, node_modules)
 */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

/** Le fichier demandé, ou null s'il sort du projet. */
function trouver(adresse) {
  let chemin = decodeURIComponent(new URL(adresse, 'http://x').pathname);
  if (chemin.endsWith('/')) chemin += 'index.html';
  const fichier = path.join(RACINE, chemin.replace(/^\/cubolith\//, '/_site/'));
  return fichier.startsWith(RACINE) ? fichier : null;
}

export function servir(port = 8134) {
  const serveur = http.createServer(async (demande, reponse) => {
    try {
      const fichier = trouver(demande.url),
        contenu = await readFile(fichier);
      reponse.writeHead(200, { 'content-type': TYPES[path.extname(fichier)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      reponse.end(contenu);
    } catch {
      reponse.writeHead(404).end('introuvable');
    }
  });
  return new Promise((pret, echec) => serveur.once('error', echec).listen(port, '127.0.0.1', () => pret(serveur)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = +(process.argv[2] ?? 8134);
  await servir(port);
  console.log(`http://127.0.0.1:${port}/cubolith/`);
}
