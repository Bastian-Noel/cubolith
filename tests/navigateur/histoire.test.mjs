/** Une histoire qui défile : pages, événements, aller, retour à l'identique, données. */
import { PAGES, tester } from './outils.mjs';

tester(async ({ ok, ouvrir }) => {
  const g = await ouvrir(PAGES + 'histoire.html');
  const etat = () => g.evaluate(() => ({ etapes: window.etapes, pos: window.pos, cubes: h.stats().cubes }));
  const attendre = n => g.waitForFunction(n => Math.abs(window.pos - n) < 0.01, n, { timeout: 15000 });
  await g.waitForTimeout(500);
  ok('la première page est affichée', (await etat()).cubes === 21, JSON.stringify(await etat()));
  await g.evaluate(() => h.defilement.aller(1));
  await attendre(1);
  ok('aller mène à la page demandée, et « etape » le dit', (await etat()).etapes.at(-1) === 1, JSON.stringify(await etat()));
  await g.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await attendre(2);
  ok('le défilement mène à la dernière page', (await etat()).cubes === 21, JSON.stringify(await etat()));
  await g.evaluate(() => scrollTo(0, 0));
  await attendre(0);
  await g.evaluate(() => h.donnees('Colonnes', { valeurs: [1, 1, 1] }));
  await g.waitForTimeout(2500);
  ok('donnees change la page affichée', (await etat()).cubes === 3, JSON.stringify(await etat()));

  // le même passage, vu en avançant puis en reculant
  const f = await ouvrir(PAGES + 'histoire.html?fige');
  const ecart = await f.evaluate(() => {
    const s = window.Glace,
      lire = p => (s.voir(p), s.pas(1), s.cubes().map(c => [...c]));
    s.pas(2);
    const aller = [0.2, 0.5, 0.8].map(lire),
      retour = [0.8, 0.5, 0.2].map(lire).reverse();
    return Math.max(...aller.flatMap((L, k) => L.flatMap((c, i) => c.slice(0, 3).map((v, j) => Math.abs(v - retour[k][i][j])))));
  });
  ok('un passage se rejoue pareil dans les deux sens', ecart < 0.01, String(ecart));
});
