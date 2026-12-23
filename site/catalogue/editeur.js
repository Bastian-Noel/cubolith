/** L'éditeur de vues : placer la caméra et les éléments à la souris, puis copier le code. Il n'utilise que l'API publique de la lib. */
import { scene } from 'cubolith';
import { FORMES, MATIERES } from './exemples.js';
import { ecrire, lire } from './ecriture.js';
import { champDeCode } from './couleurs.js';

const $ = id => document.getElementById(id);
const CLE = 'cubolith-editeur';
/** Ces types ont leur propre objet 3D : il leur faut une scène neuve. */
const A_PART = new Set(['cases', 'sculptures', 'banquise', 'lames', 'relief']);
/** Ce qui ne concerne que le passage d'une vue à l'autre : ignoré pendant l'édition, joué par « Lire ». */
const PASSAGE = ['transition', 'association', 'effet', 'duree'];
const FOND = ['#e9f3f8', '#c3dcea'];
const AXES = [
  ['x', '#c8401a'],
  ['y', '#1f7a3d'],
  ['z', '#1d5fbf'],
];
const arrondi = (v, pas = 0.01) => Number((Math.round(v / pas) * pas).toFixed(3));
const borner = (v, a, b) => Math.min(b, Math.max(a, v));

// ── le document : une liste de vues, chacune est exactement une page de la lib ──
let vues = [],
  iv = 0,
  ig = 0,
  couche = 0;
let s = null,
  affichee = null,
  lecture = 0;
const passe = [],
  futur = [];
let instantane = '';
const vue = () => vues[iv];
const groupes = () => (vue().type === 'matrice' ? vue().groupes : null);
/** L'élément choisi : un bloc, ou la forme entière quand la vue n'en a qu'une. */
const bloc = () => groupes()?.[ig] ?? null;
/** Les types à objet 3D propre se placent seuls : `position` et `echelle` n'y agissent pas. */
const placable = () => !A_PART.has(vue().type);

function nommer(L) {
  L.forEach((p, i) => {
    p.nom ??= `Vue ${i + 1}`;
    p.camera = typeof p.camera === 'object' && p.camera ? p.camera : { tour: 28, hauteur: 24 };
    if (p.type === 'matrice') p.groupes.forEach((g, k) => (g.nom ??= `bloc ${k + 1}`));
  });
  return L;
}

/** Un changement est terminé : on le garde pour « Annuler » et pour la prochaine visite. */
function valider() {
  const t = JSON.stringify(vues);
  if (t === instantane) return;
  passe.push(instantane);
  if (passe.length > 200) passe.shift();
  futur.length = 0;
  instantane = t;
  garder();
  panneau();
}
function garder() {
  try {
    localStorage.setItem(CLE, instantane);
  } catch {
    /* stockage refusé : l'éditeur marche sans */
  }
}
function revenir(de, vers) {
  if (!de.length) return;
  vers.push(instantane);
  instantane = de.pop();
  vues = JSON.parse(instantane);
  iv = Math.min(iv, vues.length - 1);
  garder();
  tout();
}

// ── la scène ──
function essayer(f) {
  try {
    f();
    $('erreur').textContent = '';
    return true;
  } catch (e) {
    $('erreur').textContent = e.message;
    return false;
  }
}
function pageEditee(p) {
  const q = structuredClone(p);
  for (const c of PASSAGE) delete q[c];
  q.survol = ({ groupe }) => groupe ?? 'forme';
  return q;
}
function ouvrir(pages, options) {
  s?.detruire();
  s = null;
  s = scene('#scene', pages, { infobulle: false, choc: false, inclinaison: false, ...options });
  s.on('image', dessinerPoignees);
  s.on('etape', () => {
    if (!lecture) valeurs();
  }); // la nouvelle vue est affichée : son cadrage peut être lu
  window.editeur = s;
}
/** Montre la vue en cours telle qu'elle est écrite. */
function rendre() {
  if (lecture) return;
  essayer(() => {
    const p = pageEditee(vue()),
      avant = affichee;
    if (s && avant?.vue === vue() && avant.page.type === p.type) {
      const disparus = Object.fromEntries(
        Object.keys(avant.page)
          .filter(c => !(c in p))
          .map(c => [c, undefined]),
      );
      s.donnees(s.page, { ...disparus, ...p }, { duree: 0.001, force: 0, decalage: 0 });
      viserCamera();
    } else if (s && avant && !A_PART.has(p.type) && !A_PART.has(avant.page.type)) s.montrer(p);
    else ouvrir(p, { mouvement: 'reduit' });
    affichee = { vue: vue(), page: p };
  });
}
function viserCamera() {
  const { tour = 45, hauteur = 30, distance = 'auto', decalage = 0, dy = 0 } = vue().camera;
  s.regarder({ tour, hauteur, distance, decalage, dy });
}
function camera(c) {
  Object.assign(vue().camera, c);
  essayer(viserCamera);
  valeurs();
}
/** Un cadrage automatique devient des nombres, sans que l'image bouge. */
function figerCadrage() {
  if (typeof vue().camera.distance === 'number') return;
  const { distance, decalage, dy } = s.regarder();
  Object.assign(vue().camera, { distance: arrondi(distance), decalage: arrondi(decalage, 0.001), dy: arrondi(dy, 0.001) });
}
/** `c` : la caméra au début du geste ; partir d'elle évite de cumuler les arrondis. */
function tourner(dx, dy, c = vue().camera) {
  let tour = (c.tour ?? 45) - dx * 0.4;
  tour = ((((tour + 180) % 360) + 360) % 360) - 180;
  camera({ tour: arrondi(tour, 0.1), hauteur: arrondi(borner((c.hauteur ?? 30) + dy * 0.3, -20, 89), 0.1) });
}
function zoomer(k) {
  figerCadrage();
  camera({ distance: arrondi(borner(vue().camera.distance * k, 1.5, 60)) });
}
function decaler(dx, dy, c = vue().camera) {
  const { w, h } = s.ecran;
  camera({ decalage: arrondi((c.decalage ?? 0) + dx / w, 0.001), dy: arrondi((c.dy ?? 0) + dy / h, 0.001) });
}

// ── placer un élément ──
/** Place de l'élément choisi, dans la scène. */
function centre() {
  const p = vue(),
    o = p.position ?? [0, 0, 0],
    e = p.echelle ?? 1,
    g = bloc();
  return g ? [(g.x ?? 0) * e + o[0], (g.y ?? 0) * e + o[1], (g.z ?? 0) * e + o[2]] : [...o];
}
const place = () => {
  const g = bloc();
  return g ? [g.x ?? 0, g.y ?? 0, g.z ?? 0] : [...(vue().position ?? [0, 0, 0])];
};
function placer(P) {
  figerCadrage(); // sinon la caméra se recadrerait à chaque pas du geste
  const g = bloc();
  if (g) [g.x, g.y, g.z] = P;
  else vue().position = P;
  rendre();
  valeurs();
}
/** Combien de pixels parcourt une unité de chaque axe, autour de l'élément. */
function echelles() {
  const c = centre(),
    a = s.projeter(...c),
    e = bloc() ? (vue().echelle ?? 1) : 1;
  return [0, 1, 2].map(i => {
    const d = [...c];
    d[i] += e;
    const b = s.projeter(...d);
    return [b.x - a.x, b.y - a.y];
  });
}
/** Le geste (dx, dy) en pixels, en unités de scène. `axe` : un seul axe ; sinon, les deux axes qui suivent le mieux l'écran. */
function deplacement(dx, dy, V, axe) {
  const d = [0, 0, 0];
  if (axe != null) {
    const [x, y] = V[axe],
      n = x * x + y * y;
    if (n > 25) d[axe] = (dx * x + dy * y) / n; // axe vu de bout : le geste n'aurait pas de sens
    return d;
  }
  const i = Math.abs(V[0][0]) >= Math.abs(V[2][0]) ? 0 : 2,
    j = Math.abs(vue().camera.hauteur ?? 30) < 50 ? 1 : 2 - i,
    [a, b] = V[i],
    [c, e] = V[j],
    det = a * e - b * c;
  if (Math.abs(det) < 1) return d;
  d[i] = (dx * e - dy * c) / det;
  d[j] = (a * dy - b * dx) / det;
  return d;
}

function dessinerPoignees() {
  const svg = $('poignees');
  if (lecture || !s || !affichee || !placable()) {
    svg.replaceChildren();
    return;
  }
  if (!svg.childElementCount)
    svg.innerHTML = AXES.map(
      ([n, c], i) =>
        `<g data-axe="${i}" stroke="${c}"><line class="prise"/><line/><circle r="6" fill="${c}"/><text text-anchor="middle">${n}</text></g>`,
    ).join('');
  const a = s.projeter(...centre());
  echelles().forEach(([x, y], i) => {
    const g = svg.children[i],
      n = Math.hypot(x, y),
      L = 74 / (n || 1),
      bx = a.x + x * L,
      by = a.y + y * L;
    g.style.display = n < 5 ? 'none' : '';
    for (const l of g.querySelectorAll('line'))
      for (const [k, v] of [
        ['x1', a.x],
        ['y1', a.y],
        ['x2', bx],
        ['y2', by],
      ])
        l.setAttribute(k, v);
    g.children[2].setAttribute('cx', bx);
    g.children[2].setAttribute('cy', by);
    g.children[3].setAttribute('x', a.x + x * L * 1.24);
    g.children[3].setAttribute('y', a.y + y * L * 1.24 + 5);
  });
}

// ── les gestes ──
const doigts = new Map();
let geste = null;
function sous(e) {
  const r = $('scene').getBoundingClientRect();
  return s.toucher(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
}
function saisir(e, axe) {
  if (lecture) return arreter();
  doigts.set(e.pointerId, [e.clientX, e.clientY]);
  $('scene').setPointerCapture(e.pointerId);
  $('scene').focus({ preventScroll: true });
  if (doigts.size === 2) {
    geste = { sorte: 'pince', ecart: ecartDoigts() };
    return;
  }
  let sorte = e.button === 2 || e.button === 1 || e.shiftKey ? 'decaler' : 'tourner';
  if (axe != null) sorte = 'placer';
  else if (sorte === 'tourner' && placable()) {
    const { i, info } = sous(e);
    if (i >= 0) {
      sorte = 'placer';
      const k = groupes()?.findIndex(g => g.nom === info) ?? -1;
      if (k >= 0 && k !== ig) {
        ig = k;
        couche = 0;
        panneau();
      }
    }
  }
  if (sorte === 'decaler') figerCadrage();
  geste = { sorte, x: e.clientX, y: e.clientY, axe, camera: { ...vue().camera }, P: place(), V: echelles() };
  $('scene').classList.add('tire');
  e.preventDefault();
}
const ecartDoigts = () => {
  const [a, b] = [...doigts.values()];
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
};
$('scene').addEventListener('pointerdown', e => saisir(e));
$('poignees').addEventListener('pointerdown', e => {
  const g = e.target.closest('g');
  if (g) saisir(e, +g.dataset.axe);
});
$('scene').addEventListener('pointermove', e => {
  if (!geste) {
    if (s && !lecture) $('scene').classList.toggle('sur', placable() && sous(e).i >= 0);
    return;
  }
  if (!doigts.has(e.pointerId)) return;
  doigts.set(e.pointerId, [e.clientX, e.clientY]);
  if (geste.sorte === 'pince') {
    if (doigts.size < 2) return;
    const n = ecartDoigts();
    zoomer(geste.ecart / n);
    geste.ecart = n;
    return;
  }
  const dx = e.clientX - geste.x,
    dy = e.clientY - geste.y;
  if (geste.sorte === 'placer') {
    const d = deplacement(dx, dy, geste.V, geste.axe),
      pas = e.altKey ? 0.01 : 0.05;
    return placer(geste.P.map((v, i) => (d[i] ? arrondi(v + d[i], pas) : v)));
  }
  (geste.sorte === 'decaler' ? decaler : tourner)(dx, dy, geste.camera);
});
for (const n of ['pointerup', 'pointercancel'])
  $('scene').addEventListener(n, e => {
    doigts.delete(e.pointerId);
    if (!geste || doigts.size) return;
    geste = null;
    $('scene').classList.remove('tire');
    valider();
  });
$('scene').addEventListener('contextmenu', e => e.preventDefault());
let finMolette;
$('scene').addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    if (lecture) return;
    zoomer(Math.exp(borner(e.deltaY, -120, 120) * 0.0012));
    clearTimeout(finMolette);
    finMolette = setTimeout(valider, 300);
  },
  { passive: false },
);
$('scene').addEventListener('keydown', e => {
  const f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!f || lecture) return;
  e.preventDefault();
  if (e.shiftKey || !placable()) tourner(f[0] * 12, f[1] * 12);
  else {
    // une flèche avance de 0,1 dans la direction de l'écran la plus proche
    const V = echelles(),
      d = deplacement(f[0] * 40, f[1] * 40, V),
      i = d.reduce((m, v, k) => (Math.abs(v) > Math.abs(d[m]) ? k : m), 0);
    placer(place().map((v, k) => (k === i ? arrondi(v + Math.sign(d[i]) * 0.1, 0.01) : v)));
  }
  valider();
});
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) {
    e.preventDefault();
    revenir(passe, futur);
  }
  if (k === 'y' || (k === 'z' && e.shiftKey)) {
    e.preventDefault();
    revenir(futur, passe);
  }
});

// ── les réglages : chaque champ sait lire et écrire sa valeur ──
const champs = [];
function champ(ou, nom, { type = 'range', min, max, pas, si = () => true, lis, ecris }) {
  const d = document.createElement('label');
  d.className = 'champ' + (type === 'range' ? '' : ' large');
  d.append(Object.assign(document.createElement('span'), { textContent: nom }));
  const entrees = (type === 'range' ? ['range', 'number'] : [type]).map(t => {
    const e = document.createElement('input');
    e.type = t;
    if (t === 'range') Object.assign(e, { min, max, step: pas });
    if (t === 'number') {
      e.step = pas;
      e.setAttribute('aria-label', nom);
    }
    e.addEventListener('input', () => {
      const v = type === 'range' ? parseFloat(e.value) : e.value;
      if (type === 'range' && !Number.isFinite(v)) return;
      ecris(v);
      valeurs();
    });
    e.addEventListener('change', valider);
    d.append(e);
    return e;
  });
  $(ou).append(d);
  champs.push({ d, entrees, lis, si });
}
const change = f => v => {
  f(v);
  rendre();
};
const cadrage = c => v => {
  figerCadrage();
  camera({ [c]: v });
};

const listeSimple = () => Array.isArray(vue().valeurs) && vue().valeurs.every(Number.isFinite);
champ('c-donnees', 'Valeurs', {
  type: 'text',
  si: listeSimple,
  lis: () => vue().valeurs.join(', '),
  ecris: v => {
    const L = v
      .split(/[;,\s]+/)
      .filter(Boolean)
      .map(Number);
    if (L.length && L.every(Number.isFinite)) {
      vue().valeurs = L;
      rendre();
    }
  },
});
champ('c-donnees', 'Mot', {
  type: 'text',
  si: () => vue().type === 'texte',
  lis: () => vue().mot ?? '',
  ecris: v => {
    if (v.trim()) {
      vue().mot = v;
      rendre();
    }
  },
});

champ('c-element', 'Taille', {
  min: 0.1,
  max: 3,
  pas: 0.05,
  lis: () => (bloc() ? (bloc().taille ?? 1) : (vue().echelle ?? 1)),
  ecris: change(v => {
    if (v > 0) bloc() ? (bloc().taille = v) : (vue().echelle = v);
  }),
});
champ('c-element', 'Couleur', {
  type: 'color',
  si: () => !!bloc(),
  lis: () => (/^#[\da-f]{6}$/i.test(bloc().couleur) ? bloc().couleur : MATIERES[materiau()][1]),
  ecris: change(v => (bloc().couleur = v)),
});
AXES.forEach(([n], i) =>
  champ('c-place', ['Côté (x)', 'Haut (y)', 'Avant (z)'][i], {
    min: -8,
    max: 8,
    pas: 0.05,
    lis: () => place()[i],
    ecris: v => {
      const P = place();
      P[i] = v;
      placer(P);
    },
  }),
);
champ('c-place', 'Écart', {
  min: 0.1,
  max: 3,
  pas: 0.01,
  si: () => !!bloc(),
  lis: () => arrondi(bloc().pas ?? (bloc().taille ?? 1) * 1.07),
  ecris: change(v => (bloc().pas = v)),
});
champ('c-place', 'Nom', {
  type: 'text',
  si: () => !!bloc(),
  lis: () => bloc().nom,
  ecris: v => {
    if (v && !groupes().some(g => g !== bloc() && g.nom === v)) {
      bloc().nom = v;
      rendre();
    }
  },
});

champ('c-camera', 'Tour', { min: -180, max: 180, pas: 1, lis: () => vue().camera.tour ?? 45, ecris: v => camera({ tour: v }) });
champ('c-camera', 'Plongée', { min: -20, max: 89, pas: 1, lis: () => vue().camera.hauteur ?? 30, ecris: v => camera({ hauteur: v }) });
champ('c-camera', 'Distance', {
  min: 1.5,
  max: 30,
  pas: 0.1,
  lis: () => arrondi(s?.regarder().distance ?? 9, 0.01),
  ecris: cadrage('distance'),
});
champ('c-camera', 'Décalage', {
  min: -0.5,
  max: 0.5,
  pas: 0.01,
  lis: () => arrondi(vue().camera.decalage ?? 0, 0.001),
  ecris: cadrage('decalage'),
});
champ('c-camera', 'Montée', { min: -0.5, max: 0.5, pas: 0.01, lis: () => arrondi(vue().camera.dy ?? 0, 0.001), ecris: cadrage('dy') });

champ('c-vue', 'Nom', {
  type: 'text',
  lis: () => vue().nom,
  ecris: v => {
    vue().nom = v || `Vue ${iv + 1}`;
    listeVues();
  },
});
[
  ['Fond, haut', 0],
  ['Fond, bas', 1],
].forEach(([n, i]) =>
  champ('c-vue', n, {
    type: 'color',
    lis: () => (vue().couleurs?.fond ?? FOND)[i],
    ecris: change(v => {
      const f = [...(vue().couleurs?.fond ?? FOND)];
      f[i] = v;
      vue().couleurs = { ...vue().couleurs, fond: f };
    }),
  }),
);

/** Remet les champs et le code d'accord avec la vue, sauf le champ qu'on est en train de remplir. */
function valeurs() {
  for (const { d, entrees, lis, si } of champs) {
    d.hidden = !si();
    if (d.hidden) continue;
    const v = lis();
    for (const e of entrees) if (e !== document.activeElement || e.type === 'range') e.value = v;
  }
  for (const b of $('materiaux').children) b.setAttribute('aria-pressed', b.dataset.m === materiau());
  $('nom-materiau').textContent = MATIERES[materiau()][0].toLowerCase();
  montrerCode();
}

// ── le matériau : une pastille par matière, pour le bloc choisi ou pour toute la forme ──
/** Ces vues n'ont pas de cubes à habiller. */
const SANS_CUBES = new Set(['sculptures', 'banquise', 'lames', 'relief']);
/** Le matériau de l'élément choisi ; un réglage écrit à la main (une fonction, une règle) compte comme de la glace. */
function materiau() {
  const m = bloc()?.materiau ?? vue().materiau;
  return MATIERES[m] ? m : 'glace';
}
for (const [m, [nom, teinte]] of Object.entries(MATIERES)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.m = m;
  b.title = nom;
  b.setAttribute('aria-label', nom);
  b.style.setProperty('--teinte', teinte);
  b.onpointerenter = () => ($('nom-materiau').textContent = nom.toLowerCase());
  b.onpointerleave = () => ($('nom-materiau').textContent = MATIERES[materiau()][0].toLowerCase());
  b.onclick = () => {
    const cible = bloc() ?? vue();
    delete cible.couleur; // la couleur choisie pour l'ancienne matière cacherait la nouvelle
    if (m === 'glace' && (cible === vue() || !vue().materiau)) delete cible.materiau;
    else cible.materiau = m;
    rendre();
    valider();
  };
  $('materiaux').append(b);
}

// ── le code : toujours celui de l'image, et l'image suit ce qu'on y tape ──
const champCode = champDeCode($('code'), $('couleurs'));
let complet = false,
  blocMontre = '',
  ecrit = '';
const codeComplet = () => {
  // la distance est toujours dite : histoire() ne cadre pas seule comme scene()
  const pages = vues.map(p => ({ ...p, camera: { distance: 'auto', ...p.camera } }));
  return `import { scene } from 'cubolith';\n\nconst s = scene('#bloc', ${ecrire(pages)});\n\n// passer à une autre vue :\n// s.aller('${vues.at(-1).nom.replace(/'/g, "\\'")}');\n`;
};
/** Les lignes de chaque bloc dans le code de la vue : [début, fin]. */
function lignesDesBlocs() {
  const texte = ecrire(vue());
  let i = texte.indexOf('groupes: [');
  return (groupes() ?? []).map(g => {
    const t = ecrire(g, '    '),
      d = texte.indexOf(t, i);
    i = d + t.length;
    const debut = texte.slice(0, d).split('\n').length - 1;
    return [debut, debut + t.split('\n').length - 1];
  });
}
function montrerCode() {
  const enSaisie = $('code') === document.activeElement && !complet;
  if (!enSaisie) {
    ecrit = complet ? codeComplet() : ecrire(vue());
    if ($('code').value !== ecrit) $('code').value = ecrit;
  }
  const L = complet || $('code').value !== ecrire(vue()) ? null : lignesDesBlocs()[ig];
  champCode.peindre({ choisies: L });
  const cle = L && `${iv}/${ig}`;
  if (L && cle !== blocMontre && !enSaisie) champCode.montrer(L);
  blocMontre = cle;
}
function choisirCode(tout) {
  complet = tout;
  $('une').setAttribute('aria-pressed', !tout);
  $('toutes').setAttribute('aria-pressed', tout);
  $('code').readOnly = tout;
  $('note-code').textContent = tout ? 'Toutes les vues, prêtes à coller dans ta page.' : 'Modifie le code : l’image suit.';
  montrerCode();
}
$('une').onclick = () => choisirCode(false);
$('toutes').onclick = () => choisirCode(true);
$('voir-code').onclick = () => {
  const cache = document.body.classList.toggle('sans-code');
  $('voir-code').setAttribute('aria-pressed', !cache);
};
/** Le curseur entre dans les lignes d'un bloc : ce bloc est choisi. */
$('code').addEventListener('click', () => {
  if (complet || lecture || $('code').value !== ecrire(vue())) return;
  const n = $('code').value.slice(0, $('code').selectionStart).split('\n').length - 1,
    k = lignesDesBlocs().findIndex(([a, b]) => n >= a && n <= b);
  if (k >= 0 && k !== ig) {
    ig = k;
    couche = 0;
    panneau();
  }
});
let attente;
$('code').addEventListener('input', () => {
  champCode.peindre();
  clearTimeout(attente);
  attente = setTimeout(appliquerCode, 400);
});
$('code').addEventListener('blur', () => {
  if (!$('erreur').textContent) montrerCode();
});
function appliquerCode() {
  const avant = instantane;
  const lu = essayer(() => {
    const v = lire($('code').value);
    if (Array.isArray(v) ? !v.length : !v?.type) throw new Error('Il faut une vue { type: … } ou une liste de vues.');
    if (Array.isArray(v)) {
      vues = nommer(v);
      iv = 0;
    } else vues[iv] = nommer([v])[0];
    rendre();
    const erreur = $('erreur').textContent;
    if (erreur) {
      vues = JSON.parse(avant);
      iv = Math.min(iv, vues.length - 1);
      throw new Error(erreur);
    }
    valider();
  });
  if (lu) return;
  const n = /^Ligne (\d+)/.exec($('erreur').textContent)?.[1];
  if (n) champCode.peindre({ erreur: n - 1 });
}

// ── dessiner la forme d'un bloc, étage par étage ──
/** La matrice d'un bloc en étages de rangées de 0 et 1, ou null si on ne sait pas la redessiner. */
function couches(g) {
  const m = g.matrice;
  if (typeof m === 'string') {
    const L = m.split('|').map(c => c.split('/').map(r => [...r].map(x => (x === '#' ? 1 : 0)))),
      w = Math.max(...L.flat().map(r => r.length)),
      d = Math.max(...L.map(c => c.length));
    return L.map(c => Array.from({ length: d }, (_, z) => Array.from({ length: w }, (_, x) => c[z]?.[x] ?? 0)));
  }
  if (!m?.plan) return null;
  const [w, d] = m.plan,
    n = m.remplir ?? (m.couches ?? 1) * w * d;
  return Array.from({ length: Math.ceil(n / (w * d)) }, (_, y) =>
    Array.from({ length: d }, (_, z) => Array.from({ length: w }, (_, x) => (y * w * d + z * w + x < n ? 1 : 0))),
  );
}
function redessiner(L) {
  if (!L.flat(2).some(Boolean)) {
    dessin();
    $('erreur').textContent = 'Un bloc doit garder au moins un cube.';
    return;
  }
  const g = bloc();
  g.matrice = L.map(c => c.map(r => r.map(x => (x ? '#' : '.')).join('')).join('/')).join('|');
  delete g.cubes; // le nombre de cubes a changé : la lib numérote de nouveau
  delete g.nombre;
  rendre();
  valider();
}
/** Le trait en cours sur la grille : on appuie, on passe sur les cases, on relâche. */
let trait = null;
function peindreCase(b) {
  const [z, x] = b.dataset.c.split(',');
  trait.L[couche][z][x] = trait.plein;
  b.setAttribute('aria-pressed', !!trait.plein);
}
$('grille').addEventListener('pointerdown', e => {
  const b = e.target.closest('button');
  if (!b || e.button) return;
  b.releasePointerCapture?.(e.pointerId);
  trait = { L: couches(bloc()), plein: b.getAttribute('aria-pressed') === 'true' ? 0 : 1 };
  peindreCase(b);
});
$('grille').addEventListener('pointerover', e => {
  if (trait && e.target.dataset.c) peindreCase(e.target);
});
addEventListener('pointerup', () => {
  if (trait) {
    const { L } = trait;
    trait = null;
    redessiner(L);
  }
});
addEventListener('pointercancel', () => {
  if (trait) {
    trait = null;
    dessin();
  }
});
$('grille').addEventListener('click', e => {
  if (e.detail || !e.target.dataset.c) return; // au clavier seulement : la souris est déjà passée par le trait
  trait = { L: couches(bloc()), plein: e.target.getAttribute('aria-pressed') === 'true' ? 0 : 1 };
  peindreCase(e.target);
  const { L } = trait;
  trait = null;
  redessiner(L);
});
function puce(texte, choisie, f) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texte;
  b.setAttribute('aria-pressed', choisie);
  b.onclick = f;
  return b;
}
function dessin() {
  const L = bloc() && couches(bloc());
  $('dessin').hidden = !L;
  if (!L) return;
  couche = Math.min(couche, L.length - 1);
  $('etages').parentElement.hidden = L.length === 1;
  $('etages').replaceChildren(
    ...L.map((_, y) =>
      puce(y + 1, y === couche, () => {
        couche = y;
        dessin();
      }),
    ),
  );
  const w = L[0][0].length,
    actif = [...$('grille').children].indexOf(document.activeElement);
  $('grille').style.gridTemplateColumns = `repeat(${w}, minmax(0, 30px))`;
  $('grille').replaceChildren(
    ...L[couche].flatMap((r, z) =>
      r.map((x, k) => {
        const b = puce('', !!x, null);
        b.dataset.c = `${z},${k}`;
        b.setAttribute('aria-label', `rangée ${z + 1}, colonne ${k + 1}`);
        return b;
      }),
    ),
  );
  $('grille').children[actif]?.focus();
  for (const [t, n] of [
    ['w-1', w],
    ['d-1', L[0].length],
    ['h-1', L.length],
  ])
    document.querySelector(`[data-t="${t}"]`).disabled = n === 1;
}
for (const b of document.querySelectorAll('[data-t]'))
  b.onclick = () => {
    const L = couches(bloc()),
      sens = b.dataset.t[0],
      plus = b.dataset.t.slice(1) === '1';
    if (sens === 'h') {
      if (plus) couche = L.push(L.at(-1).map(r => [...r])) - 1;
      else L.pop();
    } else
      for (const c of L) {
        if (sens === 'd') {
          if (plus) c.push(c[0].map(() => 1));
          else c.pop();
        } else
          for (const r of c) {
            if (plus) r.push(1);
            else r.pop();
          }
      }
    redessiner(L);
  };

// ── listes et boutons ──
function listeVues() {
  $('vues').replaceChildren(
    ...vues.map((p, i) => {
      const li = document.createElement('li'),
        b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.nom;
      if (i === iv) b.setAttribute('aria-current', 'true');
      b.onclick = () => choisir(i);
      li.append(b);
      return li;
    }),
  );
}
function panneau() {
  listeVues();
  const G = groupes();
  ig = G ? Math.min(ig, G.length - 1) : 0;
  $('s-element').hidden = !placable();
  $('s-materiau').hidden = SANS_CUBES.has(vue().type);
  $('s-element').querySelector('h2').textContent = G ? 'Bloc' : 'Forme';
  $('blocs').hidden = $('retirer').hidden = !G;
  if (G)
    $('blocs').replaceChildren(
      ...G.map((g, i) =>
        puce(g.nom, i === ig, () => {
          ig = i;
          couche = 0;
          panneau();
        }),
      ),
      Object.assign(puce('+', false, ajouterBloc), { id: 'ajouter', title: 'Ajouter un bloc', ariaLabel: 'Ajouter un bloc' }),
    );
  $('retirer').disabled = G?.length === 1;
  $('monter').disabled = iv === 0;
  $('descendre').disabled = iv === vues.length - 1;
  $('supprimer').disabled = vues.length === 1;
  $('annuler').disabled = !passe.length;
  $('retablir').disabled = !futur.length;
  valeurs();
  dessin();
}
function tout() {
  arreter();
  rendre();
  panneau();
}
function choisir(i) {
  iv = i;
  ig = couche = 0;
  tout();
  $('vues').children[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

for (const [nom, tour, hauteur] of [
  ['Face', 0, 0],
  ['Trois quarts', 35, 24],
  ['Côté', 90, 0],
  ['Dessus', 0, 89],
]) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = nom;
  b.onclick = () => {
    camera({ tour, hauteur });
    recadrer();
  };
  $('angles').append(b);
}
/** Un angle choisi remontre toujours toute la scène. */
function recadrer() {
  for (const c of ['distance', 'decalage', 'dy']) delete vue().camera[c];
  rendre();
  valider();
}
function ajouterBloc() {
  const G = groupes(),
    g = bloc();
  let k = G.length + 1;
  while (G.some(x => x.nom === `bloc ${k}`)) k++;
  G.push({ nom: `bloc ${k}`, matrice: '##/##', taille: g.taille ?? 1, x: arrondi((g.x ?? 0) + 3), y: g.y ?? 0, z: g.z ?? 0 });
  ig = G.length - 1;
  couche = 0;
  rendre();
  valider();
}
$('retirer').onclick = () => {
  groupes().splice(ig, 1);
  ig = 0;
  rendre();
  valider();
};
for (const nom of Object.keys(FORMES)) $('forme').append(new Option(nom, nom));
$('forme').onchange = e => {
  const nom = e.target.value;
  if (!nom) return;
  e.target.value = '';
  vues.splice(iv + 1, 0, ...nommer([{ nom, ...structuredClone(FORMES[nom].page), camera: { tour: 28, hauteur: 24 } }]));
  choisir(iv + 1);
  valider();
};
$('dupliquer').onclick = () => {
  const p = structuredClone(vue());
  p.nom += ' (copie)';
  vues.splice(iv + 1, 0, p);
  choisir(iv + 1);
  valider();
};
$('supprimer').onclick = () => {
  vues.splice(iv, 1);
  choisir(Math.max(0, iv - 1));
  valider();
};
const echanger = d => () => {
  [vues[iv], vues[iv + d]] = [vues[iv + d], vues[iv]];
  iv += d;
  panneau();
  valider();
};
$('monter').onclick = echanger(-1);
$('descendre').onclick = echanger(1);
$('annuler').onclick = () => revenir(passe, futur);
$('retablir').onclick = () => revenir(futur, passe);
$('format').onchange = e => {
  $('cadre').style.cssText = e.target.value ? `aspect-ratio:${e.target.value}` : '';
};

/** Joue les vues à la suite, avec leurs vrais passages. */
function arreter() {
  if (!lecture) return;
  clearInterval(lecture);
  lecture = 0;
  $('lire').textContent = 'Lire';
  s?.detruire();
  s = affichee = null;
}
$('lire').onclick = () => {
  if (lecture) return tout();
  essayer(() => {
    ouvrir(
      vues.map(p => structuredClone(p)),
      { mouvement: 'plein' },
    );
    affichee = null;
    $('poignees').replaceChildren();
    $('lire').textContent = 'Arrêter';
    let i = 0;
    lecture = setInterval(() => {
      if (++i >= vues.length) return tout();
      s.aller(i);
    }, 3600);
  });
  if (!s) rendre();
};
$('copier').onclick = async () => {
  try {
    await navigator.clipboard.writeText(codeComplet());
    $('copier').textContent = 'Code copié';
  } catch {
    document.body.classList.remove('sans-code');
    $('voir-code').setAttribute('aria-pressed', true);
    choisirCode(true);
    $('code').focus();
    $('code').select();
    $('copier').textContent = 'Fais Ctrl + C';
  }
  setTimeout(() => ($('copier').textContent = 'Copier le code'), 1800);
};

// ── départ ──
try {
  vues = nommer(JSON.parse(localStorage.getItem(CLE)) ?? []);
} catch {
  vues = [];
}
if (!vues.length)
  vues = nommer([
    {
      nom: 'Deux blocs',
      type: 'matrice',
      groupes: [
        { nom: 'grand', matrice: '####/#..#/####|####/#..#/####', taille: 0.8, x: -1.4, materiau: 'bois' },
        { nom: 'petit', matrice: '##/##', taille: 0.8, x: 2.2, materiau: 'metal' },
      ],
      camera: { tour: 28, hauteur: 24 },
    },
    { nom: 'Colonnes', type: 'colonnes', valeurs: [3, 5, 2, 7, 4], materiau: 'porcelaine', camera: { tour: 20, hauteur: 18 } },
  ]);
instantane = JSON.stringify(vues);
choisirCode(false);
tout();
