/** Le temps avant la première image, matériau par matériau : surtout la compilation du shader. */
import { PAGES, tester } from './outils.mjs';
const LIMITE = 4000;
tester(async ({ ok, b }) => {
  const noms = [
      'glace',
      'verre',
      'gelee',
      'metal',
      'or',
      'cuivre',
      'bois',
      'pierre',
      'porcelaine',
      'plastique',
      'carton',
      'neige',
      'braise',
      'neon',
    ],
    lents = [];
  for (const nom of noms) {
    const g = await b.newPage({ viewport: { width: 640, height: 480 } });
    await g.goto(PAGES + 'vide.html');
    const ms = await g.evaluate(async nom => {
      const { scene } = await import('cubolith'),
        d = document.createElement('div');
      d.style.height = '480px';
      document.body.append(d);
      const t = performance.now(),
        s = scene(d, { type: 'colonnes', valeurs: [2, 3], materiau: nom }, { precharger: false });
      await s.image();
      return performance.now() - t;
    }, nom);
    console.log(nom.padEnd(12), Math.round(ms) + ' ms');
    if (ms > LIMITE) lents.push(nom);
    await g.close();
  }
  ok(`chaque matériau s’affiche en moins de ${LIMITE / 1000} s`, !lents.length, lents.join(', '));
});
