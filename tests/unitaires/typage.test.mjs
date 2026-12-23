// les types publics. tests/unitaires/typage/ok.ts doit compiler ; tests/unitaires/typage/ko.ts doit être refusé, ligne par ligne.
import { spawnSync } from 'node:child_process';
import { ok, RACINE } from './outils.mjs';
const tsc = f =>
  spawnSync(
    'npx',
    [
      'tsc',
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'es2022',
      '--module',
      'esnext',
      '--moduleResolution',
      'bundler',
      '--lib',
      'es2022,dom',
      f,
    ],
    { cwd: RACINE, shell: true, encoding: 'utf8' },
  );

const a = tsc('tests/unitaires/typage/ok.ts');
ok('un usage correct compile sans erreur', a.status === 0, (a.stdout + a.stderr).trim().split('\n').slice(0, 4).join(' | '));
const k = tsc('tests/unitaires/typage/ko.ts'),
  lignes = new Set([...(k.stdout + k.stderr).matchAll(/ko\.ts\((\d+),/g)].map(m => +m[1]));
ok('un usage faux est refusé', k.status !== 0);
for (const [l, quoi] of [
  [4, 'un mode de préchargement inconnu'],
  [5, 'une page sans type'],
  [6, "une propriété d'événement inexistante"],
  [7, 'des valeurs qui sont du texte'],
  [8, 'une horloge sans nombre'],
  [9, 'un nombre utilisé comme du texte'],
  [10, 'une caméra avec une valeur absurde'],
  [11, 'des flocons qui sont du texte'],
  [12, "une sculpture qui n'existe pas"],
  [13, 'une association inconnue'],
  [14, 'un chemin de transition inconnu'],
  [15, 'un décalage qui est du texte'],
])
  ok(`ligne ${l} signalée : ${quoi}`, lignes.has(l));
ok(
  "rien d'autre n'est signalé",
  [...lignes].every(l => l >= 4 && l <= 15),
  [...lignes].join(),
);
