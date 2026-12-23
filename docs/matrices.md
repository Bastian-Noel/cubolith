# Dessiner une matrice

Une matrice décrit un bloc de cubes. La façon la plus simple est un dessin en texte.

![Une matrice en texte et les cubes qu’elle place](schemas/matrice.svg)

## Toutes les écritures

| Écriture                   | Résultat                                                                   |
| -------------------------- | -------------------------------------------------------------------------- |
| `'#####/#.#.#/#####'`      | texte : `#` cube, `.` trou, `/` rangée suivante, `\|` couche suivante      |
| `[[1,1,1,1],[1,1,0,1]]`    | une couche de deux rangées (`0` = trou)                                    |
| `[[1,1,1,1],3]`            | un nombre après une rangée la répète : 3 rangées                           |
| `[[[1,1],[1,1]],2]`        | un nombre après une couche la répète : 2 couches                           |
| `{plan:[5,4]}`             | grille pleine 5 × 4, autant de couches qu'il faut pour les cubes du groupe |
| `{plan:[5,4], couches:2}`  | deux couches pleines                                                       |
| `{plan:[5,4], remplir:41}` | 41 cubes, la dernière couche incomplète                                    |

Si un groupe a plus de cubes que la matrice n’a de places, la lib le dit et refuse la page.

## Plusieurs groupes

```js
{
  type: 'matrice',
  groupes: [
    { nom: 'restent', matrice: { plan: [5, 4], remplir: 40 }, x: -1.5 },
    { nom: 'perdus', matrice: { plan: [3, 4], remplir: 12 }, x: 4, couleur: '#7a1fd6', eclats: 0.6 },
  ],
}
```

Le `nom` d’un groupe sert partout : dans `survol`, dans `colorier`, et dans les [passages](passages.md), où un groupe garde son identité d’une page à l’autre.

Sans `cubes`, la lib numérote les groupes à la suite. Pour choisir les numéros, écris une plage `cubes: [40, 52]` (le dernier n’est pas compris) ou plusieurs : `cubes: [[50, 52], [0, 8]]`.
