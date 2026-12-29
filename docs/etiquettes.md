# Les étiquettes

Une étiquette est un texte accroché à un point de la scène. Elle le suit quand la caméra bouge.

```js
import { scene, Etiquettes } from 'cubolith';

const s = scene('#ventes', {
  type: 'colonnes',
  valeurs: [3, 5, 2],
  etiquettes: () => [{ texte: 'record', point: [0, 2, 0], style: 'grand', decalage: [70, -40] }],
});
new Etiquettes(s);
```

Avec `histoire()`, écris `new Etiquettes(h)` avant `h.demarrer()`.

## Une étiquette

| Réglage    | Rôle                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------ |
| `texte`    | ce qui est écrit ; `\n` va à la ligne                                                            |
| `point`    | l’endroit montré, `[x, y, z]` dans la scène                                                      |
| `style`    | une ou plusieurs classes CSS, à toi de les écrire                                                |
| `decalage` | écart en pixels, `[droite, bas]` ; s’il monte ou descend, un trait relie l’étiquette à son point |

`etiquettes` est une fonction, appelée à chaque image : la liste peut changer avec tes données. Pour certaines formes, elle reçoit des repères, comme `cases.y(…)` pour le type `cases`.

## L’apparence

La lib place, ton CSS habille. Chaque étiquette porte la classe `lab`, son `style`, et `reliee` si elle a un trait.

```css
.lab {
  font: 14px system-ui;
}
.lab.grand {
  font-size: 28px;
}
```

La bulle de survol porte les classes `lab f`.

## Les options

```js
new Etiquettes(h, { dans: '#labs', traits: '#fils', marges: { haut: 60, bas: 84 } });
```

| Option           | Rôle                                                                                              | Par défaut                         |
| ---------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `dans`           | ton élément, qui couvre la scène ; ton CSS y met `.lab` en `position: absolute`, en haut à gauche | créé par la lib                    |
| `traits`         | ton `<svg>` pour les traits, de la taille de la scène                                             | créé par la lib                    |
| `marges`         | pixels gardés libres : `cotes` depuis le bord de l’étiquette, `haut` et `bas` depuis son milieu   | `{ haut: 24, bas: 24, cotes: 10 }` |
| `decalageMobile` | part du décalage gardée sur téléphone                                                             | `0.45`                             |
| `placer`         | ta façon de placer une étiquette                                                                  | aucune                             |

## Placer soi-même

`placer` reçoit chaque étiquette, avec son point et sa taille en pixels. Rends une place, `false` pour la cacher, ou rien pour laisser faire la lib.

```js
new Etiquettes(h, {
  placer(etiquette, { point, largeur, hauteur, image }) {
    if (h.ecran.m && etiquette.decalage) return false; // pas la place sur téléphone
    if (etiquette.style === 'titre') return { x: point.x, y: 40, trait: { x: point.x, y: 50 } };
  },
});
```

`trait` dit d’où part le trait ; sans lui, il n’y en a pas. `opacite`, de 0 à 1, est facultative.

`detruire()` retire tout. Pour te passer de cette classe, écoute l’événement [`image`](evenements.md) : il donne la même liste, et `projeter`.
