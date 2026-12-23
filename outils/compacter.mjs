/** Retire d'un shader ce que la carte graphique ne lit pas : commentaires, retours à la ligne, espaces. Les lignes `#…` restent seules sur leur ligne. */
export function compacter(texte) {
  const blocs = [];
  let suite = '';
  const finir = () => {
    if (suite.trim()) blocs.push(serrer(suite));
    suite = '';
  };
  for (const ligne of texte.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ').split('\n')) {
    if (ligne.trim().startsWith('#')) {
      finir();
      blocs.push(ligne.trim().replace(/\s+/g, ' '));
    } else suite += ' ' + ligne;
  }
  finir();
  return blocs.join('\n');
}

/** `a - -b` et `a + +b` gardent leur espace : collés, ils changeraient de sens. */
const serrer = t =>
  t
    .replace(/\s+/g, ' ')
    .replace(/([+-]) (?=\1)/g, '$1\u0001')
    .replace(/ ?([^\w\s\u0001]) ?/g, '$1')
    .replace(/\u0001/g, ' ')
    .trim();

/** Compacte les shaders écrits dans du TypeScript : /* glsl *\/ `…`. Les `${…}` ne sont pas touchés. */
export const compacterGabarits = source =>
  source.replace(/\/\* glsl \*\/ ?`([^`]*)`/g, (_, t) => {
    const trous = [],
      plein = compacter(t.replace(/\$\{[^}]*\}/g, x => `TROU${trous.push(x) - 1}_`));
    return '`' + plein.replace(/TROU(\d+)_/g, (_, i) => trous[i]) + '`';
  });
