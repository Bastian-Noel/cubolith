# Le fond

Le décor derrière les cubes est un module à part. Tu peux le régler, le couper, ou l’utiliser sans aucun cube.

## Régler celui d’une scène

```js
scene('#bloc', page, { fond: { motif: 'points', nombre: 40, vitesse: 0.5 } });
scene('#bloc', page, { fond: false }); // transparent : on voit ta page derrière les cubes
```

| Réglage                | Rôle                                                                   | Par défaut           |
| ---------------------- | ---------------------------------------------------------------------- | -------------------- |
| `motif`                | `'courbes'`, `'grille'`, `'points'`, `'hachures'`, `'uni'`, ou le tien | `'courbes'`          |
| `nombre`               | nombre de courbes, ou de répétitions du motif                          | 30 pour les courbes  |
| `epaisseur`, `opacite` | le trait                                                               | 1                    |
| `vitesse`              | vitesse du tracé et du terrain ; 0 : immobile                          | 1                    |
| `echelle`              | taille des collines                                                    | 1                    |
| `ombre`                | ombre des pentes                                                       | 1                    |
| `souris`               | creux sous la souris ; 0 : aucun                                       | 1                    |
| `tirets`, `croix`      | courbes en tirets, petites croix de carte                              | oui pour les courbes |

Les couleurs viennent de la page : `couleurs.fond` et `couleurs.encre`. Le type `relief` a besoin des courbes : avec lui, un autre motif est ignoré et la console le dit.

## L’utiliser seul

`cubolith/fond` pèse sept fois moins que la lib entière.

```js
import { fond } from 'cubolith/fond';

const f = fond('#entete', { couleurs: ['#ff7a59', '#7a1f6b'], encre: '#ffe9c7', motif: 'courbes' });
f.regler({ nombre: 50 }); // change ce réglage, garde les autres
f.choc(0, 0); // lance une onde au centre (de −1 à 1)
f.detruire();
```

La démo [Les Crêtes sonores](https://bastian-noel.github.io/cubolith/demos/crete.html) n’utilise que lui.

## Écrire ton motif

Donne une expression GLSL qui rend un nombre de 0 (rien) à 1 (trait plein). Elle reçoit `p` (la place sur le terrain), `h` (l’altitude, de 0 à 1), `px` (la taille d’un pixel) et `uTime` (les secondes).

```js
fond('#entete', { motif: { glsl: 'smoothstep(.0, .02, sin(p.x * 9. + h * 14.) - .6)' } });
```
