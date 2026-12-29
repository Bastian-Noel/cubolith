# Les événements

Les connecteurs changent un geste en nombres. Ils ne savent rien de la 3D : c’est ton code qui choisit ce qu’ils commandent.

![Les connecteurs envoient des événements à ton code](schemas/evenements.svg)

## Écouter la scène

```js
h.on('etape', ({ index }) => …); // la page affichée change
h.on('image', ({ pos, projeter }) => …); // à chaque image
h.on('couleurs', ({ ink, nuit, fond }) => …); // la couleur du texte suit la scène
h.on('cube:survol', ({ i }) => …); // le cube sous la souris, −1 si aucun
h.on('pret', ({ index }) => …); // un passage est préparé
```

`projeter(x, y, z)` rend la place à l’écran d’un point de la scène, en pixels. Pour accrocher des textes à la scène, [`Etiquettes`](etiquettes.md) s’en sert à ta place. `on` rend une fonction qui arrête l’écoute.

## Le défilement

`h.defilement` mesure le défilement et ramène la page sur une étape.

```js
h.defilement.aller(5); // un bouton, un point de la barre
h.defilement.on('position', ({ total, sens }) => …); // 3.38 : entre l’étape 3 et la 4
h.defilement.on('arret', ({ index }) => …);
```

Il marche aussi seul : `new Defilement({ etapes: 15 })`.

## La souris

```js
const pointeur = new Pointeur({ ignorerDeplacement: '.carte, nav', ignorerClic: 'button, a, nav' });
const h = histoire({ toile: '#scene', pointeur });
pointeur.on('deplace', ({ nx, ny, ndc }) => …); // de −1 à 1 ; ndc vaut null sur un élément ignoré
pointeur.on('clic', ({ x, y, ndc }) => …);
```

Pour savoir quel cube est touché : `const { i, info } = s.toucher(x, y)`, avec `x` et `y` de −1 à 1.

## Ta propre bulle

```js
const h = histoire({ toile: '#scene', infobulle: false, choc: false });
h.on('bulle', ({ texte, x, y }) => maBulle.montrer(texte, x, y));
h.on('bulle:fin', () => maBulle.cacher());
```

`choc: false` coupe l’onde au clic ; `h.choc(x, y)` la lance quand tu veux.

## L’horloge

```js
const horloge = new Horloge({ nombre: 6, intervalle: 1500, boucle: false });
horloge.on('tic', ({ index }) => s.montrer(etapes[index]));
horloge.on('fin', () => …);
horloge.demarrer(); // arreter(), aller(i)
```

La démo [Construire un phare](https://bastian-noel.github.io/cubolith/demos/phare.html) la branche sur des boutons et sur le clavier.

## Le son

cubolith ne joue aucun son, mais dit ce qui se passe. Appelle d’abord `h.audio(true)` : sans cela, aucun événement sonore n’est calculé.

| Événement          | Contenu                | Moment                                                                                   |
| ------------------ | ---------------------- | ---------------------------------------------------------------------------------------- |
| `etape`            | `{index}`              | on change de page                                                                        |
| `ambiance`         | `{dt, vitesse, chaud}` | à chaque image : vitesse du défilement, chaleur de la page (0 à 1)                       |
| `cube:ouvre`       | `{i, n, pan}`          | un cube se fissure ; `n` : combien en même temps ; `pan` : −1 à 1, sa place dans l'écran |
| `cube:ferme`       | `{i, n, pan}`          | un cube se ressoude                                                                      |
| `banquise:fissure` | `{pan}`                | un morceau de banquise se détache                                                        |
| `lames:grain`      | `{}`                   | les milliers de jours bougent (pluie de grains)                                          |
| `cran`             | `{k, monte}`           | le grand chiffre monte ou descend d'un cran                                              |
| `courbe`           | `{valeur}`             | une courbe du relief s'efface                                                            |
| `cube:note`        | `{i, pan}`             | on survole un cube                                                                       |
| `craque`           | `{v, pan}`             | ton code a appelé `h.craque(v)`                                                          |
