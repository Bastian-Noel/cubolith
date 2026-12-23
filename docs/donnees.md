# Les données

## Changer des valeurs

```js
s.donnees('Ventes', { valeurs: [1, 2, 3] });
s.donnees('Ventes', { valeurs: [1, 2, 3] }, { duree: 0.7, force: 0, decalage: 0 });
```

On désigne la page par son `nom` ou son numéro. Tout réglage de la page peut changer : `valeurs`, `seuil`, `groupes`, `materiau`…

- `duree` : en secondes (1,7).
- `force` : casse et dispersion en route, de 0 à 1 (0,8).
- `decalage` : étalement des départs, de 0 à 0,9 (0,35).

Si les nouvelles données sont refusées, par exemple plus de 600 cubes, la page garde les anciennes et l’erreur dit pourquoi.

## Suivre une série en direct

```js
const serie = s.serie('Mesures', { max: 28 });
serie.ajouter(7.2); // entre à droite ; la plus ancienne sort
serie.valeurs; // les 28 dernières
```

La démo [Le Morbas en direct](https://bastian-noel.github.io/cubolith/demos/volcan.html) l’utilise avec une [horloge](evenements.md#lhorloge).

## Écrire la bulle de survol

`survol` reçoit ce que la forme sait du cube touché :

```js
survol: ({ colonne, valeur }) => `${JOURS[colonne]} : ${valeur}`
```

| Forme            | Ce que `survol` reçoit       |
| ---------------- | ---------------------------- |
| `colonnes`       | `colonne`, `rang`, `valeur`  |
| `barres`         | `valeur`, `index`, `serie`   |
| `anneau`         | `nom`, `valeur`              |
| `surface`        | `ligne`, `colonne`, `valeur` |
| `matrice`, `tas` | `groupe`, `rang`, `cube`     |
| `libre`          | `cube`                       |
