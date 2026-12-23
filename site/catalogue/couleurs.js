/**
 * Un champ de code en couleurs : la zone de texte reste une vraie <textarea>, posée sur une copie colorée du même texte.
 * `lignes` choisit les lignes à marquer : { choisies:[début, fin], erreur:n } (numéros à partir de 0).
 */
const MOTIF =
  /(\/\/[^\n]*)|('(?:\\.|[^'\\\n])*'?)|([\p{L}_$][\p{L}\d_$]*)(?=\s*:)|\b(import|from|const|true|false|null)\b|([+-]?\d+(?:\.\d+)?)/gu;
const proteger = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function colorer(ligne) {
  let html = '',
    fin = 0;
  for (const m of ligne.matchAll(MOTIF)) {
    const [tout, note, texte, cle, mot] = m,
      teinte = texte && /^'(#[\da-f]{3}|#[\da-f]{6})'$/i.exec(texte)?.[1];
    html += proteger(ligne.slice(fin, m.index));
    html += `<span class="${note ? 'note' : texte ? 'texte' : cle ? 'cle' : mot ? 'mot' : 'nombre'}"${teinte ? ` style="box-shadow:inset 0 -3px ${teinte}"` : ''}>${proteger(tout)}</span>`;
    fin = m.index + tout.length;
  }
  return html + proteger(ligne.slice(fin));
}

export function champDeCode(zone, fond) {
  let avant = [];
  const suivre = () => {
    fond.scrollTop = zone.scrollTop;
    fond.scrollLeft = zone.scrollLeft;
  };
  zone.addEventListener('scroll', suivre);
  return {
    /** Recolore le texte. Les lignes qui viennent de changer s'allument un instant. */
    peindre({ choisies, erreur } = {}) {
      const L = zone.value.split('\n'),
        compare = avant.length === L.length;
      fond.innerHTML = L.map((l, i) => {
        const c = [
          choisies && i >= choisies[0] && i <= choisies[1] && 'choisie',
          i === erreur && 'fausse',
          compare && l !== avant[i] && 'change',
        ]
          .filter(Boolean)
          .join(' ');
        return `<div class="${c}">${colorer(l) || ' '}</div>`;
      }).join('');
      avant = L;
      suivre();
    },
    /** Amène ces lignes à l'écran si elles n'y sont pas. */
    montrer([debut, fin]) {
      const h = fond.scrollHeight / Math.max(1, avant.length),
        haut = debut * h,
        bas = (fin + 1) * h;
      if (haut < zone.scrollTop || bas > zone.scrollTop + zone.clientHeight) zone.scrollTop = Math.max(0, haut - h * 2);
      suivre();
    },
  };
}
