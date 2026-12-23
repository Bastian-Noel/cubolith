/** Dessine les schémas de la documentation dans docs/schemas/ :  node outils/schemas.mjs */
import { mkdir, writeFile } from 'node:fs/promises';

const SORTIE = new URL('../docs/schemas/', import.meta.url);
const PAPIER = '#e6ebff',
  ENCRE = '#1b2580',
  BLEU = ['#a9c4ff', '#4e6cf0', '#2f45c4'],
  ORANGE = ['#ffc2a6', '#ff6a3d', '#c9430f'],
  VERT = ['#b9ecd3', '#2faa77', '#1b7a53'];

const texte = (x, y, t, { taille = 17, gras = false, ancre = 'start', couleur = ENCRE, code = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${taille}" text-anchor="${ancre}" fill="${couleur}"${gras ? ' font-weight="700"' : ''}${code ? ' font-family="ui-monospace,Consolas,monospace"' : ''}>${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
/** Un cube vu en biais ; (x, y) est le centre de sa face du dessus. */
function cube(x, y, c = 30, [haut, gauche, droite] = BLEU, numero) {
  const w = c * 0.87,
    h = c * 0.5;
  return `<g stroke="${PAPIER}" stroke-width="1.5" stroke-linejoin="round"><path fill="${haut}" d="M${x} ${y - h}l${w} ${h}l${-w} ${h}l${-w} ${-h}z"/><path fill="${gauche}" d="M${x - w} ${y}l${w} ${h}v${c}l${-w} ${-h}z"/><path fill="${droite}" d="M${x + w} ${y}l${-w} ${h}v${c}l${w} ${-h}z"/></g>${numero == null ? '' : texte(x, y + 5, String(numero), { taille: 14, gras: true, ancre: 'middle' })}`;
}
const cadre = (x, y, w, h, fond = '#fff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fond}"/>`;
const fleche = (d, couleur = ENCRE, plus = '') =>
  `<path d="${d}" fill="none" stroke="${couleur}" stroke-width="2.5" marker-end="url(#${couleur === ENCRE ? 'p' : 'q'})" ${plus}/>`;

/** Position d'une case de matrice : colonne vers la droite, rangée vers l'avant, couche vers le haut. */
const place = (ox, oy, c, colonne, rangee, couche = 0) => [
  ox + (colonne - rangee) * c * 0.9,
  oy + (colonne + rangee) * c * 0.52 - couche * c * 1.05,
];

const SCHEMAS = {
  roles: [
    'Ton code décrit les pages et reçoit des événements ; cubolith dessine la 3D',
    900,
    330,
    () => [
      cadre(30, 40, 330, 250),
      texte(54, 80, 'Ton code', { taille: 24, gras: true }),
      ...['les textes et les boutons', 'la barre de progression', 'les données', 'le son', 'ce que veut dire chaque geste'].map((t, i) =>
        texte(54, 118 + i * 32, t),
      ),
      cadre(540, 40, 330, 250, ENCRE),
      texte(564, 80, 'cubolith', { taille: 24, gras: true, couleur: '#fff' }),
      ...[
        'la place de chaque cube',
        'les matériaux et la lumière',
        'les passages animés',
        'la caméra et le fond',
        'le cube sous la souris',
      ].map((t, i) => texte(564, 118 + i * 32, t, { couleur: '#fff' })),
      fleche('M372 120H526'),
      texte(449, 106, 'des pages', { ancre: 'middle', gras: true }),
      fleche('M528 220H374', ORANGE[1]),
      texte(449, 248, 'des événements', { ancre: 'middle', gras: true, couleur: ORANGE[2] }),
    ],
  ],
  voyage: [
    'Une page, un passage, une autre page : les mêmes cubes changent de place',
    900,
    330,
    () => {
      const A = [0, 1, 2, 3, 4, 5],
        c = 30;
      const de = A.map(i => place(130, 130, c, i % 3, Math.floor(i / 3))),
        vers = [
          [690, 226],
          [690, 195],
          [750, 226],
          [750, 195],
          [750, 164],
          [810, 226],
        ];
      return [
        texte(130, 50, 'une page', { taille: 22, gras: true, ancre: 'middle' }),
        texte(420, 50, 'le passage', { taille: 22, gras: true, ancre: 'middle' }),
        texte(750, 50, 'la page suivante', { taille: 22, gras: true, ancre: 'middle' }),
        ...de.map(([x, y], i) => cube(x, y, c, BLEU, i)),
        ...A.map(i => cube(290 + i * 58, 216 - 110 * Math.sin((Math.PI * (i + 0.7)) / 6.4), c * 0.8, ORANGE, i)),
        ...vers
          .map(([x, y], i) => [x, y, i])
          .sort((p, q) => q[1] - p[1])
          .map(([x, y, i]) => cube(x, y, c, BLEU, i)),
        texte(130, 304, "type: 'matrice'", { ancre: 'middle', code: true, taille: 16 }),
        texte(420, 304, 'transition, effet, duree', { ancre: 'middle', code: true, taille: 16 }),
        texte(750, 304, "type: 'colonnes'", { ancre: 'middle', code: true, taille: 16 }),
      ];
    },
  ],
  matrice: [
    'Une matrice en texte : les rangées vont de l’arrière vers l’avant, les couches de bas en haut',
    900,
    380,
    () => {
      const couches = ['###/#.#/###', '##./.../...'],
        dessins = [];
      let n = 0;
      couches.forEach((couche, z) =>
        couche
          .split('/')
          .forEach((rangee, y) =>
            [...rangee].forEach((k, x) => k === '#' && dessins.push(cube(...place(660, 150, 46, x, y, z), 46, z ? ORANGE : BLEU, n++))),
          ),
      );
      return [
        texte(40, 66, "'###/#.#/###|##.'", { taille: 28, gras: true, code: true }),
        ...[
          ['#', 'un cube'],
          ['.', 'un trou'],
          ['/', 'rangée suivante, plus près de toi'],
          ['|', 'couche suivante, au-dessus'],
        ].flatMap(([s, t], i) => [
          cadre(40, 104 + i * 50, 38, 36),
          texte(59, 129 + i * 50, s, { taille: 22, gras: true, ancre: 'middle', code: true }),
          texte(94, 128 + i * 50, t, { taille: 18 }),
        ]),
        texte(40, 340, 'Les numéros suivent cet ordre. Les trous ne comptent pas.', { taille: 18 }),
        ...dessins,
      ];
    },
  ],
  camera: [
    'La caméra : tour, hauteur, distance et décalage',
    900,
    350,
    () => [
      texte(225, 48, 'vue de dessus', { taille: 20, gras: true, ancre: 'middle' }),
      `<circle cx="225" cy="190" r="110" fill="none" stroke="${ENCRE}" stroke-width="2" stroke-dasharray="5 7"/>`,
      `<rect x="200" y="165" width="50" height="50" fill="${BLEU[1]}"/>`,
      `<path d="M225 300 L225 190 L303 268" fill="none" stroke="${ENCRE}" stroke-width="2"/>`,
      `<circle cx="225" cy="300" r="7" fill="${ENCRE}"/><circle cx="303" cy="268" r="11" fill="${ORANGE[1]}"/>`,
      fleche('M225 252A62 62 0 0 0 263 239', ORANGE[1]),
      texte(318, 274, 'tour: 45', { code: true, gras: true }),
      texte(660, 48, 'vue de côté', { taille: 20, gras: true, ancre: 'middle' }),
      `<path d="M500 262H850" stroke="${ENCRE}" stroke-width="2"/>`,
      `<rect x="560" y="212" width="50" height="50" fill="${BLEU[1]}"/>`,
      `<path d="M585 237 L790 119 M585 237H800" fill="none" stroke="${ENCRE}" stroke-width="2" stroke-dasharray="5 7"/><circle cx="790" cy="119" r="11" fill="${ORANGE[1]}"/>`,
      fleche('M690 237A105 105 0 0 0 678 188', ORANGE[1]),
      texte(704, 212, 'hauteur: 30', { code: true, gras: true }),
      texte(500, 300, 'distance : hauteur de scène visible', { taille: 16 }),
      texte(500, 326, 'decalage : place de la scène dans l’image', { taille: 16 }),
    ],
  ],
  association: [
    'À gauche les cubes suivent leur numéro et se croisent ; à droite ils vont à la place la plus proche',
    900,
    360,
    () => {
      const X = [70, 150, 230, 310],
        ordre = [2, 3, 0, 1];
      const moitie = (ox, titre, code, liens, C) => [
        texte(ox + 190, 42, titre, { taille: 21, gras: true, ancre: 'middle' }),
        ...liens.map((v, i) => fleche(`M${ox + X[i]} 142L${ox + X[v]} 218`, C === ORANGE ? ORANGE[1] : ENCRE)),
        ...X.map((x, i) => cube(ox + x, 92, 27, C, i)),
        ...X.map((x, i) => cube(ox + x, 242, 27, BLEU, C === ORANGE ? ordre[i] : i)),
        texte(ox + 190, 330, code, { ancre: 'middle', code: true, taille: 16 }),
      ];
      return [
        ...moitie(20, 'chaque cube suit son numéro', "association: 'cle'", ordre, ORANGE),
        ...moitie(480, 'chaque cube va au plus près', "association: 'auto'", [0, 1, 2, 3], VERT),
      ];
    },
  ],
  transition: [
    'Avec un décalage, les cubes partent l’un après l’autre et arrivent tous à la fin du passage',
    900,
    310,
    () => {
      const rangee = (y, d, nom) => [
        texte(40, y + 46, nom, { code: true, gras: true }),
        ...[0, 1, 2, 3].map(
          i =>
            `<rect x="${260 + (i / 3) * d * 560}" y="${y + i * 24}" width="${(1 - d) * 560}" height="17" fill="${i % 2 ? BLEU[1] : BLEU[2]}"/>`,
        ),
      ];
      return [
        texte(260, 40, 'début du passage'),
        texte(820, 40, 'fin', { ancre: 'end' }),
        ...rangee(60, 0, 'decalage: 0'),
        ...rangee(178, 0.6, 'decalage: 0.6'),
        `<path d="M260 52V282M820 52V282" stroke="${ENCRE}" stroke-width="1.5" stroke-dasharray="4 6"/>`,
      ];
    },
  ],
  evenements: [
    'Les connecteurs changent un geste en nombres ; ton code choisit ce qu’ils commandent',
    900,
    320,
    () => [
      ...[
        ['Defilement', 'la molette, le doigt'],
        ['Pointeur', 'la souris, un clic'],
        ['Horloge', 'le temps qui passe'],
      ].flatMap(([n, t], i) => [
        cadre(30, 34 + i * 88, 230, 70),
        texte(48, 64 + i * 88, n, { gras: true, taille: 20 }),
        texte(48, 89 + i * 88, t, { taille: 16 }),
        fleche(`M268 ${69 + i * 88}L352 ${157 + (i - 1) * 24}`),
      ]),
      cadre(362, 100, 190, 114, ORANGE[1]),
      texte(457, 148, 'ton code', { gras: true, taille: 24, ancre: 'middle' }),
      texte(457, 178, 'on(…)', { code: true, ancre: 'middle' }),
      ...[
        ['aller(3)', 'change de page'],
        ['donnees(…)', 'change les valeurs'],
        ['regarder(…)', 'bouge la caméra'],
      ].flatMap(([n, t], i) => [
        fleche(`M560 ${157 + (i - 1) * 24}L630 ${69 + i * 88}`),
        cadre(640, 34 + i * 88, 230, 70, ENCRE),
        texte(658, 64 + i * 88, n, { gras: true, code: true, couleur: '#fff', taille: 18 }),
        texte(658, 89 + i * 88, t, { taille: 16, couleur: '#fff' }),
      ]),
    ],
  ],
  architecture: [
    'Le trajet d’une image dans la bibliothèque, dossier par dossier',
    900,
    330,
    () => {
      const bloc = (x, y, nom, role, C = '#fff', T = ENCRE) => [
        cadre(x, y, 200, 74, C),
        texte(x + 16, y + 31, nom, { gras: true, code: true, taille: 17, couleur: T }),
        texte(x + 16, y + 56, role, { taille: 15, couleur: T }),
      ];
      return [
        ...bloc(30, 40, 'scene/ histoire', 'l’entrée publique'),
        ...bloc(30, 210, 'connecteurs/', 'gestes et temps'),
        ...bloc(350, 40, 'dispositions/', 'où va chaque cube'),
        ...bloc(350, 125, 'animation/', 'comment il y va'),
        ...bloc(350, 210, 'materiaux/', 'de quoi il est fait'),
        ...bloc(670, 40, 'moteur/', 'assemble l’image', ENCRE, '#fff'),
        ...bloc(670, 125, 'rendu/ objets/', 'dessine en 3D', ENCRE, '#fff'),
        ...bloc(670, 210, 'fond/', 'le décor, utilisable seul', ORANGE[1]),
        fleche('M238 77H340'),
        fleche('M130 204V122'),
        fleche('M558 77H660'),
        fleche('M558 162L660 96'),
        fleche('M558 247L660 180'),
      ];
    },
  ],
};

await mkdir(SORTIE, { recursive: true });
await Promise.all(
  Object.entries(SCHEMAS).map(([nom, [titre, w, h, dessiner]]) =>
    writeFile(
      new URL(`${nom}.svg`, SORTIE),
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" font-family="system-ui,'Segoe UI',Helvetica,Arial,sans-serif">
<title>${titre}</title>
<defs>${[
        ['p', ENCRE],
        ['q', ORANGE[1]],
      ]
        .map(
          ([id, c]) =>
            `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`,
        )
        .join('')}</defs>
<rect width="${w}" height="${h}" rx="10" fill="${PAPIER}"/>
${dessiner().join('\n')}
</svg>
`,
    ),
  ),
);
console.log(`${Object.keys(SCHEMAS).length} schémas dans docs/schemas/`);
