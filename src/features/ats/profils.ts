import type { Cv } from '../../schema';
import type { ExtractionPdf } from './extraction';
import type { Constat } from './types';

export type NatureSource = 'officielle' | 'tierce';

export interface Source {
  titre: string;
  url: string;
  nature: NatureSource;
  /** Date de publication ou de mise à jour indiquée par la page, si connue. */
  date?: string;
}

interface Contexte {
  cv: Cv;
  extraction: ExtractionPdf;
  constats: Constat[];
}

export interface Regle {
  /** Clé i18n : ats.profils.regles.<id>. */
  id: string;
  source: Source;
  /** true respectée, false non respectée, null simple information. */
  verifier: (c: Contexte) => boolean | null;
}

export interface ProfilAts {
  id: 'workday' | 'taleo' | 'greenhouse';
  nom: string;
  regles: Regle[];
}

export interface ResultatRegle {
  id: string;
  source: Source;
  etat: 'ok' | 'ko' | 'info';
}

export interface ResultatProfil {
  id: ProfilAts['id'];
  nom: string;
  regles: ResultatRegle[];
  /** Part des règles vérifiables respectées, entre 0 et 1. */
  conformite: number;
}

const aucun =
  (...codes: string[]) =>
  ({ constats }: Contexte) =>
    !constats.some((c) => codes.includes(c.code));

const GH_PARSE: Source = {
  titre: 'Greenhouse Support : Unsuccessful resume parse',
  url: 'https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse',
  nature: 'officielle',
};
const GH_IMPORT: Source = {
  titre: "Greenhouse Support : Why didn't the candidate's resume import correctly?",
  url: 'https://support.greenhouse.io/hc/en-us/articles/200721684-Why-didn-t-the-candidate-s-resume-import-correctly',
  nature: 'officielle',
};
const WD: Source = {
  titre: 'Workday Administrator Guide : Concept: Resume Parsing',
  url: 'https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html',
  nature: 'officielle',
  date: '2023-06-23',
};
const TALEO: Source = {
  titre: 'ResumeOptimizerPro : Taleo resume format guide (source tierce, non Oracle)',
  url: 'https://resumeoptimizerpro.com/blog/taleo-resume-format-guide',
  nature: 'tierce',
  date: '2026-04-08',
};

/** Taille au-delà de laquelle Greenhouse n'analyse pas le fichier (2,5 Mo). */
export const TAILLE_MAX_GREENHOUSE = 2.5 * 1000 * 1000;

export const PROFILS: ProfilAts[] = [
  {
    id: 'workday',
    nom: 'Workday',
    regles: [
      { id: 'sans-images', source: WD, verifier: aucun('images', 'symboles') },
      {
        id: 'texte-lisible',
        source: WD,
        verifier: aucun('pdf-sans-texte', 'caracteres-illisibles'),
      },
      { id: 'workday-competences-langues', source: WD, verifier: () => null },
    ],
  },
  {
    id: 'greenhouse',
    nom: 'Greenhouse',
    regles: [
      { id: 'une-colonne', source: GH_PARSE, verifier: aucun('colonnes') },
      { id: 'sans-tableaux', source: GH_PARSE, verifier: aucun('tableaux') },
      { id: 'sans-entete-pied', source: GH_PARSE, verifier: aucun('entete-pied') },
      { id: 'sans-images', source: GH_PARSE, verifier: aucun('images', 'symboles') },
      {
        id: 'poids-fichier',
        source: GH_PARSE,
        verifier: ({ extraction }) => extraction.octets <= TAILLE_MAX_GREENHOUSE,
      },
      {
        id: 'intitules-complets',
        source: GH_PARSE,
        verifier: ({ constats }) =>
          !constats.some((c) => c.code === 'champ-vide' && c.params.champ === 'poste'),
      },
      {
        id: 'texte-lisible',
        source: GH_IMPORT,
        verifier: aucun('pdf-sans-texte', 'caracteres-illisibles'),
      },
    ],
  },
  {
    id: 'taleo',
    nom: 'Oracle Taleo',
    regles: [
      { id: 'une-colonne', source: TALEO, verifier: aucun('colonnes', 'tableaux') },
      { id: 'sans-entete-pied', source: TALEO, verifier: aucun('entete-pied') },
      { id: 'titres-standards', source: TALEO, verifier: aucun('titre-non-standard') },
      { id: 'taille-police', source: TALEO, verifier: aucun('police-petite') },
      {
        id: 'dates-mois-annee',
        source: TALEO,
        verifier: ({ cv }) => cv.format.formatDate === 'mois AAAA',
      },
      { id: 'taleo-docx', source: TALEO, verifier: () => null },
    ],
  },
];

export function evaluerProfils(ctx: Contexte): ResultatProfil[] {
  return PROFILS.map((p) => {
    const regles = p.regles.map<ResultatRegle>((r) => {
      const v = r.verifier(ctx);
      return { id: r.id, source: r.source, etat: v === null ? 'info' : v ? 'ok' : 'ko' };
    });
    const verifiables = regles.filter((r) => r.etat !== 'info');
    const conformite = verifiables.length
      ? verifiables.filter((r) => r.etat === 'ok').length / verifiables.length
      : 1;
    return { id: p.id, nom: p.nom, regles, conformite };
  });
}
