/** Les étiquettes : place, trait, bords, réglage `placer`, changement de page, arrêt. */
import { PAGES, tester } from './outils.mjs';

tester(async ({ b, ok, surveiller }) => {
  // ── une scène dans un bloc : la lib crée tout ──
  const g = surveiller(await b.newPage({ viewport: { width: 1280, height: 800 } }));
  await g.goto(PAGES + 'vide.html?fige');
  const bloc = await g.evaluate(async () => {
    const { scene, Etiquettes } = await import('cubolith');
    const div = document.createElement('div');
    div.style.cssText = 'width:600px;height:400px;margin:50px';
    document.body.append(div);
    let liste = [
      { texte: 'au point', point: [0, 0, 0] },
      { texte: 'reliée\nsur deux lignes', point: [0, 1, 0], style: 'grand', decalage: [80, -60] },
      { texte: 'trop loin', point: [0, 0, 0], decalage: [5000, 5000] },
    ];
    const s = scene(div, [
        { type: 'colonnes', valeurs: [3, 5, 2], etiquettes: () => liste },
        { type: 'nuee', n: 5 },
      ]),
      c = GlaceScenes.at(-1),
      e = new Etiquettes(s),
      cadre = div.getBoundingClientRect();
    const lire = () =>
      [...div.querySelectorAll('.lab')]
        .filter(l => l.closest('.cubolith-etiquettes'))
        .map(l => {
          const r = l.getBoundingClientRect();
          return {
            classe: l.className,
            opacite: +l.style.opacity,
            x: r.x + r.width / 2 - cadre.x,
            y: r.y + r.height / 2 - cadre.y,
            droite: r.right - cadre.x,
          };
        });
    c.voir(0);
    c.pas(2);
    const debut = lire(),
      point = s.projeter(0, 0, 0),
      traits = [...div.querySelectorAll('path')].map(p => +p.style.opacity);
    c.voir(0.05);
    c.pas(1);
    const milieu = lire()[0].opacite;
    c.voir(1);
    c.pas(1);
    const apres = lire().map(l => l.opacite);
    c.voir(0);
    liste = liste.slice(0, 1);
    c.pas(1);
    const moins = lire().map(l => l.opacite);
    e.detruire();
    c.pas(1);
    return { debut, point, traits, milieu, apres, moins, reste: div.querySelectorAll('.cubolith-etiquettes, path').length };
  });
  const [a, reliee, loin] = bloc.debut;
  ok(
    'sans décalage, l’étiquette est sur son point',
    Math.hypot(a.x - bloc.point.x, a.y - bloc.point.y) < 1,
    JSON.stringify([a, bloc.point]),
  );
  ok(
    'le style devient une classe, et « reliee » s’ajoute avec le trait',
    a.classe === 'lab' && reliee.classe === 'lab grand reliee',
    reliee.classe,
  );
  ok('un trait seulement si l’étiquette est plus haut ou plus bas', bloc.traits.join() === '0,1,1', bloc.traits.join());
  ok('elle ne sort jamais de la scène', loin.droite <= 591 && loin.y <= 377, JSON.stringify(loin));
  ok('elles s’effacent en quittant la page', bloc.milieu > 0 && bloc.milieu < 1 && bloc.apres.every(o => o === 0), bloc.apres.join());
  ok('une liste plus courte cache les étiquettes en trop', bloc.moins.join() === '1,0,0', bloc.moins.join());
  ok('detruire retire tout', bloc.reste === 0, String(bloc.reste));

  // ── une histoire : les éléments du site, et sa façon de placer ──
  const site = await g.evaluate(async () => {
    const { histoire, Etiquettes } = await import('cubolith');
    document.body.insertAdjacentHTML(
      'beforeend',
      `<style>#labs .lab { position: fixed; left: 0; top: 0 }</style>
       <canvas id="stage" style="position:fixed;inset:0;width:100%;height:100%"></canvas><svg id="fils"></svg><div id="labs"></div>`,
    );
    const recus = [],
      h = histoire({ precharger: false });
    h.page({
      type: 'nuee',
      n: 5,
      etiquettes: () => ['cachée', 'à moi', 'ordinaire'].map((texte, rang) => ({ texte, rang, point: [0, 0, 0] })),
    });
    new Etiquettes(h, {
      dans: '#labs',
      traits: '#fils',
      placer(etiquette, { point, largeur, hauteur, image }) {
        recus.push([etiquette.rang, largeur > 0, hauteur > 0, image.kn, Number.isFinite(point.x)]);
        if (etiquette.rang === 0) return false;
        if (etiquette.rang === 1) return { x: 100, y: 120, opacite: 0.5, trait: { x: 100, y: 130, rayon: 7 } };
      },
    });
    h.demarrer();
    Glace.pas(2);
    let message = '';
    try {
      new Etiquettes(h, { dans: '#absent' });
    } catch (e) {
      message = e.message;
    }
    const labs = [...document.querySelectorAll('#labs .lab')],
      r = labs[1].getBoundingClientRect();
    return {
      recu: recus[0],
      opacites: labs.map(l => l.style.opacity),
      milieu: [r.x + r.width / 2, r.y + r.height / 2].map(Math.round),
      trait: document.querySelectorAll('#fils path')[1].getAttribute('d'),
      bulle: labs.at(-1).textContent,
      nombre: labs.length,
      message,
    };
  });
  ok('placer reçoit le point, la taille et l’image', site.recu.join() === '0,true,true,0,true', site.recu.join());
  ok(
    'placer cache, place, ou laisse faire',
    site.opacites.slice(0, 3).join() === '0,0.5,1' && site.milieu.join() === '100,120',
    JSON.stringify(site),
  );
  ok('placer choisit le départ du trait et son rond', /^M100 130L/.test(site.trait) && /a7 7/.test(site.trait), site.trait);
  ok('la bulle de survol reste au-dessus des étiquettes', site.nombre === 4 && site.bulle === '', JSON.stringify(site));
  ok('un élément absent donne un message clair', /#absent/.test(site.message), site.message);
});
