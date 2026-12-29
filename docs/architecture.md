# Architecture

![Le trajet d’une image, dossier par dossier](schemas/architecture.svg)

## Les dossiers de `src/`

| Dossier                                                  | Responsabilité                                                                         |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `index.ts`, `api.ts`                                     | ce qui est public : les exports et les types                                           |
| `histoire.ts`                                            | `histoire()` et `scene()`                                                              |
| `hotes/`                                                 | où s’affiche la scène : la fenêtre ou un bloc                                          |
| `connecteurs/`                                           | défilement, souris, horloge ; aucun ne connaît la 3D                                   |
| `dispositions/`                                          | où va chaque cube ; un fichier par forme dans `types/`                                 |
| `animation/`                                             | association, trajets, effets, mélange de deux pages                                    |
| `materiaux/`                                             | les matières, en GLSL                                                                  |
| `fond/`                                                  | le décor, compilé aussi tout seul                                                      |
| `objets/`                                                | banquise, mer, relief, lames, sculptures                                               |
| `rendu/`                                                 | shaders, cubes instanciés, constantes partagées                                        |
| `moteur/`                                                | assemble tout : boucle, places, image, survol, préchargement                           |
| `camera/`, `scene/`, `donnees/`, `interface/`, `outils/` | cadrage, état d’un cube, séries, accessibilité, étiquettes et film, fonctions communes |

## Quelques règles

- **Un cube est un numéro** et quelques canaux : place, taille, rotation, chaleur, fissure, fonte, givre, teinte. Une forme les remplit, un effet les modifie.
- **Un passage est une fonction pure** de son avancement, de 0 à 1. Il se rejoue donc pareil dans les deux sens.
- **Chaque cube est une petite boîte** dont le shader calcule la surface par lancer de rayon. C’est ce qui permet les arêtes rondes, les fissures et la fonte sans changer de maillage.
- **Rien n’est créé pendant l’animation** : les cubes viennent d’une réserve, agrandie à la demande.

## Travailler sur la lib

```sh
npm install
npm run construire     # dist/
npm run surveiller     # la même chose à chaque modification
npm run site           # _site/ : accueil, démos, documentation
npm run servir         # http://127.0.0.1:8134/cubolith/
npm test               # sans navigateur
npm run test:navigateur # avec Chrome
npm run captures       # refait les images de la documentation (Chrome et ffmpeg)
```

Les shaders sont écrits lisiblement dans des fichiers `.glsl` ; la construction les compacte. Voir aussi [comment participer](https://github.com/Bastian-Noel/cubolith/blob/main/CONTRIBUTING.md).
