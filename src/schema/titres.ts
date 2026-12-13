import type { Langue, TypeSection } from './types';

/** Titres de sections standards reconnus par les ATS. */
export const TITRES_STANDARDS: Record<Langue, Record<Exclude<TypeSection, 'custom'>, string>> = {
  fr: {
    profil: 'Profil',
    experience: 'Expérience professionnelle',
    formation: 'Formation',
    competences: 'Compétences',
    langues: 'Langues',
    certifications: 'Certifications',
    projets: 'Projets',
    interets: "Centres d'intérêt",
  },
  en: {
    profil: 'Summary',
    experience: 'Experience',
    formation: 'Education',
    competences: 'Skills',
    langues: 'Languages',
    certifications: 'Certifications',
    projets: 'Projects',
    interets: 'Interests',
  },
};
