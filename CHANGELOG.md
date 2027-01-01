# Historique des versions

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le [versionnage sémantique](https://semver.org/lang/fr/).

## [0.6.3] : l'eau ne disparaît plus

### Corrigé

- Effet « fonte » : l'eau reste affichée tant qu'on est sur la page, même si la page suivante n'a pas l'effet « regel ». Elle disparaissait dès que la page s'arrêtait.
- Effet « regel » : l'eau devient des cubes à la taille de la page, sans saut à la fin. Une page qui a moins de 12 cubes à regeler ne montre plus de cube en trop.

## [0.6.2] : les lames se trient sur place

### Ajouté

- Lames : `donnees(page, { tri: true })` range les jours sur place, en glissant, et le survol suit le rangement.

### Corrigé

- Le grand chiffre garde toutes les décimales écrites : « 0,37 » s'affichait « 0,4 ».

## [0.6.1] : le survol des lames

### Corrigé

- Page « lames » : l'infobulle et la lame éclairée sont celles du jour sous le curseur. La hauteur des lames n'était pas comptée, et le curseur désignait un jour placé plus loin derrière.

## [0.6.0] : les étiquettes

### Ajouté

- `new Etiquettes(scene)` affiche les étiquettes des pages : elles suivent leur point, restent dans la scène, tracent leur trait et s'effacent avec la page. `placer` permet d'en placer certaines soi-même.

### Modifié

- Une étiquette s'écrit `{ texte, point, style, decalage }`. Le type `Etiquette` décrivait une liste `[texte, x, y, z…]`, que la bibliothèque n'affichait pas.

## [0.5.1] : la page npm à jour

Le code de la bibliothèque ne change pas.

### Corrigé

- Le `README.md` et la documentation ne disent plus que le paquet manque sur npm.

### Modifié

- Les versions partent maintenant toutes seules sur npm quand elles sont créées sur GitHub.

## [0.5.0] : le fond à part et la première version sur GitHub

### Ajouté

- `cubolith/fond` : le décor seul, sans cube, avec `fond(bloc, réglages)`.
- `fond` accepte des réglages : cinq motifs, nombre, épaisseur, opacité, vitesse, échelle, ombre, souris, ou ton motif en GLSL.
- Un site avec six démos, une documentation illustrée, le catalogue et l'éditeur.

### Modifié

- Le code est rangé par responsabilité, et les shaders sont écrits lisiblement puis compactés à la construction.

### Corrigé

- `choc(x, y)` appelé par le code ne fait plus croire que la souris est à cet endroit.

## [0.4.0] : éditeur de vues et matériaux refaits

### Ajouté

- Éditeur de vues (`catalogue/editeur.html`) : caméra et blocs à la souris, forme des blocs sur une grille, plusieurs vues, code en couleurs modifiable à côté de l'image.
- `regarder(camera)` : bouge la caméra tout de suite, ou lit le cadrage affiché.
- `inclinaison: false` : la caméra ne penche plus vers la souris. `camera.dy` est documenté.
- `cassure` dans un matériau : grain et profondeur de la cassure.

### Modifié

- **Le paquet s'appelle `cubolith`** (avant : `glace3d`), et les fichiers `cubolith.js`, `cubolith.min.js`, `cubolith.bundle.min.js`.
- Les treize matériaux sont redessinés, et chacun casse à sa façon : échardes, biscuit, métal arraché, neige friable…

### À savoir

- La glace et le rendu du site d'origine ne changent pas.

## [0.3.0] : matériaux et scènes

### Ajouté

- Treize matériaux en plus de la glace, par page, groupe, règle ou cube ; `h.materiau()` pour les tiens ; passage de l'un à l'autre.
- `scene(bloc, page)` : des scènes dans n'importe quel bloc, avec `montrer`, fond transparent et cadrage automatique.
- Types `surface`, `anneau`, `texte` et `libre` ; `relief` accepte un `contour` ; `lames` accepte des `valeurs`.
- Jusqu'à 600 cubes ; la réserve grandit à la demande.
- `transition` : `force`, `eviter`, chemin `'courbe'`. `h.donnees()` : durée, force et décalage du glissement.
- `h.serie()` : des valeurs qui arrivent en continu.
- `h.image()`, `h.film()`, `h.detruire()`.
- Description pour les lecteurs d'écran, mouvement réduit, pause hors de l'écran.
- Messages d'erreur avec la correction probable.
- Catalogue interactif (`catalogue/`), intégration continue (`.github/workflows/`).

### Modifié

- Le paquet s'appelle `glace3d`.
- Le moteur est découpé en modules ; `glace3d/bundle` passe de 552 à 469 Ko.
- Un réglage inconnu est signalé dans la console.

### Corrigé

- `transition.decalage: 0` faisait disparaître les cubes.

### À savoir

- Le rendu du site d'origine ne change pas : 102 images de référence et places identiques.

## [0.2.0] : association automatique et transitions

### Ajouté

- `association:'auto'` : chaque cube va vers la place la plus proche (distance totale minimale, par groupe, algorithme hongrois). Les cubes sans partenaire naissent ou disparaissent. Le mode par défaut, `'cle'`, ne change pas.
- Les groupes de `matrice` et de `tas` ont un `nom` (défaut `g0`, `g1`…).
- `transition` : `chemin` (`arc`, `spirale`, `chute`, fonction), `hauteur`, `decalage`, `ordre`, `entree`, `sortie`, et ces réglages par groupe (`groupes`).
- `h.stats().association` : le temps passé à associer, en ms. Le résultat est gardé tant que les deux pages ne bougent pas.
- `h.donnees()` range de nouveau la page et les pages « auto » qui suivent.
- Exports : `associer`, `hongrois`, `lireTransition`, et le type `ReglagesTransition`.
- Le départ d'un effet (`Depart`) reçoit en plus le retard par défaut du cube.

### À savoir

- Le rendu par défaut ne change pas : les 102 images de référence et la place de chaque cube restent identiques.
- Avec `association:'auto'`, le numéro d'un cube n'est plus sa place. Les textes de survol et les étiquettes (`r.pose`) restent dans l'ordre des places de la page.
- Refusé avec un message : `association:'auto'` sur la première page, sur `banquise` ou `sculptures`, avec l'effet `fonte` ou `regel`, et juste avant une page qui a ces effets.

## [0.1.0] : première version

### Ajouté

- `histoire()` : pages, passages d'une page à l'autre, caméras nommées, événements, infobulle de survol.
- Types de page : `matrice`, `colonnes`, `barres`, `nuee`, `tas`, `piles`, `cases`, `carte`, `lames`, `relief`, `sculptures`, `banquise`, et `h.type()` pour en ajouter.
- Matrices en texte, en tableaux ou en plan, avec trous et répétitions.
- Couleur par cube (hex, `rgb()`, hasard, dégradé, radial, valeur d'une donnée).
- Catalogue d'effets de passage et `h.effet()` pour les tiens.
- Connecteurs `Defilement`, `Pointeur` et `Horloge`.
- Événements sonores (`h.audio(true)`) : la lib ne joue aucun son.
- `h.donnees()` pour changer les données d'une page, `h.stats()`, préchargement (`precharger`).
- Types TypeScript publics (`dist/types/`).
- `qualite` (`haute`, `moyenne`, `basse`), `pixelsMax`, `resolutionPassage`.
- `infobulle: false` et `choc: false`, avec les événements `bulle` et `bulle:fin` et les méthodes `h.choc()` et `h.toucher()` : le site remplace le survol et l'onde de choc.
- Nouvelles options de `piles` (`categories`), de `carte` (`y`, `flocons`, `choc`, `leve`, `retard`) et types TypeScript de tous les types de page.
- `glace/bundle` : une version qui contient Three.js.
- `@types/three` en dépendance optionnelle (nécessaire pour les types).

### À savoir

- Licence GNU GPL v3 ou ultérieure, © Bastian NOEL.
- Une page sans `camera` prend la vue par défaut (`tour:45`, `hauteur:30`, `distance:9.2`).
- Three.js `0.139.0` et plus récent (essayé de la `0.139.0` à la `0.187.0`). Firefox 161 et Chromium essayés.
- Les types `lames`, `relief`, `sculptures` et `banquise` gardent leurs réglages d'origine ; l'intérieur du moteur est vérifié par `tsc` mais beaucoup de paramètres valent `any`.
- Environ 150 cubes par scène.
