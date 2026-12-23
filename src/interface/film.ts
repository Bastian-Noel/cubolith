/** Enregistre la scène en vidéo, telle qu'elle est affichée. */
export interface OptionsFilm {
  /** images par seconde (30) */ fps?: number;
  /** format ; sinon le premier que le navigateur sait écrire */ type?: string;
  /** débit, en bits par seconde (12 millions) */ debit?: number;
}
/** Temps laissé à l'encodeur pour livrer sa première image (ms). */
const DEMARRAGE = 6000;
const FORMATS = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

export function filmer(toile: HTMLCanvasElement, secondes: number, { fps = 30, type, debit = 12e6 }: OptionsFilm = {}): Promise<Blob> {
  if (!(secondes > 0 && secondes <= 120)) return Promise.reject(new Error(`film : ${secondes} secondes ; il faut une durée de 0 à 120`));
  if (typeof MediaRecorder === 'undefined') return Promise.reject(new Error('film : ce navigateur ne sait pas enregistrer de vidéo'));
  const format = type ?? FORMATS.find(f => MediaRecorder.isTypeSupported(f));
  if (!format || !MediaRecorder.isTypeSupported(format))
    return Promise.reject(new Error(`film : format « ${type} » refusé par ce navigateur`));
  return new Promise((oui, non) => {
    const flux = toile.captureStream(fps),
      morceaux: Blob[] = [],
      r = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: debit });
    let compte: ReturnType<typeof setTimeout> | undefined;
    const garde = setTimeout(() => {
      r.stop();
      non(new Error('film : le navigateur ne livre aucune image'));
    }, DEMARRAGE);
    r.ondataavailable = e => {
      if (e.data.size) morceaux.push(e.data);
      if (compte || e.data.size < 1000) return; // l'encodeur met un moment à démarrer : la durée compte à partir de la première image
      clearTimeout(garde);
      compte = setTimeout(() => r.stop(), secondes * 1000);
    };
    r.onerror = () => non(new Error("film : l'enregistrement a échoué"));
    r.onstop = () => {
      flux.getTracks().forEach(t => t.stop());
      oui(new Blob(morceaux, { type: format }));
    };
    r.start(100);
  });
}
