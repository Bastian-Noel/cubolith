# Performances

Ce qui coûte, c’est le nombre de pixels de cubes à calculer, bien plus que le nombre de cubes.

## La qualité

```js
histoire({ qualite: 'basse' });
histoire({ pixelsMax: 1.25, resolutionPassage: 0.8 }); // ou chaque valeur
```

| `qualite` | pixels par pixel au plus | résolution pendant un passage | petits cubes                                                       |
| --------- | ------------------------ | ----------------------------- | ------------------------------------------------------------------ |
| `haute`   | 2                        | × 1                           | tous les pas : l'image d'origine                                   |
| `moyenne` | 1,5                      | × 0,85                        | tous les pas                                                       |
| `basse`   | 1                        | × 0,7                         | 16 pas de recherche au lieu de 24, 4 au lieu de 7 pour l'épaisseur |

La lib baisse aussi sa netteté toute seule quand la carte graphique peine : `h.stats().echelle` le dit.

Mesures faites sur un seul PC à carte graphique rapide, dans une fenêtre de 1440 × 860 : 1 ms par image à la densité 1, 1,9 ms à 2, 6,6 ms à 4. En passant de 60 à 600 cubes : de 0,6 à 2 ms.

## Le préchargement

| `precharger`                             | Effet                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| `'tout'` (par défaut dans une histoire)  | tout est prêt avant l’affichage : départ long, aucun passage n’accroche                     |
| `'voisines'` (par défaut dans une scène) | la première page s’affiche tout de suite, les voisines se préparent pendant les temps morts |
| `false`                                  | rien n’est préparé                                                                          |

`h.preparer('Projection')` force une page ; l’événement `pret` prévient quand elle l’est.

## Plusieurs scènes

Une scène hors de l’écran ne calcule rien. Un navigateur accepte une quinzaine de toiles 3D en même temps : appelle `detruire()` sur celles qui ne servent plus.

## Limites connues

- 600 cubes par scène ; `cubesMax` change ce plafond. Pour des milliers de valeurs, utilise `lames`.
- Essayé sur Chromium et Firefox, sous Windows. **Pas encore essayé** : Safari, un vrai téléphone, un ordinateur peu puissant.
- Three.js : essayé avec 0.139, 0.150, 0.170 et 0.187. Avant la 0.139, la lib ne démarre pas.
- `cubolith/bundle`, avec Three.js compris, pèse 479 Ko (environ 150 Ko compressé).
