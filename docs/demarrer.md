# Première scène

## Installer

```sh
npm install cubolith three
```

> Le paquet n’est pas encore sur npm. En attendant, clone [le dépôt](https://github.com/Bastian-Noel/cubolith), lance `npm install` puis `npm run construire`, et prends les fichiers de `dist/`.

Three.js (0.139 ou plus récent) dessine la 3D ; il reste à part pour ne pas être chargé deux fois. En TypeScript, ajoute aussi `@types/three`.

Sans outil de compilation, copie `cubolith.min.js` à côté de ta page et déclare les deux adresses :

```html
<script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js",
      "cubolith": "./cubolith.min.js"
    }
  }
</script>
```

> Ouvre la page avec un petit serveur (`npx serve`, par exemple). Un navigateur refuse les modules quand on double-clique sur un fichier.

## Poser une scène dans un bloc

Le bloc doit avoir une hauteur, en CSS.

```html
<div id="ventes" style="height: 420px"></div>
<script type="module">
  import { scene } from 'cubolith';

  const s = scene('#ventes', {
    type: 'colonnes',
    nom: 'Ventes',
    valeurs: [3, 5, 2, 7, 4],
    materiau: 'bois',
    survol: ({ valeur }) => `${valeur} ventes`,
  });
</script>
```

![Des colonnes de cubes](images/formes/colonnes.webp)

La lib cadre tous les cubes, dessine le décor et affiche la bulle de survol. Le texte de la bulle a la classe `lab` : donne-lui ton style.

## Changer ce qui est affiché

```js
s.donnees('Ventes', { valeurs: [4, 4, 6, 2, 8] }); // mêmes cubes, nouvelles valeurs
s.montrer({ type: 'anneau', parts: [{ valeur: 60 }, { valeur: 40 }] }); // une autre page
s.detruire(); // libère la carte graphique
```

`montrer` ne peut pas remplacer une page par une `banquise`, des `cases`, des `lames`, un `relief` ou des `sculptures` : ces formes ont leur propre objet 3D, crée une nouvelle scène pour elles.

## Raconter une histoire qui défile

`histoire()` remplit la fenêtre et avance avec le défilement. Un texte par page, dans l’ordre :

```html
<canvas id="scene"></canvas>
<main>
  <section>Une semaine de ventes</section>
  <section>Et leur répartition</section>
</main>
```

```js
import { histoire } from 'cubolith';

const h = histoire({ toile: '#scene', textes: 'main > section' });
h.page({ nom: 'Ventes', type: 'colonnes', valeurs: [3, 5, 2, 7, 4] });
h.page({ nom: 'Répartition', type: 'anneau', n: 21, parts: [{ valeur: 60 }, { valeur: 40 }], association: 'auto' });

const textes = [...document.querySelectorAll('main > section')];
h.on('image', ({ pos }) => textes.forEach((t, i) => (t.style.opacity = 1 - Math.abs(pos - i) * 3)));
h.demarrer();
```

C’est ton code qui fait apparaître les textes : `pos` vaut 0 sur la première page, 1 sur la deuxième, 0,5 au milieu du passage. La démo [Le carnet de la ruche](https://bastian-noel.github.io/cubolith/demos/ruche.html) est construite ainsi, et [son code](https://github.com/Bastian-Noel/cubolith/blob/main/site/demos/ruche.js) tient en un fichier.

## Placer à la souris

L’[éditeur de vues](https://bastian-noel.github.io/cubolith/catalogue/editeur.html) évite de chercher les nombres : glisse les blocs, tourne la caméra, puis copie le code.
