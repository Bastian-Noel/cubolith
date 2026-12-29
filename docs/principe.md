# Comment ça marche

## Des pages, et des cubes qui voyagent

Une **page** dit où sont les cubes, de quoi ils sont faits et d’où on les regarde. Entre deux pages, il y a un **passage** : chaque cube quitte son ancienne place et rejoint la nouvelle.

![Une page, un passage, une autre page](schemas/voyage.svg)

Les cubes ne sont pas recréés d’une page à l’autre. C’est ce qui permet à un bloc de glace de devenir un histogramme sous les yeux de la personne qui regarde.

## Qui fait quoi

![Ton code décrit les pages et reçoit des événements](schemas/roles.svg)

cubolith n’écrit ni titre, ni bouton, ni barre de progression, et ne joue aucun son. Il envoie des événements ; ton code décide. Deux exceptions, que tu peux couper : la bulle de survol (`infobulle: false`) et l’onde au clic (`choc: false`). Et une aide, si tu la demandes : [`Etiquettes`](etiquettes.md) accroche tes textes à la scène.

## Deux portes d’entrée

| Fonction              | Pour quoi                                                  |
| --------------------- | ---------------------------------------------------------- |
| `scene(bloc, page)`   | une scène dans n’importe quel bloc, autant qu’on veut      |
| `histoire({ toile })` | une suite de pages en plein écran, menée par le défilement |

Les deux partagent les mêmes pages, les mêmes événements et presque toutes les mêmes commandes.

## Les numéros des cubes

Chaque cube a un numéro. Par défaut, le numéro 12 d’une page va à la place numéro 12 de la suivante : garde les mêmes numéros pour la même chose, et les passages racontent quelque chose. Les cubes en trop disparaissent, ceux qui manquent apparaissent.

Pour ne pas t’en occuper, écris `association: 'auto'` : la lib envoie chaque cube vers la place la plus proche. Voir [les passages](passages.md#qui-va-où).
