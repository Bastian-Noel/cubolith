/** Les matériaux : variante du shader, règles, passage de l'un à l'autre, matériau du site. */
import { PAGES, tester } from './outils.mjs';
tester(async ({ ok, ouvrir }) => {
  const g = await ouvrir(PAGES + 'materiaux.html?fige');
  // la couleur moyenne au centre de chaque cube
  const c = await g.evaluate(async () => {
    const S = GlaceScenes[0];
    S.pas(60);
    const bmp = await createImageBitmap(await s.image()),
      k = bmp.width / s.toile.clientWidth,
      x = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
    x.drawImage(bmp, 0, 0);
    return S.cubes()
      .slice(0, 14)
      .map(q => {
        const p = s.projeter(q[0], q[1], q[2]),
          d = x.getImageData((p.x ?? p[0]) * k - 6, (p.y ?? p[1]) * k - 6, 12, 12).data,
          m = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) m[j] += d[i + j] / (d.length / 4);
        return m.map(Math.round);
      });
  });
  const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let proches = 0;
  for (let i = 0; i < 14; i++) for (let j = 0; j < i; j++) if (ecart(c[i], c[j]) < 8) proches++;
  ok('quatorze matériaux, tous différents à l’image', proches === 0, c.map(x => x.join('/')).join(' '));
  ok('or jaune, gelée rose, glace bleue', c[4][0] > c[4][2] + 40 && c[2][0] > c[2][1] + 60 && c[0][2] > c[0][0] + 40);

  const r = await g.evaluate(async () => {
    const { scene } = await import('cubolith');
    const neuve = (pages, o) => {
      const b = document.createElement('div');
      b.style.cssText = 'width:200px;height:150px';
      document.body.append(b);
      const s = scene(b, pages, o),
        t = GlaceScenes[GlaceScenes.length - 1];
      t.pas(20);
      return { s, t, prog: () => t.renderer.info.programs.length };
    };
    const dire = f => {
      try {
        f();
        return 'pas d’erreur';
      } catch (e) {
        return e.message;
      }
    };
    // passage d'un matériau à l'autre, et ajout par les données
    const a = neuve([
      { type: 'nuee', n: 6, materiau: 'bois' },
      { type: 'nuee', n: 6, materiau: 'metal' },
    ]);
    a.t.voir(0.5);
    a.t.pas(3);
    const b = neuve({ type: 'nuee', n: 6 });
    b.s.donnees(0, { materiau: 'pierre' });
    b.t.pas(120);
    // le matériau du site
    const d = neuve(
      { type: 'nuee', n: 4, materiau: 'marbre' },
      { materiaux: { marbre: { couleur: '#eeeeee', glsl: 'float v=fbm(s.p*4.);return vec4(s.albedo*jour(s.wn)*(.7+.4*v),1.);' } } },
    );
    return {
      groupes: dire(() =>
        neuve({
          type: 'matrice',
          groupes: [
            { nom: 'x', matrice: '##/##', taille: 0.8, materiau: 'or' },
            { nom: 'y', matrice: '#/#', taille: 0.8, x: 3 },
          ],
          colorier: [{ groupe: 'y', materiau: 'verre', couleur: '#ff0000' }],
        }),
      ),
      absent: dire(() => neuve({ type: 'nuee', n: 3, colorier: [{ groupe: 'zut', materiau: 'or' }] })),
      sansCouleur: dire(() => d.s.materiau('m2', { glsl: 'return vec4(1.);' })),
      sansRetour: dire(() => d.s.materiau('m3', { glsl: 'vec3 c;', couleur: '#ffffff' })),
      liste: d.s.materiaux(),
      cubes: [a.t.stats().cubes, b.t.stats().cubes, d.t.stats().cubes],
    };
  });
  ok('un matériau par groupe, et une règle par nom de groupe', r.groupes === 'pas d’erreur', r.groupes);
  ok('groupe inconnu dans colorier : message clair', /zut/.test(r.absent), r.absent);
  ok(
    'matériau du site : accepté, et refusé avec un message s’il est incomplet',
    r.liste.includes('marbre') && /couleur/.test(r.sansCouleur) && /return vec4/.test(r.sansRetour),
    r.sansCouleur + ' | ' + r.sansRetour,
  );
  ok('passage bois → métal, et pierre ajoutée par les données', r.cubes.join() === '6,6,4', r.cubes.join());
});
