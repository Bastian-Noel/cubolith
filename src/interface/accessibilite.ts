/** Décrit la page affichée aux lecteurs d'écran : le canevas porte un texte qui suit la page (`description`, sinon son nom). */
import type { EvenementsHistoire, Page } from '../api';
import type { Monde } from '../moteur/Monde';
import type { Emetteur } from '../outils/Emetteur';

const nombre = (v: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(v);

/** Une description à partir des données, quand la page n'en donne pas. */
export function descriptionDe(p: Page): string {
  if (p.description) return p.description;
  const valeurs = p.valeurs as number[] | undefined,
    parts = p.parts as { nom?: string; valeur: number }[] | undefined,
    titre = p.nom ?? 'Scène';
  if (Array.isArray(valeurs) && valeurs.length && valeurs.every(v => typeof v === 'number') && p.type !== 'lames')
    return valeurs.length > 12
      ? `${titre} : ${valeurs.length} valeurs, de ${nombre(Math.min(...valeurs))} à ${nombre(Math.max(...valeurs))}`
      : `${titre} : ${valeurs.map(nombre).join(' ; ')}`;
  if (Array.isArray(parts)) return `${titre} : ${parts.map(q => `${q.nom ?? 'part'} ${nombre(q.valeur)}`).join(' ; ')}`;
  return titre;
}

export function decrire(M: Monde, ev: Emetteur<EvenementsHistoire>): void {
  const { toile } = M.hote,
    // une toile que le site cache aux lecteurs d'écran, ou qu'il décrit lui-même, reste comme il l'a voulue
    libre = toile.getAttribute('aria-hidden') !== 'true' && !toile.hasAttribute('aria-label') && !toile.hasAttribute('aria-labelledby');
  if (!libre) return;
  toile.setAttribute('role', 'img');
  const dire = (index: number) => toile.setAttribute('aria-label', descriptionDe(M.pages[index]));
  dire(0);
  ev.on('etape', ({ index }) => dire(index));
}
