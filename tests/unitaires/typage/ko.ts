// Douze erreurs volontaires : chacune doit être signalée par TypeScript, sur sa ligne.
import { histoire, Horloge, type PageColonnes } from '../../../dist/types/index';
const h = histoire({ toile: '#stage' });
histoire({ precharger: 'rapide' }); // ligne 4 : ce mode n'existe pas
h.page({ nom: 'x' }); // ligne 5 : `type` est obligatoire
h.on('etape', e => e.numero); // ligne 6 : l'événement n'a que `index`
const c: PageColonnes = { type: 'colonnes', valeurs: 'abc' }; // ligne 7 : des valeurs, pas un texte
new Horloge({ intervalle: 100 }); // ligne 8 : `nombre` est obligatoire
h.stats().ms.toUpperCase(); // ligne 9 : `ms` est un nombre
h.camera('a', { tour: true }); // ligne 10 : `tour` est un nombre ou un texte
h.page({ type: 'carte', points: [[0, 0, 1]], flocons: 'beaucoup' }); // ligne 11 : `flocons` est un nombre
h.page({ type: 'sculptures', objets: [{ forme: 'chaise', couleur: '#000' }] }); // ligne 12 : cette forme n'existe pas
h.page({ type: 'matrice', groupes: [], association: 'proche' }); // ligne 13 : seulement 'cle' ou 'auto'
h.page({ type: 'matrice', groupes: [], transition: { chemin: 'zigzag' } }); // ligne 14 : ce chemin n'existe pas
h.page({ type: 'matrice', groupes: [], transition: { decalage: 'lent' } }); // ligne 15 : un nombre
void c;
