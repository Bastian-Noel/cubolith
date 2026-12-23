/** npm test : tous les tests sans navigateur, en même temps. */
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ici = fileURLToPath(new URL('.', import.meta.url));

function jouer(fichier) {
  return new Promise(fin => {
    const p = spawn(process.execPath, [fichier], { cwd: ici });
    let texte = '';
    for (const sortie of [p.stdout, p.stderr]) sortie.on('data', d => (texte += d));
    p.on('close', code => {
      const lignes = texte.trim().split('\n'),
        bonnes = lignes.filter(l => l.startsWith('ok'));
      if (code) console.log(`ECHEC ${fichier}\n${lignes.filter(l => !bonnes.includes(l)).join('\n')}`);
      else console.log(`ok    ${fichier} (${bonnes.length} contrôles)`);
      fin(code);
    });
  });
}
const codes = await Promise.all(
  readdirSync(ici)
    .filter(f => f.endsWith('.test.mjs'))
    .map(jouer),
);
process.exitCode = codes.some(Boolean) ? 1 : 0;
