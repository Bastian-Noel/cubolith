/** Lit et écrit les réglages tels qu'on les tape : clés sans guillemets, 'apostrophes', virgule finale. Aucun code n'est exécuté. */

export function lire(texte) {
  let i = 0;
  const rate = quoi => {
    throw new Error(`Ligne ${texte.slice(0, i).split('\n').length} : ${quoi}`);
  };
  const blancs = () => {
    while (/\s/.test(texte[i] ?? '')) i++;
  };
  const attendre = c => {
    blancs();
    if (texte[i] !== c) rate(`il manque « ${c} »`);
    i++;
  };
  const suivant = fin => {
    blancs();
    if (texte[i] === ',') {
      i++;
      blancs();
    } else if (texte[i] !== fin) rate(`il manque une virgule ou « ${fin} »`);
    return texte[i] !== fin;
  };
  function chaine() {
    const q = texte[i++];
    let s = '';
    while (texte[i] !== q) {
      if (i >= texte.length) rate('un texte n’est pas fermé');
      if (texte[i] === '\\') i++;
      s += texte[i++];
    }
    i++;
    return s;
  }
  function mot() {
    const m = /^[\p{L}_$][\p{L}\d_$]*/u.exec(texte.slice(i, i + 80));
    if (!m) return null;
    i += m[0].length;
    return m[0];
  }
  function valeur() {
    blancs();
    const c = texte[i];
    if (c === '{') {
      i++;
      const o = {};
      blancs();
      for (let encore = texte[i] !== '}'; encore; encore = suivant('}')) {
        blancs();
        const cle = /['"]/.test(texte[i] ?? '') ? chaine() : (mot() ?? rate('il manque un nom de réglage'));
        attendre(':');
        o[cle] = valeur();
      }
      i++;
      return o;
    }
    if (c === '[') {
      i++;
      const L = [];
      blancs();
      for (let encore = texte[i] !== ']'; encore; encore = suivant(']')) L.push(valeur());
      i++;
      return L;
    }
    if (c === "'" || c === '"') return chaine();
    const n = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(texte.slice(i, i + 40));
    if (n) {
      i += n[0].length;
      return Number(n[0]);
    }
    const m = mot();
    if (m === 'true' || m === 'false') return m === 'true';
    if (m === 'null') return null;
    return rate(
      m ? `« ${m} » n’est pas une valeur (un texte s’écrit entre apostrophes)` : `« ${c ?? 'fin du texte'} » n’est pas attendu ici`,
    );
  }
  const v = valeur();
  blancs();
  if (i < texte.length) rate('il y a du texte en trop après la dernière accolade');
  return v;
}

export function ecrire(v, retrait = '') {
  if (typeof v === 'string') return `'${v.replace(/[\\']/g, '\\$&')}'`;
  if (v === null || typeof v !== 'object') return String(v);
  const liste = Array.isArray(v),
    [a, b] = liste ? '[]' : '{}',
    parts = liste
      ? v.map(x => ecrire(x, retrait + '  '))
      : Object.entries(v).map(([k, x]) => `${/^[\w$]+$/.test(k) ? k : `'${k}'`}: ${ecrire(x, retrait + '  ')}`),
    ligne = parts.join(', ');
  if (!parts.length) return a + b;
  if (retrait && ligne.length < 58 && !ligne.includes('\n')) return liste ? a + ligne + b : `${a} ${ligne} ${b}`;
  if (liste && v.every(x => typeof x === 'number')) return `${a}${ligne}${b}`;
  return `${a}\n${parts.map(p => `${retrait}  ${p},`).join('\n')}\n${retrait}${b}`;
}
