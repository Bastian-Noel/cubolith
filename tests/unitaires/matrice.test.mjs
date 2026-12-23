// La grammaire des matrices : écritures, répétitions, trous, remplissage.
import assert from 'node:assert/strict';
import { charger, ok } from './outils.mjs';

const { lireMatrice } = await charger('matrice', ["export { lireMatrice } from './dispositions/Matrice'"]);
const forme = m => {
  const c = lireMatrice(m.m, m.n ?? 0);
  return [c.w, c.d, c.h, c.cases.length];
};
const T = [
  ['rangée simple', { m: [1, 1, 1, 1] }, [4, 1, 1, 4]],
  [
    'couche 2 rangées + trou',
    {
      m: [
        [1, 1, 1, 1],
        [1, 1, 0, 1],
      ],
    },
    [4, 2, 1, 7],
  ],
  ['rangée répétée', { m: [[1, 1, 1, 1], 3] }, [4, 3, 1, 12]],
  [
    'couche répétée',
    {
      m: [
        [
          [1, 1],
          [1, 1],
        ],
        2,
      ],
    },
    [2, 2, 2, 8],
  ],
  [
    'trou au milieu après répétition',
    {
      m: [
        [1, 1, 1, 1],
        [1, 1, 0, 1],
        [1, 1, 1, 1],
      ],
    },
    [4, 3, 1, 11],
  ],
  ['texte', { m: '#####/##.##' }, [5, 2, 1, 9]],
  ['texte à deux couches', { m: '##/##|#.' }, [2, 2, 2, 5]],
  ['plan seul : autant de couches que de cubes', { m: { plan: [5, 4] }, n: 40 }, [5, 4, 2, 40]],
  ['plan avec couches', { m: { plan: [5, 4], couches: 2 } }, [5, 4, 2, 40]],
  ['plan avec remplir', { m: { plan: [5, 4], remplir: 41 } }, [5, 4, 3, 41]],
];

/** Le message d'une comparaison ratée, ou rien. */
const ecart = (obtenu, attendu) => {
  try {
    assert.deepEqual(obtenu, attendu);
  } catch {
    return `attendu ${JSON.stringify(attendu)}, obtenu ${JSON.stringify(obtenu)}`;
  }
  return '';
};
for (const [nom, matrice, attendu] of T) ok(nom, !ecart(forme(matrice), attendu), ecart(forme(matrice), attendu));

// ordre : colonnes d'abord, puis rangées de l'arrière vers l'avant, puis couches de bas en haut
const { cases } = lireMatrice(
    [
      [
        [1, 1],
        [1, 0],
      ],
      [
        [0, 1],
        [1, 1],
      ],
    ],
    0,
  ),
  ordre = ecart(cases, [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ]);
ok('ordre de numérotation', !ordre, ordre);
