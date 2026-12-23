/** Les exemples de la documentation : chaque réglage de page montré est accepté par la lib, sans erreur ni avertissement. */
import { readdirSync, readFileSync } from 'node:fs';
import { PAGES, tester } from './outils.mjs';

const RACINE = new URL('../../', import.meta.url),
  fichiers = ['README.md', ...readdirSync(new URL('docs/', RACINE)).map(f => `docs/${f}`)].filter(f => f.endsWith('.md'));

/** Le code d'une page complète, ou null si l'exemple n'en est pas une. */
function page(code) {
  const c = code.replace(/\s\/\/.*$/gm, '').trim(),
    montre = c.match(/^s\.montrer\((\{[\s\S]*\})\);?$/);
  if (/…/.test(c)) return null;
  if (montre) return montre[1];
  if (c.startsWith('{')) return c;
  // un morceau de page : on le complète avec deux groupes de cubes
  if (/^(colorier|transition|effet|materiau):/.test(c))
    return `{ type: 'matrice', groupes: [{ nom: 'a', matrice: { plan: [5, 8], remplir: 40 } }, { nom: 'perdus', matrice: '###', x: 5 }], ${c} }`;
  if (/^groupes:/.test(c)) return `{ type: 'matrice', ${c} }`;
  if (/^couleurs:/.test(c)) return `{ type: 'colonnes', valeurs: [1, 2], ${c} }`;
  return null;
}
/** Un même bloc peut montrer plusieurs écritures, l'une sous l'autre. */
const morceaux = code => code.split(/\n(?=(?:groupes|colorier|effet|materiau): |\{ type)/);
const exemples = fichiers.flatMap(f =>
  [...readFileSync(new URL(f, RACINE), 'utf8').matchAll(/```js\n([\s\S]*?)```/g)]
    .flatMap(m => morceaux(m[1]))
    .map(m => ({ f, code: page(m) }))
    .filter(e => e.code),
);

tester(async ({ ok, ouvrir }) => {
  const g = await ouvrir(PAGES + 'fond.html');
  const rates = await g.evaluate(async exemples => {
    const { scene } = await import('cubolith'),
      rates = [],
      avertir = console.warn;
    const bloc = document.createElement('div');
    bloc.style.cssText = 'width:320px;height:240px';
    document.body.append(bloc);
    const temperatures = Array.from({ length: 800 }, (_, i) => Math.sin(i / 58));
    for (const { f, code } of exemples) {
      const debut = `${f} : ${code.replace(/\s+/g, ' ').slice(0, 70)}`;
      console.warn = (...t) => /X4000/.test(t.join(' ')) || rates.push(`${debut} → ${t.join(' ').slice(0, 160)}`);
      try {
        const page = new Function('temperatures', `return (${code})`)(temperatures),
          // un passage a besoin d'une page de départ
          passage = page.association || page.effet || page.transition,
          depart = { type: 'matrice', groupes: [{ nom: 'perdus', matrice: { plan: [4, 3], remplir: 12 } }] },
          s = scene(bloc, passage ? [depart, page] : page, { precharger: false }),
          essai = GlaceScenes.at(-1);
        essai.pas(2);
        if (passage) for (const p of [0.3, 0.7, 1]) (essai.voir(p), essai.pas(1));
        s.detruire();
      } catch (e) {
        rates.push(`${debut} → ${e.message.slice(0, 200)}`);
      }
    }
    console.warn = avertir;
    return rates;
  }, exemples);
  ok(`${exemples.length} exemples acceptés`, exemples.length > 25 && !rates.length, '\n' + rates.join('\n'));

  // les extensions, telles que docs/etendre.md les montre
  const etendre = readFileSync(new URL('docs/etendre.md', RACINE), 'utf8');
  const glsl = etendre.match(/glsl: '(.*)'/)[1],
    motif = readFileSync(new URL('docs/fond.md', RACINE), 'utf8').match(/motif: \{ glsl: '(.*)' \}/)[1];
  const m = await g.evaluate(
    async ([glsl, motif]) => {
      const { scene } = await import('cubolith'),
        { fond } = await import('cubolith/fond');
      const bloc = document.createElement('div');
      bloc.style.cssText = 'width:320px;height:240px';
      document.body.append(bloc);
      try {
        const page = { type: 'colonnes', valeurs: [2, 3], materiau: 'marbre' };
        const s = scene(bloc, page, {
          materiaux: { marbre: { couleur: '#eeeeee', relief: 0.05, arrondi: 0.04, glsl } },
          precharger: false,
        });
        GlaceScenes.at(-1).pas(2);
        s.detruire();
        fond(bloc, { motif: { glsl: motif } }).detruire();
        return '';
      } catch (e) {
        return e.message;
      }
    },
    [glsl, motif],
  );
  ok('le matériau et le motif de la documentation se compilent', !m, m);
});
