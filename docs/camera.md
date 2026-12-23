# La caméra

![Tour, hauteur, distance et décalage](schemas/camera.svg)

```js
{ type: 'colonnes', valeurs: [3, 5, 2], camera: { tour: 25, hauteur: 22, distance: 9, decalage: -0.12 } }
```

| Réglage    | Effet                                                                         |
| ---------- | ----------------------------------------------------------------------------- |
| `tour`     | angle autour de la scène, en degrés                                           |
| `hauteur`  | angle de plongée, en degrés                                                   |
| `distance` | hauteur de scène visible ; `'auto'` cadre tous les cubes                      |
| `decalage` | place de la scène dans l’image, en part de la largeur (0,17 : vers la droite) |
| `dy`       | la même chose en hauteur (0,1 : vers le bas), quand `distance` est donnée     |

Dans une `scene()`, `distance` vaut `'auto'` si tu ne l’écris pas. Dans une histoire, une page sans caméra prend `tour: 45, hauteur: 30, distance: 9.2`.

## Des caméras prêtes

```js
h.camera('haute', { tour: 40, hauteur: 28, distance: 9 });
h.page({ …, camera: 'haute' });
h.page({ …, camera: { base: 'haute', tour: '+70', hauteur: '-6' } }); // la même, un peu déplacée
```

Une valeur entre apostrophes avec un signe s’ajoute à celle de la base.

## Bouger tout de suite

```js
s.regarder({ tour: 60 }); // seulement ce que tu donnes
const { tour, hauteur, distance } = s.regarder(); // lit le cadrage affiché
```

C’est ce qu’utilise [L’atelier kintsugi](https://bastian-noel.github.io/cubolith/demos/kintsugi.html) pour tourner le vase à la souris. La caméra penche légèrement vers la souris ; `inclinaison: false` l’en empêche.
