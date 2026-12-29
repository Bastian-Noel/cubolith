# Référence

Les types TypeScript (`dist/types/`) décrivent chaque réglage : ton éditeur les complète et signale les fautes.

## Options

Communes à `histoire(options)` et à `scene(bloc, page, options)` :

| Option                                      | Rôle                                      | Par défaut           |
| ------------------------------------------- | ----------------------------------------- | -------------------- |
| `fond`                                      | `false` ou [ses réglages](fond.md)        | les courbes          |
| `infobulle`                                 | bulle de survol de la lib                 | `true`               |
| `choc`                                      | onde au clic                              | `true`               |
| `inclinaison`                               | la caméra penche vers la souris           | `true`               |
| `mouvement`                                 | `'auto'`, `'reduit'` ou `'plein'`         | `'auto'`             |
| `qualite`, `pixelsMax`, `resolutionPassage` | [performances](performances.md)           | `'haute'`            |
| `precharger`                                | `'tout'`, `'voisines'` ou `false`         | selon la fonction    |
| `cubes`, `cubesMax`                         | cubes réservés au départ, plafond         | selon les pages, 600 |
| `pointeur`                                  | ton [`Pointeur`](evenements.md#la-souris) | un neuf              |
| `police`                                    | police du grand chiffre                   | celle du système     |

Pour `histoire()` seulement :

| Option       | Rôle                                         | Par défaut                |
| ------------ | -------------------------------------------- | ------------------------- |
| `toile`      | le `<canvas>`                                | `'#stage'`                |
| `textes`     | un élément par page : la 3D évite sa zone    | `'main > section'`        |
| `defilement` | l’élément qui donne sa hauteur au défilement | créé par la lib           |
| `etiquettes` | où mettre la bulle de survol                 | `'#labs'`, sinon `<body>` |

Pour `scene()` seulement : `types`, `effets`, `materiaux`, `cameras` ([étendre](etendre.md)), et `mobile: true` pour un cadrage de téléphone.

## Réglages d’une page

| Réglage                                       | Rôle                                                                          |
| --------------------------------------------- | ----------------------------------------------------------------------------- |
| `type`                                        | [la forme](formes.md), obligatoire                                            |
| `nom`, `chapitre`                             | pour la désigner, et pour ta barre                                            |
| `camera`                                      | [la caméra](camera.md)                                                        |
| `couleurs`, `colorier`                        | [les couleurs](couleurs.md)                                                   |
| `materiau`                                    | [la matière](materiaux.md)                                                    |
| `position`, `echelle`                         | déplace et agrandit tous les cubes                                            |
| `association`, `transition`, `effet`, `duree` | [le passage](passages.md) vers cette page                                     |
| `survol`                                      | [le texte de la bulle](donnees.md#écrire-la-bulle-de-survol)                  |
| `etiquettes`                                  | [les textes accrochés à la scène](etiquettes.md)                              |
| `chiffre`                                     | un grand nombre derrière la scène : `'−17'`, ou `{ valeur, de }` pour compter |
| `description`                                 | ce que disent les lecteurs d’écran                                            |

## Commandes

| Commande                                           | Effet                                         |
| -------------------------------------------------- | --------------------------------------------- |
| `aller(page)`, `recommencer()`                     | change de page                                |
| `montrer(page)`                                    | remplace la page affichée (`scene` seulement) |
| `page(réglages)`, `demarrer()`, `pages()`          | construit l’histoire (`histoire` seulement)   |
| `donnees(page, nouvelles, comment)`, `serie(page)` | [les données](donnees.md)                     |
| `regarder(camera)`, `camera(nom, réglages)`        | [la caméra](camera.md)                        |
| `type()`, `effet()`, `materiau()`                  | [étendre](etendre.md)                         |
| `on(événement, fonction)`                          | [les événements](evenements.md)               |
| `choc(x, y)`, `toucher(x, y)`, `projeter(x, y, z)` | onde, cube sous un point, place à l’écran     |
| `preparer(page)`, `stats()`                        | [performances](performances.md)               |
| `image(type)`, `film(secondes, { fps })`           | un `Blob` : une image, une vidéo              |
| `detruire()`                                       | arrête tout et libère la carte graphique      |

## Fichiers du paquet

| Import            | Contenu                          |
| ----------------- | -------------------------------- |
| `cubolith`        | la lib minifiée, Three.js à part |
| `cubolith/fond`   | le fond seul                     |
| `cubolith/bundle` | la lib avec Three.js compris     |
| `cubolith/dev`    | la lib lisible, pour déboguer    |

## Messages d’erreur

Une valeur impossible lève une erreur qui nomme la page et propose la correction : « type « colones » inconnu. Voulais-tu dire « colonnes » ? ». Un réglage inconnu est signalé une fois dans la console, sans rien bloquer.
