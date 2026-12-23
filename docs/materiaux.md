# Les matériaux

|                                                                                                |                                                                                                   |                                                                                         |                                                                                            |
| :--------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------: |
|      ![glace](images/materiaux/glace.webp)<br>`glace`<br>elle fond, se fissure et rougit       |           ![verre](images/materiaux/verre.webp)<br>`verre`<br>on voit le fond à travers           | ![gelee](images/materiaux/gelee.webp)<br>`gelee`<br>translucide, avec des arêtes rondes |   ![metal](images/materiaux/metal.webp)<br>`metal`<br>brossé, il rougeoie par les arêtes   |
|                       ![or](images/materiaux/or.webp)<br>`or`<br>martelé                       |            ![cuivre](images/materiaux/cuivre.webp)<br>`cuivre`<br>avec du vert-de-gris            |      ![bois](images/materiaux/bois.webp)<br>`bois`<br>veiné, il casse en échardes       | ![pierre](images/materiaux/pierre.webp)<br>`pierre`<br>du granit, ses fissures s’éclairent |
| ![porcelaine](images/materiaux/porcelaine.webp)<br>`porcelaine`<br>blanche, avec un filet bleu | ![plastique](images/materiaux/plastique.webp)<br>`plastique`<br>lisse, pour des couleurs franches |   ![carton](images/materiaux/carton.webp)<br>`carton`<br>mat, avec la tranche ondulée   |         ![neige](images/materiaux/neige.webp)<br>`neige`<br>tassée, elle s’effrite         |
|         ![braise](images/materiaux/braise.webp)<br>`braise`<br>du charbon qui respire          |    ![neon](images/materiaux/neon.webp)<br>`neon`<br>des arêtes lumineuses, pour un fond sombre    |                                                                                         |                                                                                            |

Tous savent se casser, chauffer, givrer et fondre. D’une page à l’autre, le nouveau matériau gagne la surface par taches.

## Choisir un matériau

```js
{ type: 'colonnes', valeurs: [3, 5, 2], materiau: 'metal' } // toute la page
groupes: [{ nom: 'a', matrice: '###', materiau: 'or' }, { nom: 'b', matrice: '##', materiau: 'bois', couleur: '#a33' }] // par groupe
colorier: [{ groupe: 'a', materiau: 'verre' }, { cubes: [0, 10], materiau: 'neige' }] // par règle
materiau: (i, cube, rang, n) => (rang % 2 ? 'bois' : 'pierre') // cube par cube
```

`couleur` remplace la couleur du matériau, sans toucher à sa matière.

Le matériau agit sur les cubes, pas sur la `banquise`, le `relief`, les `lames` ni les `sculptures`.

## Le tien

Voir [ajouter un matériau](etendre.md#ajouter-un-matériau).
