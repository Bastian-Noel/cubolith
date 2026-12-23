/** Un conducteur sans défilement : la page affichée ne change que quand on appelle `aller`. C'est celui de `scene()`. */
import { Emetteur } from '../outils/Emetteur';
import type { Conducteur } from '../moteur/Monde';

export class Commande extends Emetteur<{ [k: string]: unknown; arret: { index: number } }> implements Conducteur {
  cible = 0;
  depart = 0;
  constructor(private readonly etapes: number) {
    super();
  }
  aller(x: number): void {
    this.cible = this.depart = Math.min(this.etapes, Math.max(0, Math.round(x)));
    this.emettre('arret', { index: this.cible });
  }
  poser(x: number): void {
    this.cible = x;
    this.depart = Math.round(x);
  }
  aimant(): void {}
  detruire(): void {}
}
