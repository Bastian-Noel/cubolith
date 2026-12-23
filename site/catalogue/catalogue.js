/** Le catalogue : une seule scène, dont on change la page. Tout ce qu'il fait passe par l'API publique de la lib. */
import { scene } from 'cubolith';
import { FORMES, MATIERES, PASSAGES, pageMatiere } from './exemples.js';
import { ecrire, lire } from './ecriture.js';

const $ = id => document.getElementById(id);
/** Ces types ont leur propre objet 3D : il leur faut une scène neuve. */
const A_PART = new Set(['cases', 'sculptures', 'banquise', 'lames', 'relief']);
const CAMERA = { tour: 28, hauteur: 24, decalage: 0 };

let s = null,
  typeAffiche = '',
  depart = null,
  courante = null;

const habiller = p => ({ camera: CAMERA, survol: resume, ...p });
function resume(info) {
  const { valeur, nom, mesures, prevus } = info;
  if (nom != null && valeur != null) return `${nom} : ${valeur}`;
  if (valeur != null) return String(valeur);
  if (nom != null) return String(nom);
  return mesures != null ? `${mesures} mesurés, ${prevus} prévus` : '';
}

function ouvrir(page) {
  s?.detruire();
  s = scene('#scene', habiller(page), { infobulle: false });
  s.on('bulle', ({ texte, x, y }) => {
    const b = $('bulle');
    b.textContent = texte;
    b.classList.toggle('vu', !!texte);
    const r = $('scene').getBoundingClientRect();
    b.style.transform = `translate(${Math.min(x - r.left + 14, r.width - b.offsetWidth - 8)}px, ${Math.max(8, y - r.top - 38)}px)`;
  });
  s.on('bulle:fin', () => $('bulle').classList.remove('vu'));
  window.catalogue = s;
}
/** Montre une page ; `de` : d'où partent les cubes (sinon, de la page affichée). */
function montrer(page, de) {
  const seule = A_PART.has(page.type);
  if (seule || de || !s || A_PART.has(typeAffiche)) ouvrir(seule ? page : (de ?? page));
  if (!seule && (de || typeAffiche)) s.montrer(habiller(page));
  typeAffiche = page.type;
  courante = page;
  document.body.classList.toggle('nuit', page.couleurs?.encre === '#ffffff');
}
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

/** Le code, le formulaire et la scène disent toujours la même chose : le code fait foi. */
function versFormulaire(p) {
  $('materiau').value = typeof p.materiau === 'string' ? p.materiau : 'glace';
  $('chemin').value = p.transition?.chemin ?? 'droit';
  $('decalage').value = p.transition?.decalage ?? 0.4;
  $('eviter').checked = !!p.transition?.eviter;
  $('force').value = p.transition?.force ?? (p.transition?.eviter ? 0 : 1);
}
function depuisFormulaire() {
  let p;
  if (!essayer(() => (p = lire($('code').value)))) return;
  const chemin = $('chemin').value,
    materiau = $('materiau').value;
  const { chemin: _, eviter: __, ...reste } = p.transition ?? {};
  p.transition = {
    ...reste,
    ...(chemin === 'droit' ? {} : { chemin }),
    ...($('eviter').checked ? { eviter: true } : {}),
    decalage: +$('decalage').value,
    force: +$('force').value,
  };
  if (materiau === 'glace') delete p.materiau;
  else p.materiau = materiau;
  $('code').value = ecrire(p);
  essayer(() => montrer(p));
}

function choisir(bouton, titre, note, page, de) {
  document.querySelector('nav [aria-current]')?.removeAttribute('aria-current');
  bouton.setAttribute('aria-current', 'true');
  $('titre').textContent = titre;
  $('note').textContent = note;
  $('code').value = ecrire(page);
  versFormulaire(page);
  depart = de ?? null;
  essayer(() => montrer(page, de));
  history.replaceState(null, '', '#' + encodeURIComponent(titre));
}

function rayon(titre, entrees) {
  const h = document.createElement('h2');
  h.textContent = titre;
  $('rayons').append(h);
  for (const { nom, note, page, de, pastille } of entrees) {
    const b = document.createElement('button');
    b.type = 'button';
    if (pastille) {
      const i = document.createElement('i');
      i.style.background = pastille;
      b.append(i);
    }
    b.append(nom);
    b.onclick = () => choisir(b, nom, note, page, de);
    b.dataset.nom = nom;
    $('rayons').append(b);
  }
}
rayon(
  'Formes',
  Object.entries(FORMES).map(([nom, e]) => ({ nom, ...e })),
);
rayon(
  'Matériaux',
  Object.entries(MATIERES).map(([m, [nom, pastille, note]]) => ({ nom, note, pastille, page: pageMatiere(m) })),
);
rayon(
  'Passages',
  Object.entries(PASSAGES).map(([nom, e]) => ({ nom, ...e })),
);
for (const [m, [nom]] of Object.entries(MATIERES)) $('materiau').append(new Option(nom.toLowerCase(), m));

let attente;
$('code').oninput = () => {
  clearTimeout(attente);
  attente = setTimeout(
    () =>
      essayer(() => {
        const p = lire($('code').value);
        montrer(p);
        versFormulaire(p);
      }),
    500,
  );
};
$('reglages').onchange = depuisFormulaire;
$('reglages').onsubmit = e => e.preventDefault();
$('rejouer').onclick = () => essayer(() => montrer(courante, depart ?? { type: 'nuee', n: 40, materiau: courante.materiau }));
$('copier').onclick = async () => {
  const code = `import { scene } from 'cubolith';\n\nscene('#bloc', ${$('code').value});\n`;
  try {
    await navigator.clipboard.writeText(code);
    $('copier').textContent = 'Code copié';
  } catch {
    $('code').select();
    $('copier').textContent = 'Copie refusée : fais Ctrl + C';
  }
  setTimeout(() => ($('copier').textContent = 'Copier le code'), 1800);
};
$('image').onclick = async () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await s.image());
  a.download = `${$('titre').textContent.toLowerCase()}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

const voulu = decodeURIComponent(location.hash.slice(1)),
  boutons = [...document.querySelectorAll('nav button')];
(boutons.find(b => b.dataset.nom === voulu) ?? boutons[0]).click();
