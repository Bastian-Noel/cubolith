/** npm run test:navigateur [noms…] : les tests dans Chrome, trois à la fois. Il faut une carte graphique, et le site fabriqué (npm run site). */
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { servir } from '../../outils/serveur.mjs';

const ici = fileURLToPath(new URL('.', import.meta.url)),
  PORT = 8135,
  /** Ils compilent beaucoup de shaders ou mesurent un temps : ils passent seuls, à la fin. */
  SEULS = ['catalogue', 'compilation'],
  tous = readdirSync(ici)
    .filter(f => f.endsWith('.test.mjs'))
    .map(f => f.replace('.test.mjs', '')),
  choix = process.argv.length > 2 ? process.argv.slice(2) : tous,
  rates = [];

function jouer(nom) {
  return new Promise(fin => {
    const debut = Date.now(),
      p = spawn(process.execPath, [`${nom}.test.mjs`], { cwd: ici, env: { ...process.env, PORT } });
    let texte = '';
    for (const sortie of [p.stdout, p.stderr]) sortie.on('data', d => (texte += d));
    const garde = setTimeout(() => p.kill(), 90000);
    p.on('close', code => {
      clearTimeout(garde);
      console.log(`${code === 0 ? 'ok   ' : 'ECHEC'} ${nom} (${Math.round((Date.now() - debut) / 1000)} s)`);
      if (code !== 0) {
        rates.push(nom);
        console.log(texte.replace(/^ok .*\n/gm, '').slice(0, 2500));
      }
      fin();
    });
  });
}

const serveur = await servir(PORT);
const file = choix.filter(n => !SEULS.includes(n));
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (file.length) await jouer(file.shift());
  }),
);
for (const nom of choix.filter(n => SEULS.includes(n))) await jouer(nom);
serveur.close();
console.log(rates.length ? `en échec : ${rates.join(', ')}` : `${choix.length} tests passés`);
process.exitCode = rates.length ? 1 : 0;
