import { TITRES_STANDARDS } from './titres';
import type { Cv, FormatCv, Langue, Section, TypeSection } from './types';

export function nouvelId(prefixe: string): string {
  return `${prefixe}_${crypto.randomUUID()}`;
}

export const ACCENT_DEFAUT = '#1F3A5F';

export function formatParDefaut(langue: Langue): FormatCv {
  const fr = langue === 'fr';
  return {
    page: fr ? 'A4' : 'Letter',
    modele: 'classique',
    convention: langue,
    marges: 18,
    interligne: 1.15,
    taillePolice: 10.5,
    formatDate: fr ? 'MM/AAAA' : 'mois AAAA',
    accent: ACCENT_DEFAUT,
    photo: false,
    unePage: true,
  };
}

const ORDRE_DEFAUT: Exclude<TypeSection, 'custom'>[] = [
  'profil',
  'experience',
  'formation',
  'competences',
  'langues',
  'certifications',
  'projets',
  'interets',
];

export function sectionVide(
  type: Exclude<TypeSection, 'custom'>,
  langue: Langue,
  ordre: number,
): Section {
  return {
    id: nouvelId('s'),
    type,
    titre: TITRES_STANDARDS[langue][type],
    ordre,
    visible: true,
    items: [],
  } as Section;
}

/** Crée un CV vide, valide, avec les sections standards dans l'ordre conseillé. */
export function creerCv(nom: string, langue: Langue, maintenant = new Date()): Cv {
  const iso = maintenant.toISOString();
  return {
    id: nouvelId('cv'),
    nom,
    langue,
    format: formatParDefaut(langue),
    coordonnees: {
      nom: '',
      titre: '',
      email: '',
      tel: '',
      ville: '',
      linkedin: '',
      site: '',
      photo: null,
    },
    sections: ORDRE_DEFAUT.map((type, i) => sectionVide(type, langue, i)),
    offreLiee: null,
    creeLe: iso,
    majLe: iso,
  };
}
