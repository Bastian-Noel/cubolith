/** Convertit docs/*.md en pages HTML. L'ordre et les titres du menu viennent de docs/README.md. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { Marked } from 'marked';

const proteger = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Une ancre comme sur GitHub, pour que les mêmes liens marchent aux deux endroits. */
const ancre = t =>
  t
    .toLowerCase()
    .replace(/<[^>]+>|[^\p{L}\d\s_-]/gu, '')
    .trim()
    .replace(/\s/g, '-');

const JETONS =
  /(\/\/[^\n]*|<!--[\s\S]*?-->)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`[^`]*`)|\b(import|from|const|let|new|return|if|for|of|export|true|false|null)\b|(\b\d+(?:\.\d+)?\b)/g;
function colorer(code) {
  let html = '',
    fin = 0;
  for (const m of code.matchAll(JETONS)) {
    const classe = m[1] ? 'note' : m[2] ? 'texte' : m[3] ? 'mot' : 'nombre';
    html += `${proteger(code.slice(fin, m.index))}<span class="${classe}">${proteger(m[0])}</span>`;
    fin = m.index + m[0].length;
  }
  return html + proteger(code.slice(fin));
}

const marked = new Marked({
  renderer: {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      return `<h${depth} id="${ancre(html)}">${html}</h${depth}>\n`;
    },
    code({ text, lang }) {
      return `<pre tabindex="0"><code>${/^(js|ts|html)$/.test(lang) ? colorer(text) : proteger(text)}</code></pre>\n`;
    },
    table(jeton) {
      const cellules = (L, balise) => L.map(c => `<${balise}>${this.parser.parseInline(c.tokens)}</${balise}>`).join('');
      return `<div class="table"><table><thead><tr>${cellules(jeton.header, 'th')}</tr></thead><tbody>${jeton.rows.map(r => `<tr>${cellules(r, 'td')}</tr>`).join('')}</tbody></table></div>\n`;
    },
  },
});

/** Les liens écrits pour GitHub deviennent ceux du site. */
const adapter = html =>
  html
    .replace(/href="README\.md/g, 'href="index.html')
    .replace(/href="([\w-]+)\.md/g, 'href="$1.html')
    .replace(/src="(images|schemas)\//g, 'loading="lazy" src="../$1/')
    .replace(/<img /g, '<img decoding="async" ');

function page({ titre, corps, menu, actuelle, sommaire }) {
  const liens = menu
    .map(
      ({ chapitre, pages }) =>
        `<p>${chapitre}</p><ul>${pages.map(p => `<li><a href="${p.html}"${p.html === actuelle ? ' aria-current="page"' : ''}>${p.titre}</a></li>`).join('')}</ul>`,
    )
    .join('');
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${titre} : documentation de cubolith</title>
    <link rel="icon" href="../icone.svg" />
    <link rel="stylesheet" href="../commun.css" />
    <link rel="stylesheet" href="../docs.css" />
  </head>
  <body>
    <header class="tete"><a class="marque" href="../index.html">cubolith</a><a href="../index.html#demos">Démos</a><a href="../catalogue/index.html">Catalogue</a><a href="../catalogue/editeur.html">Éditeur</a><a href="https://github.com/Bastian-Noel/cubolith">GitHub</a></header>
    <details class="menu" open><summary>Pages</summary><nav aria-label="Documentation">${liens}</nav></details>
    <main>${corps}</main>
    ${sommaire.length > 1 ? `<nav class="sommaire" aria-label="Dans cette page"><p>Dans cette page</p><ul>${sommaire.map(s => `<li><a href="#${s.id}">${s.html}</a></li>`).join('')}</ul></nav>` : ''}
    <script>if (innerWidth < 900) document.querySelector('.menu').open = false;</script>
  </body>
</html>
`;
}

export async function documentation(source, sortie) {
  await mkdir(sortie, { recursive: true });
  const accueil = await readFile(new URL('README.md', source), 'utf8'),
    menu = [{ chapitre: 'Documentation', pages: [{ md: 'README.md', html: 'index.html', titre: 'Sommaire' }] }];
  for (const ligne of accueil.split('\n')) {
    const chapitre = /^## (.+)/.exec(ligne)?.[1],
      lien = /\[([^\]]+)\]\(([\w-]+)\.md\)/.exec(ligne);
    if (chapitre) menu.push({ chapitre, pages: [] });
    else if (lien && menu.length > 1) menu.at(-1).pages.push({ md: `${lien[2]}.md`, html: `${lien[2]}.html`, titre: lien[1] });
  }
  const pages = menu.flatMap(c => c.pages);
  await Promise.all(
    pages.map(async p => {
      const corps = adapter(marked.parse(await readFile(new URL(p.md, source), 'utf8'))),
        sommaire = [...corps.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map(([, id, html]) => ({ id, html }));
      await writeFile(
        new URL(p.html, sortie),
        page({ titre: p.titre, corps, menu: menu.filter(c => c.pages.length), actuelle: p.html, sommaire }),
      );
    }),
  );
  return pages.length;
}
