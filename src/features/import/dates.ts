/** Lecture des dates d'un CV importé : « 09/2021 », « Sept. 2021 », « 2021 », « Aujourd'hui »… */

const MOIS: Record<string, number> = {
  jan: 1,
  janv: 1,
  janvier: 1,
  january: 1,
  fev: 2,
  fevr: 2,
  fevrier: 2,
  feb: 2,
  february: 2,
  mar: 3,
  mars: 3,
  march: 3,
  avr: 4,
  avril: 4,
  apr: 4,
  april: 4,
  mai: 5,
  may: 5,
  juin: 6,
  jun: 6,
  june: 6,
  juil: 7,
  juillet: 7,
  jul: 7,
  july: 7,
  aou: 8,
  aout: 8,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  septembre: 9,
  september: 9,
  oct: 10,
  octobre: 10,
  october: 10,
  nov: 11,
  novembre: 11,
  november: 11,
  dec: 12,
  decembre: 12,
  december: 12,
};

const sansAccents = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const NOMS_MOIS = Object.keys(MOIS)
  .sort((a, b) => b.length - a.length)
  .join('|');
const ANNEE = '(?:19|20)\\d{2}';
/** Une date seule : MM/AAAA, MM.AAAA, AAAA-MM, mois AAAA, AAAA. */
const DATE = `(?:(?:0?[1-9]|1[0-2])[/.](?:${ANNEE})|(?:${ANNEE})-(?:0[1-9]|1[0-2])|(?:${NOMS_MOIS})\\.?\\s+${ANNEE}|${ANNEE})`;
const EN_COURS = `(?:aujourd'hui|aujourd’hui|a ce jour|en cours|actuellement|present|current|now|today|ce jour)`;
const SEP = `\\s*(?:-|–|—|à|a|to|au|until)\\s*`;

const RE_PLAGE = new RegExp(`(${DATE})(?:${SEP}(${DATE}|${EN_COURS}))?`, 'i');

export interface Plage {
  debut: string;
  fin: string;
  enCours: boolean;
  /** Texte de la ligne sans la plage de dates. */
  reste: string;
  /** Texte d'origine de la plage, pour vérification. */
  brut: string;
}

/** Une date lue en format interne « AAAA-MM » ou « AAAA », ou vide. */
export function lireDate(s: string): string {
  const t = sansAccents(s.trim()).replace(/\.$/, '');
  let m = /^(\d{1,2})[/.](\d{4})$/.exec(t);
  if (m) return `${m[2]}-${String(Number(m[1])).padStart(2, '0')}`;
  m = /^(\d{4})-(\d{2})$/.exec(t);
  if (m) return `${m[1]}-${m[2]}`;
  m = /^([a-z]+)\.?\s+(\d{4})$/.exec(t);
  if (m) {
    const mois = MOIS[m[1] ?? ''];
    return mois ? `${m[2]}-${String(mois).padStart(2, '0')}` : (m[2] ?? '');
  }
  m = /^(\d{4})$/.exec(t);
  return m ? (m[1] ?? '') : '';
}

/** Cherche une plage de dates dans une ligne. Le texte est comparé sans accents. */
export function trouverPlage(ligne: string): Plage | null {
  const plat = sansAccents(ligne);
  const m = RE_PLAGE.exec(plat);
  if (!m || m.index === undefined) return null;
  // Une année isolée au milieu d'un texte (« TOEIC 945 », « 2 à 6 semaines ») n'est pas une date.
  const debut = lireDate(m[1] ?? '');
  if (!debut) return null;
  const finBrute = m[2] ?? '';
  const enCours = finBrute !== '' && new RegExp(`^${EN_COURS}$`, 'i').test(finBrute);
  const fin = enCours ? '' : lireDate(finBrute);
  // Les positions sont identiques : la suppression des accents ne change pas la longueur
  // pour les lettres latines courantes (NFD puis retrait des marques).
  const brut = ligne.slice(m.index, m.index + m[0].length);
  const reste = (ligne.slice(0, m.index) + ligne.slice(m.index + m[0].length))
    .replace(/\s*[|•·,–—-]\s*$/, '')
    .replace(/^\s*[|•·,–—-]\s*/, '')
    .replace(/\s*\|\s*\|\s*/g, ' | ')
    .trim();
  return { debut, fin, enCours, reste, brut };
}
