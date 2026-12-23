# Étendre la lib

Une forme, un effet ou un matériau de plus tient en quelques lignes. Avec `histoire()`, ajoute-les par une commande ; avec `scene()`, donne-les dans les options : `scene(bloc, page, { types, effets, materiaux, cameras })`.

## Ajouter une forme

```js
h.type('spirale', (page, n, X) => ({
  place(i, s) {                       // où va le cube i sur cette page
    if (i >= page.n) return;          // pas de s.s : le cube n'existe pas ici
    const a = i * page.tour;
    s.p.set(Math.cos(a) * page.rayon, (i - page.n / 2) * .12, Math.sin(a) * page.rayon);
    s.s.setScalar(.45);               // taille
    s.q.setFromAxisAngle(X.UP, a);    // rotation
    s.hot = i / page.n;               // chaleur de 0 à 1 (rouge)
  }}));
h.page({nom:'Spirale', type:'spirale', n:60, tour:.5, rayon:2.2, couleurs:{…}, camera:{…}});
```

`s` a pour canaux de matière : `hot` (chaleur), `brk` (fissure), `raw` (éclat), `melt` (fonte), `pale` (givre), `tin` (+1 violet, −1 vert). `X` donne `RND` (hasards fixes par cube), `UP`, `SEA` (niveau de l'eau), `N` (nombre de cubes), `box`, `rang`, `val`, `POSES`.

## Ajouter un effet

```js
h.effet('mien', ({ force = 1 } = {}) => (cube, x) => {
  cube.hot = x.bosse * force; // chaud au milieu du passage
});
h.page({ …, effet: { type: 'mien', force: 0.5 } });
```

`x.bosse` monte de 0 à 1 puis redescend. Un effet ne doit dépendre que de `x`, jamais de l’heure : c’est ce qui lui permet de se rejouer dans les deux sens.

## Ajouter un matériau

Donne le corps d’une fonction GLSL qui rend une couleur et une opacité :

```js
h.materiau('marbre', {
  couleur: '#eeeeee',
  relief: 0.05,
  arrondi: 0.04,
  glsl: 'float v = fbm(s.p * 4.); return vec4(s.albedo * jour(s.wn) * (.7 + .4 * v), 1.);',
});
```

`s` contient `p`, `n` (point et normale dans le cube), `w`, `wn`, `wv` (point, normale, direction de l'œil dans la scène), `albedo`, `chaud`, `fonte`, `givre`, `coupe` (cassure fraîche), `graine` (hasard du cube), `arete` (distance à l'arête). Aides : `noise`, `fbm`, `jour`, `ciel`, `studio`, `fresnel`, `vernis`, `incandescence`, `givrer`. `cassure:{grain:[8,8,8], force:.13}` rend la cassure rugueuse : `grain` est la finesse sur chaque axe, `force` la profondeur ; un cube et ses éclats s'emboîtent toujours. `transparent:true` ajoute `s.T` (épaisseur) et `s.dv` (déviation du fond) et `s.wn2` (normale de la face du fond), en plus lent. Une page sans matériau garde exactement le shader d'origine.
