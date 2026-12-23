/** L'éditeur de vues répond aux gestes, et le code qu'il donne dit la même chose que l'image. */
import { PAGES, SITE, tester } from './outils.mjs';

/** Dans la page : un point de l'écran situé sur le bloc `nom`, au plus près de son milieu. */
const chercherBloc = nom => {
  const { w, h } = editeur.ecran,
    r = document.getElementById('scene').getBoundingClientRect(),
    L = [];
  for (let x = -0.95; x < 1; x += 0.05) for (let y = -0.95; y < 1; y += 0.05) if (editeur.toucher(x, y).info === nom) L.push([x, y]);
  if (!L.length) return null;
  const mx = L.reduce((a, p) => a + p[0], 0) / L.length,
    my = L.reduce((a, p) => a + p[1], 0) / L.length,
    loin = p => Math.hypot(p[0] - mx, p[1] - my),
    m = L.reduce((a, p) => (loin(p) < loin(a) ? p : a));
  return [r.left + ((m[0] + 1) / 2) * w, r.top + ((1 - m[1]) / 2) * h];
};
/** Dans une page neuve : exécute le code copié et rend ce qu'il affiche. */
const executer = async ([code, w, h]) => {
  const d = document.createElement('div');
  d.id = 'bloc';
  d.style.cssText = `width:${w}px;height:${h}px`;
  document.body.append(d);
  const texte = code.replace("'cubolith'", `'${location.origin}/dist/cubolith.js'`) + '\nexport { s };',
    { s } = await import(URL.createObjectURL(new Blob([texte], { type: 'text/javascript' })));
  await new Promise(r => setTimeout(r, 1500));
  return { oeil: s.regarder(), p: s.projeter(1, 1, 1) };
};

tester(async ({ ok, b, surveiller }) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] }),
    g = surveiller(await c.newPage());
  const pret = () => g.waitForFunction('window.editeur && editeur.stats().images > 3');
  await g.goto(SITE + 'catalogue/editeur.html');
  await pret();

  const code = async () => (0, eval)('(' + (await g.inputValue('#code')) + ')'),
    boite = await g.locator('#scene').boundingBox(),
    vide = [boite.x + 30, boite.y + boite.height - 30],
    oeil = () => g.evaluate(() => editeur.regarder()),
    cubes = () => g.evaluate(() => editeur.stats().cubes),
    erreur = () => g.textContent('#erreur'),
    surBloc = nom => g.evaluate(chercherBloc, nom);
  const glisser = async (x, y, dx, dy, o = {}) => {
    await g.mouse.move(x, y);
    await g.mouse.down(o);
    await g.mouse.move(x + dx, y + dy, { steps: 6 });
    await g.mouse.up(o);
    await g.waitForTimeout(80);
  };
  const place = async () => {
    const G = (await code()).groupes[1];
    return [G.x ?? 0, G.y ?? 0, G.z ?? 0];
  };

  // tout premier geste, cadrage encore automatique : seul le bloc bouge
  const p0 = await surBloc('petit'),
    g0 = await surBloc('grand');
  await glisser(...p0, -60, -60);
  const p1 = await surBloc('petit'),
    g1 = await surBloc('grand');
  ok(
    'premier geste : le bloc suit la souris',
    Math.hypot(p1[0] - p0[0] + 60, p1[1] - p0[1] + 60) < 35,
    `${Math.round(p1[0] - p0[0])}, ${Math.round(p1[1] - p0[1])}`,
  );
  ok(
    'premier geste : l’autre bloc ne bouge pas',
    Math.hypot(g1[0] - g0[0], g1[1] - g0[1]) < 30,
    `${Math.round(g1[0] - g0[0])}, ${Math.round(g1[1] - g0[1])}`,
  );
  await g.click('#annuler');
  await g.click('#vues button >> nth=1');
  await g.waitForTimeout(600);
  await g.$$eval('details', L => L.forEach(d => (d.open = true)));
  const lue = await g.inputValue('#c-camera label:nth-child(3) input[type=number]');
  ok('le champ Distance suit la vue choisie', Math.abs(lue - (await oeil()).distance) < 0.02, `${lue} pour ${(await oeil()).distance}`);
  await g.click('#vues button >> nth=0');
  await g.waitForTimeout(600);

  // la caméra
  await glisser(...vide, 100, 40);
  let v = await code();
  ok('glisser dans le vide tourne la caméra', v.camera.tour === -12 && v.camera.hauteur === 36, JSON.stringify(v.camera));
  ok('l’image suit le code', (await oeil()).tour === v.camera.tour);
  const avant = await oeil();
  await g.mouse.move(...vide);
  await g.mouse.wheel(0, 100);
  await g.waitForTimeout(450);
  v = await code();
  ok(
    'la molette éloigne, sans saut',
    v.camera.distance > avant.distance && v.camera.distance < avant.distance * 1.2,
    `${avant.distance} puis ${v.camera.distance}`,
  );
  const milieu = () => g.evaluate(() => editeur.projeter(0, 0, 0).y),
    haut = await milieu();
  await glisser(...vide, 144, -40, { button: 'right' });
  ok('… vers le haut aussi', Math.abs((await milieu()) - haut + 40) < 12, `${haut} puis ${await milieu()}`);
  const d = (await code()).camera.decalage - v.camera.decalage;
  ok('le clic droit décale de ce qu’on a glissé', Math.abs(d - 144 / boite.width) < 0.01, String(d));

  // un bloc suit la souris
  const p = await surBloc('petit'),
    A = await place();
  await glisser(...p, -90, -60);
  const B = await place(),
    q = await surBloc('petit');
  ok('glisser un bloc le déplace dans le code', A.join() !== B.join(), `${A} puis ${B}`);
  ok(
    'le bloc suit la souris',
    q && Math.hypot(q[0] - p[0] + 90, q[1] - p[1] + 60) < 40,
    q && `${Math.round(q[0] - p[0])}, ${Math.round(q[1] - p[1])}`,
  );
  ok('le bloc touché est choisi', (await g.textContent('#blocs [aria-pressed=true]')) === 'petit');
  const f = await g.$eval('#poignees g[data-axe="1"] circle', e => {
    const r = e.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  });
  await glisser(...f, 25, -70);
  const C = await place();
  ok('une flèche ne bouge que son axe', C[0] === B[0] && C[2] === B[2] && C[1] > B[1], `${B} puis ${C}`);

  // annuler, rétablir, clavier
  await g.keyboard.press('Control+z');
  ok('Ctrl+Z annule un geste entier', (await place()).join() === B.join());
  await g.click('#retablir');
  ok('Rétablir le remet', (await place()).join() === C.join());
  await g.focus('#scene');
  await g.keyboard.press('ArrowRight');
  ok('les flèches du clavier déplacent le bloc', (await place()).join() !== C.join());

  // la forme d'un bloc
  const n = await cubes();
  await g.click('#grille button >> nth=0');
  await g.waitForTimeout(250);
  ok('la grille retire un cube', (await cubes()) === n - 1, `${n} puis ${await cubes()}`);
  await g.click('[data-t=h1]');
  await g.click('[data-t=w1]');
  await g.waitForTimeout(250);
  const matrice = (await code()).groupes[1].matrice;
  ok('un étage et une colonne s’ajoutent', matrice === '.##/###|.##/###', matrice);
  await g.click('#ajouter');
  await g.waitForTimeout(250);
  ok('un bloc s’ajoute', (await code()).groupes.length === 3 && !(await erreur()));

  // les vues
  await g.selectOption('#forme', 'Anneau');
  await g.waitForTimeout(500);
  ok('une forme devient une nouvelle vue', (await code()).type === 'anneau' && (await g.$$('#vues button')).length === 3);
  const rates = [];
  for (const nom of await g.$$eval('#forme option', L => L.map(o => o.value).filter(Boolean))) {
    await g.selectOption('#forme', nom);
    await g.waitForTimeout(350);
    await glisser(...vide, 20, 5);
    if (await erreur()) rates.push(`${nom} : ${await erreur()}`);
    await g.click('#supprimer');
  }
  ok('chaque forme s’ouvre et tourne', !rates.length, rates.join(' | '));
  for (const nom of ['Sculptures', 'Cases']) {
    await g.selectOption('#forme', nom);
    await g.waitForTimeout(600);
    ok(`${nom} : pas de réglage de place sans effet`, !(await g.isVisible('#c-element')) && !(await g.$$('#poignees g')).length);
    await g.click('#supprimer');
  }
  await g.fill('#code', "{ type: 'colonnes', valeurs: [2, oups] }");
  await g.waitForTimeout(700);
  ok('un code faux est refusé avec un message', (await erreur()).length > 5, await erreur());

  ok('… et la ligne fausse est marquée', (await g.$$('#couleurs .fausse')).length === 1);
  await g.click('#aide');

  // le code en couleurs
  await g.click('#vues button >> nth=0');
  await g.waitForTimeout(500);
  ok(
    'la copie colorée dit le même texte',
    (await g.$$eval('#couleurs div', L => L.map(d => d.textContent.replace(/^ $/, '')).join('\n'))) === (await g.inputValue('#code')),
  );
  const marque = () => g.$$eval('#couleurs .choisie', L => L.map(d => d.textContent).join(' '));
  ok('les lignes du bloc choisi sont marquées', /grand/.test(await marque()) && !/petit/.test(await marque()), await marque());
  await g.evaluate(() => {
    const c = document.getElementById('code'),
      i = c.value.indexOf("'petit'");
    c.focus();
    c.setSelectionRange(i, i);
    c.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  ok(
    'cliquer dans le code choisit le bloc',
    /petit/.test(await marque()) && (await g.textContent('#blocs [aria-pressed=true]')) === 'petit',
  );
  await g.click('#materiaux [data-m=or]');
  ok('une pastille change le matériau du bloc', (await code()).groupes[1].materiau === 'or');
  await g.fill('#code', (await g.inputValue('#code')).replace("'or'", "'verre'"));
  await g.waitForTimeout(700);
  ok('taper dans le code change les réglages', (await g.textContent('#nom-materiau')) === 'verre', await g.textContent('#nom-materiau'));
  await g.click('#aide');
  await g.locator('#grille').scrollIntoViewIfNeeded();
  const [c0, c1] = await Promise.all([0, 1].map(i => g.locator('#grille button').nth(i).boundingBox())),
    av = (await code()).groupes[1].matrice;
  await glisser(c0.x + 10, c0.y + 10, c1.x - c0.x, 0);
  ok(
    'la grille se peint en glissant',
    (await code()).groupes[1].matrice !== av && (await code()).groupes[1].matrice.startsWith('##'),
    `${av} puis ${(await code()).groupes[1].matrice}`,
  );
  await g.click('#toutes');
  ok('le code complet est affiché', /^import/.test(await g.inputValue('#code')) && (await g.$eval('#code', c => c.readOnly)));
  await g.click('#une');

  // copier, puis utiliser le code dans une page neuve
  await g.click('#vues button >> nth=0');
  await g.waitForTimeout(500);
  const voulu = await oeil(),
    point = await g.evaluate(() => editeur.projeter(1, 1, 1));
  await g.click('#copier');
  const copie = await g.evaluate(() => navigator.clipboard.readText()),
    h = await c.newPage();
  ok('le code copié importe cubolith', /from 'cubolith'/.test(copie));
  ok('le code copié dit toujours sa distance', copie.split('camera:').length === copie.split('distance:').length);
  await h.goto(PAGES + 'vide.html');
  const lu = await h.evaluate(executer, [copie, boite.width, boite.height]);
  ok(
    'le code copié donne le même cadrage',
    Object.keys(voulu).every(k => Math.abs(voulu[k] - lu.oeil[k]) < 0.002),
    JSON.stringify([voulu, lu.oeil]),
  );
  ok('… et la même image', Math.hypot(lu.p.x - point.x, lu.p.y - point.y) < 6, JSON.stringify([point, lu.p]));
  await h.close();

  await g.click('#lire');
  await g.waitForTimeout(5200);
  ok('la lecture passe aux vues suivantes', (await g.evaluate(() => editeur.page)) >= 1);
  await g.click('#lire');
  await g.reload();
  await pret();
  ok('le travail est gardé au rechargement', (await code()).groupes?.length === 3);

  await g.setViewportSize({ width: 390, height: 844 });
  await g.waitForTimeout(400);
  ok('rien ne déborde sur téléphone', (await g.evaluate(() => document.documentElement.scrollWidth)) <= 390);
});
