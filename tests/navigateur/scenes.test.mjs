/** Plusieurs scènes dans une page : données en direct, évitement, export, accessibilité, arrêt. */
import { PAGES, tester } from './outils.mjs';
tester(async ({ ok, ouvrir }) => {
  // ── temps arrêté : les places ──
  const g = await ouvrir(PAGES + 'scenes.html' + '?fige');
  const nb = await g.evaluate(() => {
    GlaceScenes.forEach(s => s.pas(30));
    return GlaceScenes.map(s => s.stats().cubes);
  });
  ok('sept scènes vivent dans la même page', nb.length === 7, nb.join());
  ok(
    'colonnes 3+5+2+7+4 = 21 cubes ; grille 9×9 = 81 ; nuées 20 et 5',
    nb[0] === 21 && nb[3] === 81 && nb[5] === 20 && nb[6] === 5,
    nb.join(),
  );
  const cadre = await g.evaluate(() =>
    ['a', 'b', 'c', 'd'].map(k => {
      const n = 'abcd'.indexOf(k),
        t = S[k].toile,
        r = t.getBoundingClientRect();
      const L = GlaceScenes[n]
        .cubes()
        .filter(c => c[3] > 0)
        .map(c => S[k].projeter(c[0], c[1], c[2]));
      return L.every(p => {
        const x = p.x ?? p[0],
          y = p.y ?? p[1];
        return x > 0 && x < r.width && y > 0 && y < r.height;
      });
    }),
  );
  ok('le cadrage automatique garde tous les cubes dans l’image', cadre.every(Boolean), cadre.join());
  const etiquettes = await g.evaluate(() => ['a', 'b'].map(k => S[k].toile.getAttribute('aria-label')));
  ok(
    'chaque scène est décrite aux lecteurs d’écran',
    /Ventes : 3 ; 5 ; 2/.test(etiquettes[0]) && /éolien 30/.test(etiquettes[1]),
    etiquettes.join(' | '),
  );

  // plus de 150 cubes, puis retour aux refus
  const grand = await g.evaluate(() => {
    S.f.donnees(0, { n: 320 });
    GlaceScenes[5].pas(200);
    const s = GlaceScenes[5].stats();
    let m = '';
    try {
      S.f.donnees(0, { n: 5000 });
    } catch (e) {
      m = e.message;
    }
    GlaceScenes[5].pas(2);
    return { cubes: s.cubes, reserve: s.reserve, m, apres: GlaceScenes[5].stats().cubes };
  });
  ok('une page passe de 20 à 320 cubes', grand.cubes === 320 && grand.reserve >= 320, JSON.stringify(grand));
  ok('5 000 cubes : refus clair, les données restent', /600 au plus/.test(grand.m) && grand.apres === 320, grand.m.slice(0, 90));

  // série en direct
  const serie = await g.evaluate(() => {
    const s = S.a.serie(0, { max: 5 });
    s.ajouter(6);
    s.ajouter(1, 2);
    GlaceScenes[0].pas(200);
    let m = '';
    try {
      s.ajouter('x');
    } catch (e) {
      m = e.message;
    }
    return { v: [...s.valeurs], n: GlaceScenes[0].stats().cubes, m };
  });
  ok('série : trois valeurs entrent, les plus anciennes sortent', serie.v.join() === '7,4,6,1,2' && serie.n === 20, JSON.stringify(serie));

  // passage entre deux pages, avec évitement
  const heurts = await g.evaluate(async () => {
    const { scene } = await import('cubolith');
    const mesure = transition => {
      const bloc = document.createElement('div');
      bloc.style.cssText = 'width:300px;height:200px';
      document.body.prepend(bloc);
      const grille = z => Array.from({ length: 30 }, (_, i) => [((i % 6) - 2.5) * 1.1 * z, (((i / 6) | 0) - 2) * 1.1, 0]);
      const s = scene(bloc, [
          { type: 'libre', places: grille(1) },
          { type: 'libre', places: grille(-1), transition },
        ]),
        c = GlaceScenes[GlaceScenes.length - 1];
      let pire = 0;
      for (let k = 1; k < 20; k++) {
        c.voir(k / 20);
        c.pas(1);
        const L = c.cubes().filter(q => q[3] > 0.3);
        let n = 0;
        for (let i = 0; i < L.length; i++)
          for (let j = 0; j < i; j++) if (Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1], L[i][2] - L[j][2]) < 0.5) n++;
        pire += n;
      }
      c.voir(1);
      c.pas(1);
      const fin = c
        .cubes()
        .slice(0, 30)
        .map((q, i) => Math.hypot(q[0] - grille(-1)[i][0], q[1] - grille(-1)[i][1], q[2]))
        .reduce((a, b) => Math.max(a, b));
      s.detruire();
      bloc.remove();
      return { pire, fin };
    };
    return [mesure({ force: 0, decalage: 0 }), mesure({ eviter: true, decalage: 0 })];
  });
  ok(
    'évitement : bien moins de cubes qui se traversent',
    heurts[1].pire < heurts[0].pire * 0.35,
    `${heurts[1].pire} au lieu de ${heurts[0].pire}`,
  );
  ok('évitement : à l’arrivée, chacun est exactement à sa place', heurts[1].fin < 0.02, String(heurts[1].fin));

  // montrer une page nouvelle
  const m = await g.evaluate(() => {
    S.a.montrer({
      type: 'surface',
      valeurs: [
        [1, 2],
        [3, 4],
      ],
      nom: 'Relevé',
    });
    GlaceScenes[0].pas(400);
    return { n: GlaceScenes[0].stats().cubes, pos: GlaceScenes[0].position };
  });
  ok('montrer : une page nouvelle remplace l’ancienne', m.n === 4 && Math.abs(m.pos - 1) < 0.01, JSON.stringify(m));

  // erreurs
  const messages = await g.evaluate(async () => {
    const { scene } = await import('cubolith'),
      avant = document.querySelectorAll('canvas').length;
    const dire = f => {
      try {
        f();
        return 'pas d’erreur';
      } catch (e) {
        return e.message;
      }
    };
    const r = [
      dire(() => scene('#absent', { type: 'nuee', n: 3 })),
      dire(() => scene('#loin', { type: 'colones', valeurs: [1] })),
      dire(() => scene('#loin', { type: 'nuee', n: 3, materiau: 'boi' })),
      dire(() => scene('#loin', { type: 'nuee', n: 3, transition: { chemin: 'zigzag' } })),
    ];
    return { r, reste: document.querySelectorAll('canvas').length - avant };
  });
  ok(
    'messages clairs : bloc absent, type, matériau et chemin mal écrits',
    /absent/.test(messages.r[0]) && /colonnes/.test(messages.r[1]) && /bois/.test(messages.r[2]) && /arc/.test(messages.r[3]),
    messages.r.map(x => x.slice(0, 70)).join(' | '),
  );
  ok('une scène refusée ne laisse pas de toile vide', messages.reste === 0, String(messages.reste));
  await g.close();

  // les objets à part, avec des données à soi
  const o = await ouvrir(PAGES + 'objets.html' + '?fige');
  const appels = await o.evaluate(() => GlaceScenes.map(s => (s.pas(20), s.stats().appels)));
  ok(
    'relief d’un contour quelconque, et lames d’une liste de valeurs',
    appels.every(n => n > 1),
    appels.join(),
  );
  await o.close();

  // ── temps réel : pause, export, arrêt ──
  const d = await ouvrir(PAGES + 'scenes.html');
  await d.waitForTimeout(1500);
  const vues = await d.evaluate(async () => {
    const lire = () => [S.a.stats().images, S.loin.stats().images],
      a = lire();
    await new Promise(r => setTimeout(r, 900));
    return [a, lire()];
  });
  ok(
    'hors de l’écran, une scène ne dessine plus ; à l’écran, si',
    vues[1][1] - vues[0][1] <= 1 && vues[1][0] - vues[0][0] > 5,
    JSON.stringify(vues),
  );
  const exports = await d.evaluate(async () => {
    const i = await S.a.image(),
      f = await S.a.film(0.6);
    const bmp = await createImageBitmap(await S.e.image()),
      c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
    c.drawImage(bmp, 0, 0);
    return { i: [i.type, i.size], f: [f.type, f.size], coin: [...c.getImageData(1, 1, 1, 1).data] };
  });
  ok(
    'image : un PNG ; film : une vidéo',
    exports.i[0] === 'image/png' && exports.i[1] > 5000 && /video/.test(exports.f[0]) && exports.f[1] > 1000,
    JSON.stringify(exports),
  );
  ok('fond:false : le fond est transparent', exports.coin[3] === 0, exports.coin.join());
  const passage = await d.evaluate(async () => {
    S.e.aller('deux');
    await new Promise(r => setTimeout(r, 4500));
    return S.e.page;
  });
  ok('aller : la scène passe à sa deuxième page', passage === 1, String(passage));
  const fini = await d.evaluate(() => {
    const n = document.querySelectorAll('canvas').length;
    S.b.detruire();
    S.b.detruire();
    return n - document.querySelectorAll('canvas').length;
  });
  ok('detruire : la toile s’en va, et l’appeler deux fois ne gêne pas', fini === 1, String(fini));
  await d.close();

  // ── mouvement réduit ──
  const r = await ouvrir(PAGES + 'scenes.html', { reducedMotion: 'reduce' });
  await r.waitForTimeout(3000);
  const calme = await r.evaluate(async () => {
    const a = S.a.stats().images;
    await new Promise(q => setTimeout(q, 800));
    const b = S.a.stats().images;
    S.a.donnees(0, { valeurs: [1, 1, 1, 1, 1] });
    await new Promise(q => setTimeout(q, 800));
    return [b - a, S.a.stats().images - b];
  });
  ok('mouvement réduit : aucune image au repos, et ça redessine quand les données changent', calme[0] === 0 && calme[1] > 0, calme.join());
});
