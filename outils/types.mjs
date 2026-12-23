/** Fabrique dist/types/, puis ajoute « .js » aux imports relatifs : sans cela, les projets réglés sur « nodenext » refusent ces types. */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function fabriquerTypes(dossier = 'dist/types') {
  execSync('npx tsc -p tsconfig.json', { stdio: 'inherit' });
  for (const nom of readdirSync(dossier, { recursive: true }).filter(f => f.endsWith('.d.ts'))) {
    const fichier = path.join(dossier, nom),
      complet = chemin => chemin + (existsSync(path.join(path.dirname(fichier), chemin + '.d.ts')) ? '.js' : '/index.js'),
      texte = readFileSync(fichier, 'utf8');
    writeFileSync(
      fichier,
      texte.replace(/((?:from|import)\s*\(?\s*['"])(\.[^'"]*)(['"])/g, (tout, a, chemin, b) =>
        chemin.endsWith('.js') ? tout : a + complet(chemin) + b,
      ),
    );
  }
}
