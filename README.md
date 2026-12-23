<h1 align="center">
  <img src="docs/images/readme/banniere.webp" width="100%" alt="cubolith">
</h1>

<p align="center">
  <a href="https://bastian-noel.github.io/cubolith/"><img src="https://img.shields.io/badge/Voir_les_démos-1b2580?style=for-the-badge" alt="Voir les démos"></a>
  <a href="https://bastian-noel.github.io/cubolith/catalogue/editeur.html"><img src="https://img.shields.io/badge/Ouvrir_l’éditeur-ff6a3d?style=for-the-badge" alt="Ouvrir l’éditeur"></a>
  <a href="https://bastian-noel.github.io/cubolith/docs/index.html"><img src="https://img.shields.io/badge/Lire_la_documentation-4e6cf0?style=for-the-badge" alt="Lire la documentation"></a>
</p>

<p align="center">
  <a href="https://github.com/Bastian-Noel/cubolith/actions/workflows/verifier.yml"><img src="https://img.shields.io/github/actions/workflow/status/Bastian-Noel/cubolith/verifier.yml?style=flat-square&label=v%C3%A9rifications" alt="Vérifications"></a>
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Three.js-0.139_et_plus-111111?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js 0.139 et plus">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL_v3-2faa77?style=flat-square" alt="Licence GPL v3"></a>
</p>

<p align="center"><b>Des cubes en 3D pour raconter des données, dans n’importe quelle page web.</b></p>

<p align="center">
  <a href="#aperçu">Aperçu</a> · <a href="#démarrer">Démarrer</a> · <a href="#démos">Démos</a> · <a href="#comment-ça-marche">Comment ça marche</a> · <a href="#documentation">Documentation</a> · <a href="#participer">Participer</a>
</p>

<br>

<img src="docs/images/readme/lectures.webp" align="right" width="42%" alt="Les mêmes cubes deviennent des colonnes, un anneau, puis un paysage">

## Aperçu

Tu donnes des valeurs, un dessin en texte ou des places. cubolith range les cubes, puis les fait **voyager** d’une page à l’autre : ils glissent, se cassent, fondent ou changent de matière.

Un même tas peut devenir un histogramme, puis un anneau, sans jamais disparaître de l’écran.

Tes titres, tes boutons, ton défilement et ton son restent dans **ton** code. La lib s’occupe de la 3D.

<br clear="both">

<table>
  <tr>
    <td width="50%" valign="top">🧊 <b>16 formes</b><br>Matrice, colonnes, barres, anneau, surface, carte, texte, nuée, relief… et les tiennes en dix lignes.</td>
    <td width="50%" valign="top">🪵 <b>14 matériaux</b><br>Glace, verre, or, bois, porcelaine, braise… Chacun casse, chauffe, givre et fond à sa façon.</td>
  </tr>
  <tr>
    <td valign="top">🌀 <b>Des passages réglables</b><br>Trajet, effet, ordre et étalement des départs. La lib choisit au besoin quel cube va où.</td>
    <td valign="top">📈 <b>Des données vivantes</b><br>Change une valeur, les cubes suivent. Une série en direct tient en deux lignes.</td>
  </tr>
  <tr>
    <td valign="top">🖱️ <b>Tes interactions</b><br>Défilement, souris et horloge deviennent des événements. Tu décides ce qu’ils commandent.</td>
    <td valign="top">🗺️ <b>Un fond à part</b><br>Courbes de niveau, points, grille ou ton motif, utilisable même sans aucun cube.</td>
  </tr>
</table>

## Démarrer

```sh
npm install cubolith three
```

```html
<div id="ventes" style="height: 420px"></div>
<script type="module">
  import { scene } from 'cubolith';

  const s = scene('#ventes', {
    type: 'colonnes',
    valeurs: [3, 5, 2, 7, 4],
    materiau: 'bois',
    survol: ({ valeur }) => `${valeur} ventes`,
  });

  // plus tard : les cubes glissent vers leur nouvelle place
  s.donnees(0, { valeurs: [4, 4, 6, 2, 8] });
</script>
```

> [!NOTE]
> La première version n’est pas encore sur npm. En attendant, clone ce dépôt et lance `npm install`, puis `npm run construire` : les fichiers minifiés sont dans `dist/`.

> [!TIP]
> L’[éditeur de vues](https://bastian-noel.github.io/cubolith/catalogue/editeur.html) écrit ce code pour toi : glisse les blocs, tourne la caméra, copie.

<br>

<img src="docs/images/readme/matieres.webp" align="left" width="40%" alt="Un bloc de cubes passe d’un matériau à l’autre">

### Change la matière

```js
s.montrer({
  type: 'matrice',
  groupes: [{ matrice: '###/###|##./##.' }],
  materiau: 'or',
});
```

Une matrice s’écrit comme un dessin : `#` pour un cube, `.` pour un trou, `/` pour la rangée suivante, `|` pour l’étage au-dessus.

<br clear="both">

<img src="docs/images/readme/casse.webp" align="right" width="40%" alt="Un bloc éclate puis se reforme">

### Fais voler en éclats

```js
s.montrer({
  type: 'colonnes',
  valeurs: [6, 9, 5],
  effet: 'eclater',
  association: 'auto',
});
```

`eclater`, `tourbillon`, `saut`, `dissoudre`, `envol`, `fonte`… Un effet se rejoue à l’envers quand on remonte la page.

<br clear="both">

## Démos

Les lieux et les données sont inventés.

<table>
  <tr>
    <td width="33%" align="center"><a href="https://bastian-noel.github.io/cubolith/demos/ruche.html"><img src="docs/images/demos/ruche.webp" width="100%" alt=""><br><b>Le carnet de la ruche</b></a><br>Une histoire qui défile</td>
    <td width="33%" align="center"><a href="https://bastian-noel.github.io/cubolith/demos/boulangerie.html"><img src="docs/images/demos/boulangerie.webp" width="100%" alt=""><br><b>La fournée de Lison</b></a><br>Des filtres et un survol</td>
    <td width="33%" align="center"><a href="https://bastian-noel.github.io/cubolith/demos/volcan.html"><img src="docs/images/demos/volcan.webp" width="100%" alt=""><br><b>Le Morbas en direct</b></a><br>Des mesures qui arrivent</td>
  </tr>
  <tr>
    <td align="center"><a href="https://bastian-noel.github.io/cubolith/demos/kintsugi.html"><img src="docs/images/demos/kintsugi.webp" width="100%" alt=""><br><b>L’atelier kintsugi</b></a><br>Tourner, casser, réparer</td>
    <td align="center"><a href="https://bastian-noel.github.io/cubolith/demos/phare.html"><img src="docs/images/demos/phare.webp" width="100%" alt=""><br><b>Construire un phare</b></a><br>Un montage pas à pas</td>
    <td align="center"><a href="https://bastian-noel.github.io/cubolith/demos/crete.html"><img src="docs/images/demos/crete.webp" width="100%" alt=""><br><b>Les Crêtes sonores</b></a><br>Le fond seul, en affiche</td>
  </tr>
</table>

<details>
<summary><b>Voir toutes les formes</b></summary>
<br>

|                                                   |                                                         |                                                     |
| :-----------------------------------------------: | :-----------------------------------------------------: | :-------------------------------------------------: |
| ![](docs/images/formes/matrice.webp)<br>`matrice` |   ![](docs/images/formes/colonnes.webp)<br>`colonnes`   |   ![](docs/images/formes/barres.webp)<br>`barres`   |
|  ![](docs/images/formes/anneau.webp)<br>`anneau`  |    ![](docs/images/formes/surface.webp)<br>`surface`    |    ![](docs/images/formes/piles.webp)<br>`piles`    |
|   ![](docs/images/formes/cases.webp)<br>`cases`   |      ![](docs/images/formes/carte.webp)<br>`carte`      |    ![](docs/images/formes/texte.webp)<br>`texte`    |
|    ![](docs/images/formes/nuee.webp)<br>`nuee`    |      ![](docs/images/formes/libre.webp)<br>`libre`      |    ![](docs/images/formes/lames.webp)<br>`lames`    |
|  ![](docs/images/formes/relief.webp)<br>`relief`  | ![](docs/images/formes/sculptures.webp)<br>`sculptures` | ![](docs/images/formes/banquise.webp)<br>`banquise` |

La seizième, `tas`, est une autre écriture de `matrice`.

</details>

<details>
<summary><b>Voir tous les matériaux</b></summary>
<br>

|                                                            |                                                          |                                                    |                                                    |
| :--------------------------------------------------------: | :------------------------------------------------------: | :------------------------------------------------: | :------------------------------------------------: |
|      ![](docs/images/materiaux/glace.webp)<br>`glace`      |     ![](docs/images/materiaux/verre.webp)<br>`verre`     |  ![](docs/images/materiaux/gelee.webp)<br>`gelee`  |  ![](docs/images/materiaux/metal.webp)<br>`metal`  |
|         ![](docs/images/materiaux/or.webp)<br>`or`         |    ![](docs/images/materiaux/cuivre.webp)<br>`cuivre`    |   ![](docs/images/materiaux/bois.webp)<br>`bois`   | ![](docs/images/materiaux/pierre.webp)<br>`pierre` |
| ![](docs/images/materiaux/porcelaine.webp)<br>`porcelaine` | ![](docs/images/materiaux/plastique.webp)<br>`plastique` | ![](docs/images/materiaux/carton.webp)<br>`carton` |  ![](docs/images/materiaux/neige.webp)<br>`neige`  |
|     ![](docs/images/materiaux/braise.webp)<br>`braise`     |      ![](docs/images/materiaux/neon.webp)<br>`neon`      |                                                    |                                                    |

</details>

## Comment ça marche

<p align="center">
  <img src="docs/schemas/voyage.svg" width="90%" alt="Une page, un passage, une autre page : les mêmes cubes changent de place">
</p>

Une **page** dit où sont les cubes et de quoi ils sont faits. Un **passage** les emmène à la page suivante. Tout le reste est à toi :

<p align="center">
  <img src="docs/schemas/evenements.svg" width="90%" alt="Les connecteurs changent un geste en nombres ; ton code choisit ce qu’ils commandent">
</p>

## Documentation

| Pour…                               | Lis                                                                                                |
| ----------------------------------- | -------------------------------------------------------------------------------------------------- |
| poser ta première scène             | [Première scène](docs/demarrer.md)                                                                 |
| choisir une forme, une matière      | [Les formes](docs/formes.md), [les matériaux](docs/materiaux.md), [les couleurs](docs/couleurs.md) |
| régler le mouvement                 | [Les passages](docs/passages.md), [la caméra](docs/camera.md)                                      |
| brancher tes données et tes boutons | [Les données](docs/donnees.md), [les événements](docs/evenements.md)                               |
| utiliser le fond seul               | [Le fond](docs/fond.md)                                                                            |
| ajouter ta forme ou ton matériau    | [Étendre la lib](docs/etendre.md)                                                                  |
| tout retrouver                      | [La référence](docs/reference.md)                                                                  |

### Fichiers

| Import            | Contenu                      | Minifié |
| ----------------- | ---------------------------- | ------- |
| `cubolith`        | la lib, Three.js à part      | 134 Ko  |
| `cubolith/fond`   | le fond seul                 | 19 Ko   |
| `cubolith/bundle` | la lib avec Three.js compris | 479 Ko  |

> [!IMPORTANT]
> Essayé sur Chromium et Firefox, sous Windows. Safari et les vrais téléphones n’ont pas encore été essayés : un retour est le bienvenu.

## Participer

Une idée, un défaut ? Ouvre [un ticket](https://github.com/Bastian-Noel/cubolith/issues). Pour modifier le code, commence par [CONTRIBUTING.md](CONTRIBUTING.md). Les changements de chaque version sont dans [le journal](CHANGELOG.md).

## Licence

[GNU GPL v3 ou ultérieure](LICENSE). Un projet diffusé avec cubolith doit l’être sous une licence compatible.

© 2026 Bastian NOEL
