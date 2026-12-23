# Les formes

Seize types de page. Le [catalogue](https://bastian-noel.github.io/cubolith/catalogue/index.html) permet d’en essayer la plupart en direct. Pour en ajouter une, voir [étendre la lib](etendre.md#ajouter-une-forme).

`chaud`, `eclats` et les réglages semblables acceptent un nombre de 0 à 1, ou une fonction du rang du cube.

## Matrice

Un ou plusieurs blocs rangés. Chaque groupe a sa matrice, sa place, sa matière.

![Matrice](images/formes/matrice.webp)

```js
{
  type: 'matrice',
  groupes: [
    { nom: 'grand', matrice: '#####/#...#/#####', taille: 0.8 },
    { nom: 'petit', matrice: '##/##', taille: 0.8, x: 4.2, couleur: '#e8503a' },
  ],
}
```

Réglages : `groupes: [{ nom, matrice, cubes, taille, pas, x, y, z, chaud, eclats, couleur, materiau }]`. Voir [dessiner une matrice](matrices.md).

## Colonnes

Un tas de cubes par valeur : on peut les compter.

![Colonnes](images/formes/colonnes.webp)

```js
{ type: 'colonnes', valeurs: [3, 5, 2, 7, 4] }
```

Réglages : `valeurs`, `taille`, `ecart` (entre deux colonnes), `pas` (entre deux étages), `x`, `y`, `z`, `chaud(colonne, rang, valeur)`.

## Barres

Un cube étiré par valeur. Au-dessus du seuil, il chauffe.

![Barres](images/formes/barres.webp)

```js
{ type: 'barres', valeurs: [12, 18, 25, 16], hauteur: 0.12, seuil: 22 }
```

Réglages : `valeurs`, ou `series: [{ valeurs, y }]` pour plusieurs rangées ; `hauteur` d’une unité, `ecart`, `largeur`, `profondeur`, `seuil`.

## Anneau

Les parts d’un tout.

![Anneau](images/formes/anneau.webp)

```js
{
  type: 'anneau',
  n: 60,
  parts: [
    { nom: 'éolien', valeur: 30, couleur: '#2fa75a' },
    { nom: 'solaire', valeur: 70, couleur: '#f0a81c' },
  ],
}
```

Réglages : `parts: [{ nom, valeur, couleur, materiau }]`, `n` cubes, `rayon`, `tours`, `couche: false` pour le mettre debout.

## Surface

Une grille de valeurs, vue comme un paysage.

![Surface](images/formes/surface.webp)

```js
{ type: 'surface', valeurs: [[2, 5, 3], [4, 8, 6]], hauteur: 0.35, seuil: 5 }
```

Réglages : `valeurs` rangée par rangée, de l’arrière vers l’avant ; `hauteur`, `taille`, `ecart`, `seuil`.

## Piles

Avant et après, par catégorie. Les cubes perdus flottent, cassés.

![Piles](images/formes/piles.webp)

```js
{ type: 'piles', categories: [{ nom: 'hiver', avant: 9, apres: 6 }] }
```

Réglages : `categories: [{ nom, avant, apres }]`, `ecart`, `pas`, `taille`.

## Cases

Le prévu en cases vides, le mesuré en cubes.

![Cases](images/formes/cases.webp)

```js
{ type: 'cases', groupes: [{ mesures: 12, prevus: 15, y: 0.6 }] }
```

Réglages : `groupes: [{ mesures, prevus, y, chaud }]`, `pas`, `taille`.

## Carte

Un point par lieu.

![Carte](images/formes/carte.webp)

```js
{ type: 'carte', points: [[1, 0, 0.9], [2, 1, 0.4]] }
```

Réglages : `points: [[colonne, ligne, part restante de 0 à 1]]`, `taille`, `ecart`, `hauteurs`.

## Texte

Un mot ou un nombre écrit en cubes.

![Texte](images/formes/texte.webp)

```js
{ type: 'texte', mot: '−17 %' }
```

Réglages : `mot` (lettres, chiffres et `- + % . , ! ? :`), `taille`, `pas`.

## Nuée

Des cubes dispersés, toujours aux mêmes places. Pratique pour ouvrir une histoire.

![Nuée](images/formes/nuee.webp)

```js
{ type: 'nuee', n: 40, zone: [7, 4, 4] }
```

Réglages : `n`, `zone: [largeur, hauteur, profondeur]`, `centre`, `taille: [min, max]`, `chaud(i)`.

## Libre

Chaque cube à la main.

![Libre](images/formes/libre.webp)

```js
{ type: 'libre', n: 36, place: i => [Math.cos(i / 4) * 1.8, i / 11 - 1.6, Math.sin(i / 4) * 1.8] }
```

Réglages : `places: [[x, y, z], { p: [x, y, z], taille, chaud, tour, groupe }]`, ou `place(i)` avec `n`.

## Tas

L’ancienne écriture de `matrice` : des blocs pleins, donnés par leur nombre de colonnes.

```js
{ type: 'tas', groupes: [{ nombre: 40, colonnes: 5, profondeur: 4 }] }
```

Réglages : `groupes: [{ nombre, cubes, colonnes, profondeur, taille, x, y, z, restent }]`. Au-delà de `restent`, les cubes s’envolent.

## Lames

Des milliers de jours d’un coup, un trait par jour.

![Lames](images/formes/lames.webp)

```js
{ type: 'lames', valeurs: temperatures, debut: '2010-01-01' }
```

Réglages : `valeurs` de −1 à 1 (un nombre par jour), ou `jours` (un caractère par jour) ; `debut`, `tri: true` pour les ranger.

## Relief

Une forme en courbes de niveau, à partir de ton contour.

![Relief](images/formes/relief.webp)

```js
{ type: 'relief', contour: [[0, 1], [0.6, -0.8], [-0.9, 0.3]], niveaux: [40, 30, 20, 10] }
```

Réglages : `contour` (un polygone, à n’importe quelle échelle), quatre `niveaux` ; ou plusieurs formes avec `contours` et `ville()`.

## Sculptures

Jusqu’à six objets taillés dans la glace, au-dessus et au-dessous de l’eau.

![Sculptures](images/formes/sculptures.webp)

```js
{ type: 'sculptures', objets: [{ forme: 'arbre', couleur: '#2fa75a' }] }
```

Réglages : `forme` : `arbre`, `ble`, `cloche`, `velo`, `maison` ou `eolienne` ; `couleur`, `lacet`, `places`, `taille`.

## Banquise

Un bloc de glace dans la mer. Il compte toujours 52 morceaux, dont 12 peuvent disparaître.

![Banquise](images/formes/banquise.webp)

```js
{ type: 'banquise', eclats: 22 }
```

Réglages : `perdus: true` cache les 12 morceaux, `coupe: true` montre sous l’eau, `chaleur: { dessous, dessus }` ajoute des cubes rouges.
