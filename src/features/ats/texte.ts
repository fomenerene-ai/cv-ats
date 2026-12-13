import stopwordsIso from 'stopwords-iso';
import motsVidesOffre from './dictionnaires/mots-vides-offre.json';

/** Minuscules, sans accents, apostrophes unifiées. */
export function normaliser(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .toLowerCase();
}

/** Racinisation légère, identique pour l'offre et le CV : retire le pluriel en -s ou -x. */
export function racine(mot: string): string {
  if (mot.length > 3 && /[sx]$/.test(mot) && !/ss$/.test(mot) && !/[^a-z]/.test(mot.slice(-2)))
    return mot.slice(0, -1);
  return mot;
}

// Mots vides : stopwords-iso, moins les termes qui sont de vrais mots-clés en entreprise.
const JAMAIS_VIDES = new Set([
  'information',
  'system',
  'systems',
  'research',
  'results',
  'value',
  'group',
  'order',
  'test',
  'tests',
  'net',
  'go',
  'it',
  'ai',
  'hr',
  'bi',
  'line',
  'part',
  'world',
  'work',
]);

const MOTS_VIDES = new Set<string>(
  [...stopwordsIso.fr, ...stopwordsIso.en, ...motsVidesOffre.fr, ...motsVidesOffre.en]
    .map(normaliser)
    .filter((m) => !JAMAIS_VIDES.has(m))
    .flatMap((m) => [m, racine(m)]),
);

/** Liaisons admises à l'intérieur d'une expression (« tableaux de bord », « cost of sales »). */
const LIAISONS = new Set(['de', 'des', 'du', 'd', 'en', 'a', 'au', 'aux', 'of', 'for']);
// « et » et « and » exclus : dans une offre, ils relient surtout des éléments de liste (« SAP et Power BI »).

/** Verbes conjugués à la 2e personne du pluriel (« vous maîtrisez », « vous piloterez »). */
const RE_VOUS = /^[a-z]{3,}ez$/;

export function estMotVide(cle: string): boolean {
  return MOTS_VIDES.has(cle) || /^bac\+?\d*$/.test(cle) || RE_VOUS.test(cle);
}

export function estLiaison(cle: string): boolean {
  return LIAISONS.has(cle);
}

export interface Jeton {
  /** Forme d'origine. */
  forme: string;
  /** Forme comparable : normalisée et racinisée. */
  cle: string;
}

// Un jeton : lettres ou chiffres, avec liaisons internes (& / . - +) et suffixes + ou # (C++, C#, Bac+5).
const RE_JETON = /[\p{L}\p{N}](?:[\p{L}\p{N}]|[&/.\-+](?=[\p{L}\p{N}]))*[+#]*/gu;
// Séparateurs de segments : les n-grammes ne les franchissent pas.
const RE_SEGMENT = /[,;:!?()[\]{}"«»•·|\n\r•]+|\.(?=\s|$)|\s[-–—]\s/u;
const RE_ELISION = /\b(?:qu|[ldjmtsnc])'(?=\p{L})/giu;

/** Découpe un texte en segments de jetons. */
export function segmenter(texte: string): Jeton[][] {
  const propre = texte.replace(/[’‘`´]/g, "'").replace(RE_ELISION, ' ');
  return propre
    .split(RE_SEGMENT)
    .map((seg) =>
      [...seg.matchAll(RE_JETON)].map((m) => ({ forme: m[0], cle: racine(normaliser(m[0])) })),
    )
    .filter((s) => s.length > 0);
}

/** Jetons à plat (pour la recherche dans le CV). */
export function jetons(texte: string): Jeton[] {
  return segmenter(texte).flat();
}
