// le connecteur Horloge, en temps manuel (avancer) puis en temps réel (requestAnimationFrame simulé).
import { Horloge } from '../../dist/cubolith.js';
import { ok } from './outils.mjs';

// 1. une suite d'étapes, sans boucle
{
  const h = new Horloge({ nombre: 4, intervalle: 100, manuel: true }),
    ev = [];
  h.on('tic', e => ev.push('t' + e.index));
  h.on('fin', () => ev.push('fin'));
  h.demarrer();
  ok("demarrer : l'étape 0 commence tout de suite", ev.join() === 't0');
  h.avancer(99);
  ok("juste avant l'intervalle : rien", ev.join() === 't0');
  h.avancer(1);
  ok("à l'intervalle : étape 1", ev.join() === 't0,t1');
  h.avancer(250);
  ok("un grand saut de temps : les étapes passent une à une, dans l'ordre", ev.join() === 't0,t1,t2,t3', ev.join());
  h.avancer(100);
  ok("après la dernière : fin, et l'horloge s'arrête", ev.join() === 't0,t1,t2,t3,fin' && !h.actif, ev.join());
  h.avancer(500);
  ok('arrêtée : le temps donné ne fait plus rien', ev.length === 5);
}
// 2. boucle
{
  const h = new Horloge({ nombre: 3, intervalle: 10, manuel: true, boucle: true }),
    ev = [];
  h.on('tic', e => ev.push(e.index));
  h.demarrer();
  h.avancer(55);
  ok('boucle : 0 1 2 0 1 2', ev.join('') === '012012', ev.join(''));
}
// 3. aller, pause, reprise
{
  const h = new Horloge({ nombre: 5, intervalle: 100, manuel: true }),
    ev = [];
  h.on('tic', e => ev.push(e.index));
  h.demarrer();
  h.avancer(60);
  h.aller(3);
  ok("aller(3) : l'étape 3 commence et le temps repart de zéro", h.index === 3 && h.temps === 0 && ev.join('') === '03', ev.join(''));
  h.arreter();
  h.avancer(1000);
  ok("en pause : rien n'avance", h.index === 3);
  h.demarrer();
  h.avancer(100);
  ok("reprise : l'étape 4", h.index === 4, String(h.index));
  h.aller(99);
  ok('aller(99) : borné à la dernière étape', h.index === 4);
  h.aller(-5);
  ok('aller(-5) : borné à la première', h.index === 0);
}
// 4. réglages invalides : message clair
for (const [o, m] of [
  [{ nombre: 0 }, 'nombre'],
  [{ nombre: 3, intervalle: -1 }, 'intervalle'],
]) {
  try {
    new Horloge(o);
    ok('refuse ' + JSON.stringify(o), false);
  } catch (e) {
    ok('refuse ' + JSON.stringify(o) + ' avec un message clair', e.message.includes(m), e.message);
  }
}
// 5. temps réel : requestAnimationFrame simulé
{
  let t = 0,
    cb = null,
    nbRaf = 0;
  globalThis.performance = globalThis.performance || { now: () => t };
  globalThis.requestAnimationFrame = f => {
    cb = f;
    nbRaf++;
    return nbRaf;
  };
  globalThis.cancelAnimationFrame = () => {
    cb = null;
  };
  const h = new Horloge({ nombre: 3, intervalle: 100 }),
    ev = [];
  h.on('tic', e => ev.push(e.index));
  const t0 = performance.now();
  h.demarrer();
  const pas = ms => {
    const f = cb;
    cb = null;
    f && f(performance.now() + ms);
  };
  // on donne des dates croissantes à la main
  let d = t0;
  const tour = ms => {
    d += ms;
    const f = cb;
    cb = null;
    f && f(d);
  };
  tour(60);
  tour(60);
  ok('temps réel : 120 ms → étape 1', ev.join('') === '01', ev.join(''));
  tour(5000);
  ok('un onglet resté caché très longtemps : une seule étape de rattrapage', ev.join('') === '012', ev.join(''));
  h.arreter();
  ok('arreter : plus de rappel en attente', cb === null);
}
