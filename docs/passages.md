# Les passages

Un passage emmène les cubes de la page d’avant à celle-ci. Ses réglages s’écrivent sur la page d’arrivée.

```js
{
  type: 'colonnes',
  valeurs: [6, 9, 5],
  duree: 1.2, // secondes, quand le passage est joué par montrer()
  association: 'auto',
  effet: 'tourbillon',
  transition: { force: 0, chemin: 'arc', decalage: 0.5, ordre: 'centre' },
}
```

## Qui va où

![Chaque cube suit son numéro, ou va au plus près](schemas/association.svg)

- `association: 'cle'`, par défaut : le cube numéro k va à la place numéro k. À toi de numéroter ce qui doit se suivre.
- `association: 'auto'` : la lib choisit pour que la distance totale soit la plus courte possible.

En mode `'auto'`, un cube rejoint d’abord un groupe du même nom (`nom` d’un groupe). Les places en trop font naître un cube, les cubes en trop disparaissent. Quelques cas sont refusés avec un message : la première page, la `banquise`, les `sculptures`, les `lames`, et les pages qui utilisent `fonte` ou `regel` sans groupe nommé.

## Le trajet

![Le décalage étale les départs](schemas/transition.svg)

| Réglage             | Valeurs                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `force`             | casse et dispersion en route, de 0 (les cubes glissent, entiers) à 1 (par défaut). Toute la page                                 |
| `eviter`            | `true` : les cubes s'écartent pour ne pas se traverser ; `force` vaut alors 0. Toute la page                                     |
| `chemin`            | `'droit'` (par défaut), `'arc'`, `'courbe'`, `'spirale'`, `'chute'`, ou une fonction `(cube, x) => …`                            |
| `hauteur`           | pour `'arc'`, `'courbe'` et `'chute'` (1,5)                                                                                      |
| `decalage`          | étalement des départs, de 0 (tous ensemble) à 0,9. Par défaut 0,42                                                               |
| `ordre`             | quand chaque cube part : `'centre'`, `'bord'`, `'haut'`, `'bas'`, `'gauche'`, `'droite'`, `'hasard'`, `'ordre'`, ou une fonction |
| `entree` / `sortie` | un effet nommé pour les cubes qui naissent / disparaissent                                                                       |
| `groupes`           | `{nom: {…}}` : les mêmes réglages pour un seul groupe                                                                            |

```js
transition: {
  chemin: 'arc',
  groupes: { perdus: { chemin: 'chute', decalage: 0.7 } }, // un groupe à part
}
```

## Les effets

```js
effet: 'tourbillon'
effet: ['vague', { type: 'tourbillon', angle: 3 }] // un départ et un mouvement
effet: { type: 'fonte', groupe: 'perdus' }
```

| Effet                               | Ce qu’il fait                                                |
| ----------------------------------- | ------------------------------------------------------------ |
| `eclater`                           | les cubes se brisent et se reforment à l’arrivée             |
| `tourbillon`                        | tout tourne autour du centre                                 |
| `saut`                              | chaque cube bondit                                           |
| `dissoudre`                         | les cubes s’effacent puis reviennent                         |
| `envol`                             | ils montent et redescendent                                  |
| `fonte`, `regel`                    | un groupe de 12 cubes au plus devient de l’eau, ou l’inverse |
| `vague`, `ligne`, `hasard`, `ordre` | ils ne changent que le moment où chaque cube part            |

Un effet ne dépend que de l’avancement du passage : en remontant la page, il se rejoue à l’envers. Si le système demande moins de mouvement, les passages deviennent immédiats.
