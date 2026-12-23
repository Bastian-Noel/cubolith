/** Dessine des images à blanc à l'avance : la carte graphique compile et charge ce qu'il faut, donc un passage ne saccade pas la première fois. */
import type { Monde } from './Monde';

export function creerPrechargement(M: Monde, dessiner: (pos: number, t: number, dt: number) => void, redessiner: () => void) {
  const prets = new Set<number>(),
    file: [passage: number, position: number][] = [],
    pixel = new Uint8Array(4);
  let attente = false,
    fini = false;

  const premier = (f: (k: Monde['etapes'][number]) => unknown) => M.etapes.findIndex(f);
  const fonte = () => premier(k => k.fonte != null),
    sousEau = () => premier(k => k.sea && k.sous),
    particulieres = () => [M.index.relief, M.index.cases].filter(k => k >= 0);

  function chauffer(p: number): void {
    dessiner(p, 0, 0);
    const g = M.renderer.getContext();
    g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pixel); // oblige la carte graphique à finir l'image
  }
  /** Les images à blanc du passage de la page t à la page t + 1. */
  const imagesDe = (t: number) => [
    ...(fonte() === t + 1 ? [t + 0.38, t + 0.7] : []),
    t + 0.55,
    ...(sousEau() === t + 1 ? [t + 0.7] : []),
    ...particulieres().filter(k => k === t + 1),
  ];

  const tempsMort = (f: (d: { timeRemaining(): number; didTimeout: boolean }) => void) =>
    window.requestIdleCallback
      ? window.requestIdleCallback(f, { timeout: 1500 })
      : setTimeout(() => f({ timeRemaining: () => 16, didTimeout: true }), 120);
  /** Une image à blanc par temps mort, puis la bonne scène aussitôt après. */
  function vider(): void {
    if (attente || !file.length || fini) return;
    attente = true;
    tempsMort(d => {
      attente = false;
      if (fini) return;
      if (file.length && (d.timeRemaining() > 10 || d.didTimeout)) {
        const [t, p] = file.shift()!;
        chauffer(p);
        redessiner();
        if (!file.some(x => x[0] === t)) M.ev.emettre('pret', { index: t });
      }
      vider();
    });
  }
  function preparer(t: number): void {
    if (t < 0 || t >= M.dernier || prets.has(t)) return;
    prets.add(t);
    for (const p of imagesDe(t)) file.push([t, p]);
    vider();
  }

  /** 'tout' : tout est prêt avant l'affichage · 'voisines' : la première page, puis celles d'à côté pendant les temps morts · false : rien. */
  function demarrer(mode: 'tout' | 'voisines' | false): void {
    if (mode === 'tout') {
      for (let t = 0; t < M.dernier; t++) prets.add(t);
      const F = fonte(),
        S = sousEau();
      for (const p of [
        ...(F > 0 ? [F - 1 + 0.38, F - 1 + 0.7] : []),
        ...M.etapes.slice(1).map((_, k) => k + 0.55),
        ...(S > 0 ? [S - 1 + 0.7] : []),
        ...particulieres(),
        M.dernier,
        0,
      ])
        chauffer(p);
    } else if (mode === 'voisines') {
      chauffer(0);
      preparer(0);
      M.ev.on('etape', ({ index }) => [index - 1, index, index + 1].forEach(preparer));
    } else if (mode !== false) throw new Error(`precharger : « ${mode} » inconnu. Choix : 'tout', 'voisines', false`);
  }
  return {
    demarrer,
    preparer,
    prets,
    oublier: () => {
      prets.clear();
      file.length = 0;
    },
    detruire: () => {
      fini = true;
    },
  };
}
