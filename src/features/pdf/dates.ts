import type { FormatCv, Langue } from '../../schema';

type FormatDate = FormatCv['formatDate'];

// Tables fixes plutôt qu'Intl : rendu identique sur tous les navigateurs et dans les tests.
const MOIS: Record<Langue, string[]> = {
  fr: [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juil.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.',
  ],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export const MOT_AUJOURDHUI: Record<Langue, string> = { fr: "Aujourd'hui", en: 'Present' };

/** Formate une date stockée (« AAAA-MM », « AAAA » ou vide) dans le format unique du CV. */
export function formaterDate(date: string, format: FormatDate, langue: Langue): string {
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(date);
  if (!m) return '';
  const annee = m[1] ?? '';
  const mois = m[2] ? Number(m[2]) : null;
  if (format === 'AAAA' || mois === null) return annee;
  if (format === 'MM/AAAA') return `${String(mois).padStart(2, '0')}/${annee}`;
  return `${MOIS[langue][mois - 1]} ${annee}`;
}

/** Période « début - fin ». Le trait d'union simple est le séparateur le mieux lu par les ATS. */
export function formaterPeriode(
  debut: string,
  fin: string,
  enCours: boolean,
  format: FormatDate,
  langue: Langue,
): string {
  const d = formaterDate(debut, format, langue);
  const f = enCours ? MOT_AUJOURDHUI[langue] : formaterDate(fin, format, langue);
  if (d && f) return d === f ? d : `${d} - ${f}`;
  return d || f;
}
