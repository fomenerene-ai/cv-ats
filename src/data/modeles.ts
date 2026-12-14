import fr from '../i18n/fr.json';
import en from '../i18n/en.json';
import { nouvelId } from '../schema/fabrique';
import type { Cv, Langue, TypeSection } from '../schema';

type TypeStandard = Exclude<TypeSection, 'custom'>;
type Bilingue<T> = Record<Langue, T>;

export interface ModeleSecteur {
  id: string;
  libelle: Bilingue<string>;
  /** Métier de la bibliothèque de compétences proposé par défaut dans ce modèle. */
  metier: string | null;
  /** Ordre des sections standards. */
  ordre: TypeStandard[];
  /** Groupes de compétences créés vides : seuls les intitulés sont posés. */
  groupes: Bilingue<string[]>;
  /** Pistes de rédaction affichées à la création, jamais insérées dans le CV. */
  pistes: Bilingue<string[]>;
}

/**
 * Modèles par secteur : structure et pistes uniquement. Aucun contenu n'est inventé :
 * les groupes de compétences sont vides et les compétences restent à cocher par l'utilisateur.
 */
export const MODELES: ModeleSecteur[] = [
  {
    id: 'generaliste',
    libelle: { fr: 'Généraliste', en: 'General' },
    metier: null,
    ordre: [
      'profil',
      'experience',
      'formation',
      'competences',
      'langues',
      'certifications',
      'projets',
      'interets',
    ],
    groupes: { fr: [], en: [] },
    pistes: { fr: [], en: [] },
  },
  {
    id: 'fpa',
    libelle: { fr: fr.fpa.titre, en: en.fpa.titre },
    metier: 'controle-gestion',
    ordre: [
      'profil',
      'experience',
      'competences',
      'formation',
      'projets',
      'certifications',
      'langues',
      'interets',
    ],
    groupes: { fr: fr.fpa.groupes, en: en.fpa.groupes },
    pistes: { fr: fr.fpa.pistes, en: en.fpa.pistes },
  },
  {
    id: 'controle-gestion',
    libelle: { fr: 'Contrôle de gestion', en: 'Management control (FP&A)' },
    metier: 'controle-gestion',
    ordre: [
      'profil',
      'experience',
      'competences',
      'formation',
      'certifications',
      'langues',
      'projets',
      'interets',
    ],
    groupes: {
      fr: ['Pilotage et reporting', 'Comptabilité et clôture', 'Outils et ERP'],
      en: ['Planning and reporting', 'Accounting and closing', 'Tools and ERP'],
    },
    pistes: {
      fr: [
        'Compétences juste après l’expérience : les recruteurs cherchent d’abord vos outils (ERP, BI, Excel).',
        'Pour chaque poste, précisez le périmètre suivi (budget, entités, effectif) et vos délais de clôture.',
        'Un chiffre que vous n’avez pas sous la main ? Écrivez [X] et complétez-le plus tard.',
      ],
      en: [
        'Skills come right after experience: recruiters look for your tools first (ERP, BI, Excel).',
        'For each role, state the scope you covered (budget, entities, headcount) and your closing deadlines.',
        'Missing a figure? Write [X] and fill it in later.',
      ],
    },
  },
  {
    id: 'finance',
    libelle: { fr: 'Finance d’entreprise', en: 'Corporate finance' },
    metier: 'finance',
    ordre: [
      'profil',
      'experience',
      'formation',
      'competences',
      'certifications',
      'langues',
      'projets',
      'interets',
    ],
    groupes: {
      fr: ['Analyse financière', 'Modélisation et valorisation', 'Outils'],
      en: ['Financial analysis', 'Modeling and valuation', 'Tools'],
    },
    pistes: {
      fr: [
        'La formation reste haut placée : diplôme et école comptent beaucoup en finance.',
        'Citez les opérations traitées (levée, acquisition, refinancement) avec leur taille réelle, ou [X] à compléter.',
        'Une certification (CFA, AMF) se range dans « Certifications », pas dans le profil.',
      ],
      en: [
        'Keep education high: degree and school weigh a lot in finance.',
        'Name the deals you worked on (fundraising, acquisition, refinancing) with their real size, or [X] to fill in.',
        'A certification (CFA, FRM) belongs in “Certifications”, not in the summary.',
      ],
    },
  },
  {
    id: 'audit',
    libelle: { fr: 'Audit', en: 'Audit' },
    metier: 'audit',
    ordre: [
      'profil',
      'experience',
      'formation',
      'certifications',
      'competences',
      'langues',
      'projets',
      'interets',
    ],
    groupes: {
      fr: ['Audit et contrôle interne', 'Normes et réglementation', 'Outils d’audit et data'],
      en: ['Audit and internal control', 'Standards and regulation', 'Audit tools and data'],
    },
    pistes: {
      fr: [
        'Certifications avant compétences : DSCG, DEC ou CIA sont souvent filtrés en premier.',
        'Décrivez vos missions : secteur des clients, taille, normes appliquées, rôle dans l’équipe.',
        'Un chiffre que vous n’avez pas sous la main ? Écrivez [X] et complétez-le plus tard.',
      ],
      en: [
        'Certifications before skills: CPA, ACCA or CIA are often screened first.',
        'Describe your engagements: client industry, size, standards applied, your role on the team.',
        'Missing a figure? Write [X] and fill it in later.',
      ],
    },
  },
];

export function modele(id: string): ModeleSecteur {
  return MODELES.find((m) => m.id === id) ?? (MODELES[0] as ModeleSecteur);
}

/** Réordonne les sections et pose les groupes de compétences vides du modèle. */
export function appliquerModele(cv: Cv, id: string): Cv {
  const m = modele(id);
  const rang = (t: TypeSection) => {
    const i = m.ordre.indexOf(t as TypeStandard);
    return i < 0 ? m.ordre.length : i;
  };
  const sections = [...cv.sections]
    .sort((a, b) => rang(a.type) - rang(b.type) || a.ordre - b.ordre)
    .map((s, ordre) => {
      if (s.type !== 'competences' || s.items.length) return { ...s, ordre };
      const items = m.groupes[cv.langue].map((categorie) => ({
        id: nouvelId('i'),
        categorie,
        competences: [],
      }));
      return { ...s, ordre, items };
    });
  return { ...cv, sections };
}

/** Métier à proposer pour un groupe de compétences issu d'un modèle. */
export function metierDuGroupe(categorie: string, langue: Langue): string {
  const c = categorie.trim().toLowerCase();
  if (!c) return '';
  const m = MODELES.find((x) => x.groupes[langue].some((g) => g.toLowerCase() === c));
  return m?.metier ?? '';
}
