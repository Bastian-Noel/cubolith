/** L'hôte de `histoire()` : la toile remplit la fenêtre, et une zone de la page donne sa hauteur au défilement. */
import type { OptionsHistoire } from '../api';
import type { Hote } from '../moteur/Monde';

export function hoteFenetre(opts: OptionsHistoire): Hote {
  const $ = <T extends Element>(q: string) => document.querySelector<T>(q),
    toile = $<HTMLCanvasElement>(opts.toile || '#stage');
  if (!toile) throw new Error(`histoire : la toile « ${opts.toile || '#stage'} » n'existe pas dans la page (il faut un <canvas>)`);
  const fin = new AbortController();
  let zone: HTMLElement | null = null,
    creee = false;
  /** la zone qui donne sa hauteur au défilement : celle du site, sinon une zone créée ici */
  const defilement = () => {
    zone ??= $<HTMLElement>(opts.defilement || '#scroller');
    if (!zone) {
      zone = document.body.appendChild(document.createElement('div'));
      creee = true;
    }
    return zone;
  };
  history.scrollRestoration = 'manual';
  return {
    toile,
    taille: () => ({ w: innerWidth, h: innerHeight }),
    mobile: w => w <= 760,
    origine: () => ({ x: 0, y: 0 }),
    textes: [...document.querySelectorAll<HTMLElement>(opts.textes || 'main > section')],
    bulles: $<HTMLElement>(opts.etiquettes || '#labs') || document.body,
    transparent: opts.fond === false,
    cadrage: false,
    surTaille: f => addEventListener('resize', f, { signal: fin.signal }),
    apresTaille(etapes) {
      defilement().style.height = etapes * 80 + 100 + 'vh';
    },
    detruire() {
      fin.abort();
      if (creee) zone?.remove();
    },
  };
}
