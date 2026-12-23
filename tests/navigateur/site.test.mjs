/** Le site : chaque page s'ouvre sans erreur, ne déborde pas, et aucun lien interne n'est mort. */
import { readdirSync } from 'node:fs';
import { SITE, tester } from './outils.mjs';

const dossier = new URL('../../_site/', import.meta.url),
  pages = readdirSync(dossier, { recursive: true })
    .map(f => f.replaceAll('\\', '/'))
    .filter(f => f.endsWith('.html')),
  TAILLES = [
    [1280, 800],
    [390, 844],
  ];

tester(async ({ b, ok, surveiller }) => {
  const debords = [],
    liens = new Map(),
    file = pages.flatMap(p => TAILLES.map(t => [p, t]));
  const visiter = async () => {
    while (file.length) {
      const [page, [width, height]] = file.shift(),
        g = surveiller(await b.newPage({ viewport: { width, height } }));
      await g.goto(SITE + page);
      await g.waitForTimeout(page.startsWith('docs/') ? 50 : 900);
      if (await g.evaluate(() => document.documentElement.scrollWidth > innerWidth)) debords.push(`${page} à ${width}`);
      for (const l of await g.$$eval('a[href]', L => L.map(a => a.href))) if (l.startsWith(SITE)) liens.set(l, page);
      await g.close();
    }
  };
  await Promise.all([visiter(), visiter(), visiter()]);
  ok(`${pages.length} pages, rien ne déborde`, !debords.length, debords.join(', '));
  const textes = new Map(),
    morts = [];
  for (const [lien, page] of liens) {
    const [adresse, ancre] = lien.split('#');
    if (!textes.has(adresse))
      textes.set(
        adresse,
        fetch(adresse).then(async r => (r.ok ? r.text() : null)),
      );
    const texte = await textes.get(adresse);
    if (texte === null || (ancre && !texte.includes(`id="${decodeURIComponent(ancre)}"`)))
      morts.push(`${page} vers ${decodeURIComponent(lien.slice(SITE.length))}`);
  }
  ok(`${liens.size} liens internes, aucun mort`, !morts.length, morts.join(', '));
});
