/** Le fond : ses motifs dans une scène, et le module seul. */
import { PAGES, tester } from './outils.mjs';

tester(async ({ ok, ouvrir }) => {
  const g = await ouvrir(PAGES + 'fond.html');
  const r = await g.evaluate(async () => {
    const { fond } = await import('cubolith/fond'),
      { scene } = await import('cubolith');
    const dire = f => {
      try {
        f();
        return 'pas d’erreur';
      } catch (e) {
        return e.message;
      }
    };
    const bloc = () => {
      const d = document.createElement('div');
      d.style.cssText = 'width:320px;height:200px';
      document.body.append(d);
      return d;
    };
    const page = {
      type: 'libre',
      places: [{ p: [0, 0, 0], taille: 0.001 }],
      camera: { distance: 9 },
      couleurs: { fond: ['#ffffff', '#8888ff'], encre: '#000000' },
    };
    /** l'image de la scène, en texte */
    const lire = async reglages => {
      const s = scene(bloc(), page, { fond: reglages, precharger: false }),
        t = GlaceScenes[GlaceScenes.length - 1];
      t.pas(5);
      const bmp = await createImageBitmap(await s.image()),
        c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
      c.drawImage(bmp, 0, 0);
      const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
      let somme = 0;
      for (let i = 0; i < d.length; i += 4) somme = (somme * 31 + d[i]) % 1e9;
      s.detruire();
      return somme;
    };
    const motifs = [];
    for (const motif of ['courbes', 'grille', 'points', 'hachures', 'uni', { glsl: 'step(.5, h)' }]) motifs.push(await lire({ motif }));
    const seul = fond(bloc(), { couleurs: ['#ff7a59', '#7a1f6b'], motif: 'points' });
    return {
      motifs,
      faux: dire(() => scene(bloc(), page, { fond: { motif: 'rayures' } })),
      regler: dire(() => (seul.regler({ motif: 'grille', nombre: 12 }), seul.choc(0, 0))),
      toile: seul.toile.isConnected,
      apres: (seul.detruire(), seul.toile.isConnected),
    };
  });
  ok('six motifs, six images différentes', new Set(r.motifs).size === 6, r.motifs.join());
  ok('un motif inconnu est refusé avec la liste', /hachures/.test(r.faux), r.faux);
  ok('le module seul se règle et reçoit une onde', r.regler === 'pas d’erreur', r.regler);
  ok('detruire enlève sa toile', r.toile && !r.apres);
});
