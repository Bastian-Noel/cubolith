/**
 * Fabrique les images de la documentation et du README, à partir de vraies scènes :  node outils/captures.mjs [filtre…]
 * Elles sont décrites dans captures/liste.mjs. Il faut Chrome, une carte graphique et ffmpeg.
 *
 * Le fond est transparent. Une image animée boucle sans couture : rien n'y dépend du temps, seulement de l'avancement `k`, de 0 à 1.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { IMAGES } from './captures/liste.mjs';
import { lancer } from './navigateur.mjs';
import { servir } from './serveur.mjs';

const executer = promisify(execFile);
const SORTIE = fileURLToPath(new URL('../docs/images/', import.meta.url));
const PORT = 8139;
/** Combien de navigateurs travaillent à la fois. */
const EQUIPE = 3;

/** Dans la page : crée la scène. */
async function installer({ pages, options, largeur, hauteur }) {
  const { scene } = await import('cubolith'),
    bloc = document.body.appendChild(document.createElement('div'));
  bloc.style.cssText = `width:${largeur}px;height:${hauteur}px`;
  window.s = scene(bloc, pages, { fond: false, mouvement: 'reduit', precharger: false, infobulle: false, ...options });
  window.t = window.GlaceScenes.at(-1);
}
/** Dans la page : dessine l'image k et la rend en PNG. */
function dessiner({ position, camera }) {
  window.t.voir(position);
  if (camera) window.s.regarder(camera);
  window.t.pas(1);
  return window.s.toile.toDataURL('image/png').split(',')[1];
}

async function fabriquer(navigateur, nom, image) {
  const { largeur = 640, hauteur = 420, densite = 1, images = 1, cadence = 20, position = () => 0, camera, qualite = 82 } = image,
    page = await navigateur.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: densite }),
    dossier = await mkdtemp(path.join(tmpdir(), 'cubolith-')),
    sortie = path.join(SORTIE, nom + '.webp');
  page.on('pageerror', e => console.log('ERREUR', nom, e.message));
  await page.goto(`http://127.0.0.1:${PORT}/tests/pages/vide.html?fige`);
  await page.evaluate(installer, { pages: [image.pages].flat(), options: image.options, largeur, hauteur });
  for (let i = 0; i < images; i++) {
    const k = i / images,
      png = await page.evaluate(dessiner, { position: position(k), camera: camera?.(k) });
    await writeFile(path.join(dossier, String(i).padStart(4, '0') + '.png'), png, 'base64');
  }
  await page.close();
  await mkdir(path.dirname(sortie), { recursive: true });
  const entree = ['-y', '-loglevel', 'error', '-framerate', String(cadence), '-i', path.join(dossier, '%04d.png')],
    codeur = images > 1 ? ['-c:v', 'libwebp_anim', '-loop', '0'] : ['-c:v', 'libwebp'];
  await executer('ffmpeg', [...entree, ...codeur, '-pix_fmt', 'yuva420p', '-quality', String(qualite), '-compression_level', '5', sortie]);
  await rm(dossier, { recursive: true });
  console.log(nom.padEnd(30), Math.round((await stat(sortie)).size / 1024) + ' Ko');
}

const filtres = process.argv.slice(2),
  file = Object.entries(IMAGES).filter(([nom]) => !filtres.length || filtres.some(f => nom.includes(f))),
  serveur = await servir(PORT);
await Promise.all(
  Array.from({ length: Math.min(EQUIPE, file.length) }, async () => {
    const navigateur = await lancer();
    for (let x = file.shift(); x; x = file.shift()) await fabriquer(navigateur, ...x);
    await navigateur.close();
  }),
);
serveur.close();
