// Lancé par `npm version patch|minor|major` : refuse de changer de version si CHANGELOG.md n'a pas d'entrée « ## [x.y.z] » pour la nouvelle.
// Usage : écris d'abord l'entrée dans CHANGELOG.md, puis `npm version minor`. (npm écrit le numéro dans package.json avant d'appeler ce script.)
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const historique = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
if (!historique.includes(`## [${version}]`)) {
  console.error(
    `CHANGELOG.md n'a pas d'entrée pour la version ${version}.\nAjoute « ## [${version}] : …» (Ajouté / Modifié / Corrigé), puis relance « npm version ».`,
  );
  process.exit(1);
}
console.log(`version ${version} : entrée trouvée dans CHANGELOG.md`);
