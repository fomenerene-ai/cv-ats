import type { Cv } from '../../schema';

export function nettoyer(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae')
    .replace(/Æ/g, 'AE')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/** Prenom_Nom_CV_Poste.ext, sans accents ni espaces. */
export function nomFichier(cv: Cv, extension: 'pdf' | 'docx' | 'txt'): string {
  const nom = nettoyer(cv.coordonnees.nom) || nettoyer(cv.nom) || 'CV';
  const poste = nettoyer(cv.coordonnees.titre);
  return `${[nom, 'CV', poste].filter(Boolean).join('_').slice(0, 120)}.${extension}`;
}

export const nomFichierPdf = (cv: Cv) => nomFichier(cv, 'pdf');
