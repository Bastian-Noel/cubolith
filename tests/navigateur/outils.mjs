/** Ce que les tests de navigateur partagent. */
import { lancer } from '../../outils/navigateur.mjs';

export const PORT = process.env.PORT ?? 8134;
/** les pages d'essai, qui chargent dist/cubolith.js */
export const PAGES = `http://127.0.0.1:${PORT}/tests/pages/`;
/** le site fabriqué, comme sur GitHub Pages ; SITE=<adresse> essaie celui qui est en ligne */
export const SITE = process.env.SITE ?? `http://127.0.0.1:${PORT}/cubolith/`;

/** Lance un test : `corps` reçoit { b, ok, ouvrir, surveiller, erreurs }. Le processus rend 1 si un contrôle rate. */
export async function tester(corps) {
  let rates = 0;
  const erreurs = [],
    b = await lancer();
  const ok = (quoi, vrai, detail = '') => {
    console.log(vrai ? 'ok   ' : 'ECHEC', quoi, detail);
    if (!vrai) rates++;
  };
  /** Note les erreurs et les avertissements de la page. */
  const surveiller = g => {
    g.on('pageerror', e => erreurs.push(e.message));
    g.on(
      'console',
      m => ['error', 'warning'].includes(m.type()) && !/X4000|GPU stall|willReadFrequently/.test(m.text()) && erreurs.push(m.text()),
    );
    return g;
  };
  /** Ouvre une page d'essai et attend window.pret. */
  const ouvrir = async (url, options = {}) => {
    const g = surveiller(await b.newPage({ viewport: { width: 1280, height: 800 }, ...options }));
    await g.goto(url);
    await g.waitForFunction('window.pret', null, { timeout: 30000 });
    return g;
  };
  try {
    await corps({ b, ok, ouvrir, surveiller, erreurs });
    ok('aucune erreur dans la console', !erreurs.length, erreurs.slice(0, 2).join(' | ').slice(0, 400));
  } catch (e) {
    ok('le test va au bout', false, e.message.slice(0, 500));
  }
  await b.close();
  process.exitCode = rates ? 1 : 0;
}
