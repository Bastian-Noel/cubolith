/** Le catalogue s'ouvre sur chacune de ses entrées, sans erreur, et ses réglages agissent. */
import { SITE, tester } from './outils.mjs';
tester(async ({ ok, b, surveiller }) => {
  const ouvrir = async () => {
    const g = surveiller(await b.newPage({ viewport: { width: 1440, height: 860 } }));
    await g.goto(SITE + 'catalogue/index.html');
    await g.waitForFunction('window.catalogue');
    return g;
  };
  const onglets = await Promise.all([ouvrir(), ouvrir(), ouvrir()]),
    g = onglets[0],
    rates = [];
  const noms = await g.$$eval('nav button', L => L.map(x => x.dataset.nom)),
    file = [...noms];
  const visiter = async o => {
    while (file.length) {
      const n = file.shift();
      await o.click(`nav button[data-nom="${n}"]`);
      await o.waitForTimeout(250);
      const e = await o.textContent('#erreur'),
        vus = await o.evaluate(() => catalogue.stats().cubes);
      if (e || (!vus && n !== 'Sculptures')) rates.push(`${n} : ${e || 'aucun cube'}`);
    }
  };
  await Promise.all(onglets.map(visiter));
  await Promise.all(onglets.slice(1).map(o => o.close()));
  ok(`les ${noms.length} entrées s’ouvrent`, !rates.length, rates.join(' | '));
  await g.click('nav button[data-nom="Colonnes"]');
  await g.selectOption('#materiau', 'or');
  ok('le formulaire écrit dans le code', /materiau: 'or'/.test(await g.inputValue('#code')));
  await g.fill('#code', "{ type: 'colonnes', valeurs: [2, 2], }");
  await g.waitForTimeout(4500);
  ok(
    'le code tapé change la scène',
    (await g.evaluate(() => catalogue.stats().cubes)) === 4,
    String(await g.evaluate(() => catalogue.stats().cubes)),
  );
  await g.fill('#code', "{ type: 'colones', valeurs: [2] }");
  await g.waitForTimeout(700);
  ok('une faute de frappe est expliquée', /colonnes/.test(await g.textContent('#erreur')), await g.textContent('#erreur'));
  await g.fill('#code', "{ type: 'colonnes' valeurs: [2] }");
  await g.waitForTimeout(700);
  ok('une virgule oubliée aussi', /Ligne 1/.test(await g.textContent('#erreur')), await g.textContent('#erreur'));
  await g.close();
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(SITE + 'catalogue/index.html#Bois');
  await m.waitForTimeout(2500);
  ok('téléphone : rien ne dépasse en largeur', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
