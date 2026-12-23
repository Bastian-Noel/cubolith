# Les couleurs

Une couleur s’écrit `'#rrggbb'`, `'#rgb'`, `'rgb(r, g, b)'` ou `[r, g, b]` de 0 à 1. Une valeur invalide est refusée avec un message clair.

## Celles de la scène

```js
couleurs: {
  fond: ['#e8f4ff', '#b9d8f5'], // bas et haut du relief
  encre: '#0a5cab', // les traits du décor, et l’événement « couleurs »
  glace: ['#e0f5fb', '#86c6e8', '#2279cc'], // clair, moyen, profond
  nuit: true, // fond sombre, texte clair
}
```

`h.on('couleurs', ({ ink, nuit, fond }) => …)` donne à ton interface la couleur du moment, pour que tes textes suivent le passage.

## Une couleur par cube

`couleur` se met sur un groupe, ou dans une règle de `colorier` :

```js
groupes: [{ matrice: { plan: [5, 4], remplir: 40 }, couleur: { degrade: ['#2279cc', '#e8503a'], sur: 'x' } }]
colorier: [
  { cubes: [0, 20], couleur: { hasard: ['#f4c542', '#7bd389', '#9b6dff'] } },
  { cubes: [20, 40], couleur: { valeur: (i, s, k) => k / 20, echelle: ['#e0f5fb', '#e8503a'] } },
]
```

| Écriture                             | Résultat                                                       |
| ------------------------------------ | -------------------------------------------------------------- |
| `'#2279cc'`                          | la même pour tous                                              |
| `{ hasard: […] }`                    | une couleur tirée dans la liste, toujours la même pour un cube |
| `{ degrade: […], sur: 'x' }`         | un dégradé le long de `x`, `y`, `z`, ou du rang `k`            |
| `{ radial: […], centre, rayon }`     | un dégradé depuis un point                                     |
| `{ valeur: fonction, echelle: […] }` | une couleur selon une donnée, de 0 à 1                         |
| `(i, cube, rang, n) => …`            | ce que tu veux, ou `null` pour ne rien changer                 |

`force` règle le poids de la couleur, de 0 à 1. Quand deux règles visent le même cube, la dernière gagne.
