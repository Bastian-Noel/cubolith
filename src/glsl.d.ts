declare module '*.glsl' {
  const texte: string;
  export default texte;
}
/** Vrai dans dist/cubolith.js (contrôles de développement), faux dans dist/cubolith.min.js. */
declare const __DEV__: boolean;
