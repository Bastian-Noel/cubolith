/** Transforme les pages écrites par le site en étapes du moteur, et retient où sont les pages particulières. */
import { val } from '../outils/maths';
import { HAUT, MER, PAS } from '../scene/etat';
import { lireCamera } from '../camera/lireCamera';
import { lireEffets } from '../animation/Effets';
import { lireTransition } from '../animation/Transition';
import { TYPES, typeDePage } from '../dispositions/Types';
import type { ContexteDeType } from '../dispositions/contexte';
import { rang } from '../dispositions/groupes';
import { verifierPage } from './verifier';
import { PERDU, type Etape, type Monde, type TypeDePage } from './Monde';

/** Les glaces prêtes à l'emploi : [clair, moyen, profond]. */
const GLACES: Record<string, string[]> = {
  bleu: ['#e0f5fb', '#86c6e8', '#2279cc'],
  indigo: ['#dceafc', '#8db3f5', '#3767e4'],
  violet: ['#e8e6fd', '#aaa8f5', '#5a50dc'],
  turquoise: ['#d8f2ec', '#82cfc6', '#1b8f96'],
};

/** Range le cube k d'un bloc de w × d cubes. */
const box = (s, k: number, w: number, d: number, size: number, x: number, y: number, z: number, pas?: number) => {
  const p = pas ?? size * PAS;
  s.p.set(x + ((k % w) - (w - 1) / 2) * p, y + ((k / (w * d)) | 0) * p, z + ((((k / w) | 0) % d) - (d - 1) / 2) * p);
  s.s.setScalar(size);
};
/** Le nom d'un effet spécial (« fonte », « regel ») dans le réglage `effet`, et le groupe visé. */
function special(effet: any, nom: 'fonte' | 'regel'): string | undefined {
  for (const e of Array.isArray(effet) ? effet : [effet]) {
    if (e === nom) return '';
    if (e?.type === nom) return e.groupe ?? '';
  }
  return undefined;
}

export function creerEtapes(M: Monde, relief: () => any, lieu: (i: number) => any) {
  /** Ce que reçoit un type de page : `(page, numéro, ctx)`. */
  const ctx: ContexteDeType = {
    LOST: PERDU,
    RND: M.hasards,
    SEA: MER,
    UP: HAUT,
    P: PAS,
    // repère des lames : colonne = jour de l'année (d'avril à mars), rangée = année
    CX: (c: number) => (c - 182.5) * 0.0505,
    RZ: (r: number) => (r - 32) * 0.158,
    box,
    rang,
    val,
    get N() {
      return M.cubes.length;
    },
    get HOME() {
      return M.foyers;
    },
    get POSES() {
      return M.poses;
    },
    cubes: M.cubes,
    get proj() {
      return relief()?.etat;
    },
    surIle: (...a) => relief()?.surIle(...a),
    lieu,
  };
  const connus = () => [...Object.keys(TYPES), ...Object.keys(M.registre.types)];

  /** Le type de page, construit avec les données de la page. */
  const typer = (p: any, n: number): TypeDePage => typeDePage(p.type, M.registre.types, p, n, ctx);

  function etape(p: any, n: number): Etape {
    verifierPage(p, n, connus());
    const T = typer(p, n),
      c = p.couleurs || {},
      m = lireCamera(p.camera, M.registre.cameras),
      a = lireEffets(p.effet, M.registre.effets),
      t = lireTransition(p.transition, M.registre.effets),
      glace = (x: any) => {
        if (typeof x === 'string' && !GLACES[x])
          throw new Error(`page « ${p.nom ?? n} » : glace « ${x} » inconnue (${Object.keys(GLACES).join(', ')}, ou trois couleurs)`);
        return typeof x === 'string' ? GLACES[x] : x;
      };
    const k: any = {
      ...T,
      page: p,
      nom: p.nom,
      tp: c.violet || [0.5, 0.1, 0.93],
      tn: c.vert || [0.08, 0.72, 0.28],
      ch: c.chaud || [
        [1, 0.87, 0.8],
        [1, 0.55, 0.42],
        [0.95, 0.22, 0.06],
      ],
      bg: c.fond || ['#e9f3f8', '#c3dcea'],
      ice: glace(c.glace || 'bleu'),
      alt: glace(c.reflet || 'indigo'),
      ink: c.encre || '#12324a',
      via: c.via,
      eau: c.eau,
      nuit: c.nuit ? 1 : 0,
      cam: [m.tour ?? 45, m.hauteur ?? 30, m.distance === 'auto' ? 9.2 : (m.distance ?? 9.2)],
      shift: m.decalage || 0,
      auto: !T.sea && !T.sous && !T.field && p.type !== 'relief' && (m.distance === 'auto' || (m.distance == null && M.hote.cadrage)),
      mdy: m.dyMobile,
      dur: p.duree,
      haut: p.texteEnHaut ? 1 : 0,
      fonte: special(p.effet, 'fonte'),
      regel: special(p.effet, 'regel'),
      effets: [...a.effets, ...t.effets],
      retardEffet: t.retardEffet || a.retardEffet,
      st: t.st,
      force: t.force,
      eviter: t.eviter,
      assoc: p.association === 'auto',
      ambiance: p.ambiance || 0,
      texte: p.texte ? document.querySelector(p.texte) : null,
      labels: () => p.etiquettes?.(k.repere || {}) || [],
    };
    // dépendent de la taille de l'écran : relus à chaque image
    Object.defineProperty(k, 'dy', { configurable: true, get: () => val(m.dy, M.ecran) });
    if (m.zoomMobile != null) Object.defineProperty(k, 'mz', { get: () => val(m.zoomMobile, M.ecran) });
    return k;
  }

  /** Une page seule est doublée : le moteur interpole toujours entre deux étapes. */
  const double = (k: Etape): Etape =>
    Object.assign(Object.create(k), {
      neige: undefined,
      fonte: undefined,
      regel: undefined,
      effets: [],
      retardEffet: null,
      retard: 0,
      assoc: false,
      eviter: false,
    });

  function indexer(): void {
    const E = M.etapes,
      premier = (t: string) => E.findIndex(k => k.page.type === t);
    M.dernier = E.length - 1;
    M.index = {
      relief: premier('relief'),
      sculptures: premier('sculptures'),
      cases: premier('cases'),
      survolLames: E.findIndex(k => k.field && k.page.survol),
    };
  }

  function charger(liste: Etape[]): void {
    M.etapes.length = 0;
    M.etapes.push(...liste);
    if (liste.length === 1) M.etapes.push(double(liste[0]));
    verifierAssociation(M.etapes);
    indexer();
  }

  /** Le numéro d'une page, d'après son nom ou son numéro. */
  function numero(x: string | number): number {
    const n = typeof x === 'number' ? x : M.etapes.findIndex(k => k.nom === x);
    if (!(n >= 0 && n <= M.dernier)) {
      const noms = M.etapes
        .map(k => k.nom)
        .filter(Boolean)
        .join(', ');
      throw new Error(`page « ${x} » inconnue. Pages : ${noms || `0 à ${M.dernier}`}`);
    }
    return n;
  }

  return { etape, typer, charger, numero, connus };
}

/* Une page « auto » ne peut pas être au milieu des effets qui visent des numéros de cubes (la mer, les lames, une fonte sans groupe nommé). */
function verifierAssociation(E: Etape[]): void {
  E.forEach((k, n) => {
    if (!k.assoc) return;
    const q = (m: string) => `page « ${k.nom ?? n} » : association:'auto' ${m}`;
    if (n === 0) throw new Error(q('impossible sur la première page (rien avant elle)'));
    if (k.field || k.sea || k.fonte === '' || k.regel === '' || k.page.type === 'banquise' || k.page.type === 'sculptures')
      throw new Error(q('impossible sur ce type de page ou avec cet effet'));
    const s = E[n + 1];
    if (s && (s.fonte === '' || s.regel === ''))
      throw new Error(
        q(
          `impossible juste avant une page avec l'effet « ${s.fonte === '' ? 'fonte' : 'regel'} » (elle vise les cubes 40 à 51 ; nomme un groupe pour l'éviter)`,
        ),
      );
  });
}
