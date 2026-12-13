import type { Cv } from '../../schema';
import { preparerContenu } from '../pdf/contenu';
import { nettoyer } from '../pdf/nomFichier';

/** Lettre mise en forme : mêmes nom et coordonnées que le CV, une colonne, aucun élément fixe. */
export interface ContenuLettre {
  nom: string;
  contacts: string[];
  lieuDate: string;
  objet: string;
  paragraphes: string[];
  signature: string;
}

export function contenuLettre(
  cv: Cv,
  texte: string,
  poste: string,
  maintenant = new Date(),
): ContenuLettre {
  const c = preparerContenu(cv);
  const fr = cv.langue === 'fr';
  const date = new Intl.DateTimeFormat(fr ? 'fr-FR' : 'en-US', { dateStyle: 'long' }).format(
    maintenant,
  );
  const ville = cv.coordonnees.ville.trim();
  const lieuDate = fr ? (ville ? `${ville}, le ${date}` : `Le ${date}`) : date;
  const p = poste.trim();
  const objet = p ? (fr ? `Objet : candidature au poste de ${p}` : `Re: Application for ${p}`) : '';
  return {
    nom: c.nom,
    contacts: c.contacts,
    lieuDate,
    objet,
    paragraphes: texte
      .split(/\n\s*\n/)
      .map((x) => x.trim())
      .filter(Boolean),
    signature: c.nom,
  };
}

/** Texte attendu à l'extraction, dans l'ordre de lecture. */
export function texteLettre(l: ContenuLettre): string {
  return [l.nom, l.contacts.join(' | '), l.lieuDate, l.objet, ...l.paragraphes, l.signature]
    .filter(Boolean)
    .join('\n');
}

export function nomFichierLettre(cv: Cv, entreprise: string, extension: 'pdf' | 'docx'): string {
  const nom = nettoyer(cv.coordonnees.nom) || nettoyer(cv.nom) || 'Lettre';
  const mot = cv.langue === 'fr' ? 'Lettre' : 'Cover_Letter';
  return `${[nom, mot, nettoyer(entreprise)].filter(Boolean).join('_').slice(0, 120)}.${extension}`;
}
