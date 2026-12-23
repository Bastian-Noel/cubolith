/** Les messages de la lib : proposer le bon mot après une faute de frappe, signaler sans casser. */

/** Distance d'édition : sert à proposer le bon mot après une faute de frappe. */
function distance(a: string, b: string): number {
  let ligne = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const suite = [i];
    for (let j = 1; j <= b.length; j++) suite[j] = Math.min(ligne[j] + 1, suite[j - 1] + 1, ligne[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    ligne = suite;
  }
  return ligne[b.length];
}
/** « voulais-tu dire … ? », ou la liste des choix. */
export function suggestion(mot: string, choix: string[]): string {
  const [proche] = [...choix].sort((a, b) => distance(mot, a) - distance(mot, b));
  return proche && distance(mot, proche) <= Math.max(2, mot.length / 3) ? `Voulais-tu dire « ${proche} » ?` : `Choix : ${choix.join(', ')}`;
}

const dejaDit = new Set<string>();
/** Un réglage inconnu ne casse rien : il est signalé une fois dans la console. */
export function avertir(message: string): void {
  if (dejaDit.has(message)) return;
  dejaDit.add(message);
  console.warn('cubolith.js : ' + message);
}
