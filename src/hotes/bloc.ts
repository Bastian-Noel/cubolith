/** L'hôte de `scene()` : la toile remplit un bloc de la page et suit sa taille. */
import type { OptionsScene } from '../api';
import type { Hote } from '../moteur/Monde';

export function hoteBloc(cible: string | HTMLElement, opts: OptionsScene): Hote {
  const bloc = typeof cible === 'string' ? document.querySelector<HTMLElement>(cible) : cible;
  if (!bloc) throw new Error(`scene : le bloc « ${cible} » n'existe pas dans la page`);
  if (getComputedStyle(bloc).position === 'static') bloc.style.position = 'relative';
  const toile = document.createElement('canvas'),
    bulles = document.createElement('div');
  toile.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  bulles.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
  bulles.className = 'glace-bulles';
  toile.setAttribute('role', 'img');
  bloc.prepend(toile);
  toile.after(bulles);
  let veille: ResizeObserver | null = null;
  return {
    toile,
    taille: () => ({ w: bloc.clientWidth, h: bloc.clientHeight }),
    mobile: () => opts.mobile ?? false, // un bloc étroit n'est pas un téléphone : c'est au site de le dire
    origine: () => bloc.getBoundingClientRect(),
    textes: [],
    bulles,
    transparent: opts.fond === false,
    cadrage: true,
    surTaille(f) {
      let premiere = true;
      veille = new ResizeObserver(() => {
        if (!premiere) f();
        premiere = false;
      });
      veille.observe(bloc);
    },
    apresTaille() {},
    detruire() {
      veille?.disconnect();
      toile.remove();
      bulles.remove();
    },
  };
}
