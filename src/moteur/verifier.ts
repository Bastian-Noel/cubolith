/** Vérifie les réglages d'une page et dit clairement ce qui ne va pas, avec le nom de la page et la correction probable. */

import { avertir, suggestion } from '../outils/messages';

const COMMUNS = [
  'nom',
  'chapitre',
  'type',
  'couleurs',
  'camera',
  'position',
  'echelle',
  'duree',
  'effet',
  'association',
  'transition',
  'ambiance',
  'survol',
  'etiquettes',
  'colorier',
  'texte',
  'texteEnHaut',
  'chiffre',
  'materiau',
  'description',
];
/** Les réglages de chaque type. Un type ajouté par le site n'y est pas : ses réglages sont libres. */
const PROPRES: Record<string, string[]> = {
  matrice: ['groupes'],
  tas: ['groupes'],
  piles: ['categories', 'donnees', 'ecart', 'pas', 'taille', 'taillePerdu', 'saut', 'bas'],
  barres: ['valeurs', 'series', 'ecart', 'hauteur', 'x', 'y', 'z', 'signe', 'forme', 'elargir', 'largeur', 'profondeur', 'seuil'],
  colonnes: ['valeurs', 'taille', 'ecart', 'pas', 'x', 'y', 'z', 'desordre', 'chaud'],
  nuee: ['n', 'zone', 'centre', 'taille', 'chaud', 'tourner'],
  cases: ['groupes', 'pas', 'hauteur', 'centre', 'taille', 'tailleExces'],
  carte: ['points', 'taille', 'ecart', 'hauteurs', 'y', 'flocons', 'choc', 'leve', 'retard'],
  surface: ['valeurs', 'hauteur', 'taille', 'ecart', 'seuil', 'x', 'y', 'z'],
  anneau: ['parts', 'n', 'rayon', 'tours', 'taille', 'couche'],
  texte: ['mot', 'taille', 'pas', 'x', 'y', 'z'],
  libre: ['places', 'place', 'n', 'taille'],
  lames: ['jours', 'valeurs', 'tri', 'debut'],
  relief: ['contour', 'niveaux', 'contours', 'villes', 'ville', 'jours', 'surHorizon', 'horizonAuto'],
  sculptures: ['objets', 'places', 'taille'],
  banquise: ['eclats', 'perdus', 'coupe', 'chaleur'],
};
const COULEURS = ['fond', 'encre', 'glace', 'reflet', 'eau', 'violet', 'vert', 'chaud', 'via', 'nuit'];
const CAMERA = ['tour', 'hauteur', 'distance', 'decalage', 'base', 'dy', 'dyMobile', 'zoomMobile'];

function inconnus(ou: string, objet: any, choix: string[]): void {
  if (!objet || typeof objet !== 'object' || Array.isArray(objet)) return;
  for (const k of Object.keys(objet)) if (!choix.includes(k)) avertir(`${ou} : réglage « ${k} » inconnu. ${suggestion(k, choix)}`);
}

export function verifierPage(p: any, n: number, types: string[]): void {
  if (!p || typeof p !== 'object') throw new Error(`page ${n} : il faut un objet { type, … }`);
  const ou = `page « ${p.nom ?? n} »`;
  if (typeof p.type !== 'string') throw new Error(`${ou} : il manque « type ». Types : ${types.join(', ')}`);
  if (!types.includes(p.type)) throw new Error(`${ou} : type « ${p.type} » inconnu. ${suggestion(p.type, types)}`);
  if (p.association != null && !['cle', 'auto'].includes(p.association))
    throw new Error(`${ou} : association « ${p.association} » inconnue. Choix : cle, auto`);
  if (p.position != null && !(Array.isArray(p.position) && p.position.length === 3 && p.position.every(Number.isFinite)))
    throw new Error(`${ou} : position doit être [x, y, z]`);
  if (p.echelle != null && !(p.echelle > 0)) throw new Error(`${ou} : echelle doit être un nombre positif`);
  if (Array.isArray(p.valeurs) && p.type !== 'surface') {
    const k = p.valeurs.findIndex((v: unknown) => !Number.isFinite(v));
    if (k >= 0) throw new Error(`${ou} : valeurs[${k}] n'est pas un nombre (${String(p.valeurs[k])})`);
  }
  if (PROPRES[p.type]) inconnus(ou, p, [...COMMUNS, ...PROPRES[p.type]]);
  inconnus(`${ou}, couleurs`, p.couleurs, COULEURS);
  inconnus(`${ou}, camera`, p.camera, CAMERA);
}
