/** Un émetteur d'événements minimal : on(), off(), emettre(). */
export type Ecouteur<T> = (e: T) => void;

export class Emetteur<E extends { [k: string]: unknown }> {
  private ecouteurs: { [K in keyof E]?: Set<Ecouteur<E[K]>> } = {};

  /** Écoute un événement ; rend une fonction qui arrête l'écoute. */
  on<K extends keyof E>(nom: K, f: Ecouteur<E[K]>): () => void {
    (this.ecouteurs[nom] ??= new Set()).add(f);
    return () => this.off(nom, f);
  }

  off<K extends keyof E>(nom: K, f: Ecouteur<E[K]>): void {
    this.ecouteurs[nom]?.delete(f);
  }

  /** Vrai si quelqu'un écoute : permet de ne pas calculer un événement inutile. */
  ecoute<K extends keyof E>(nom: K): boolean {
    return !!this.ecouteurs[nom]?.size;
  }

  emettre<K extends keyof E>(nom: K, e: E[K]): void {
    this.ecouteurs[nom]?.forEach(f => f(e));
  }
}
