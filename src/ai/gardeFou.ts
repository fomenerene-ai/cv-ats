import { normaliser } from '../features/ats/texte';

/**
 * Garde-fou local, sans IA : l'IA ne doit introduire aucun nombre absent du texte source.
 * Un nombre inventé est remplacé par le repère [X], à compléter par l'utilisateur.
 */

// Nombre avec séparateurs de milliers (espace, espace insécable, point, virgule) et décimales.
const RE_NOMBRE = /\d+(?:[\u0020\u00a0\u202f.,]\d{3})*(?:[.,]\d+)?/g;
// Repères déjà présents : [X], [X %], [X €], [X k€]…
const RE_REPERE = /\[\s*X[^\]]*\]/gi;

/** Valeurs possibles d'un nombre écrit : « 1,200 » vaut 1200 (EN) ou 1,2 (FR). */
export function valeurs(brut: string): string[] {
  const sansEspaces = brut.replace(/[\u0020\u00a0\u202f]/g, '');
  // « 03 » (mois, téléphone) reste distinct de « 3 » : un mois ne justifie pas un chiffre.
  if (/^0\d/.test(sansEspaces)) return [`0:${sansEspaces}`];
  const r = new Set<string>();
  const ajouter = (s: string) => {
    const n = Number(s);
    if (Number.isFinite(n)) r.add(String(n));
  };
  // Lecture FR : point = milliers, virgule = décimale.
  ajouter(sansEspaces.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  // Lecture EN : virgule = milliers, point = décimale.
  ajouter(sansEspaces.replace(/,(?=\d{3}(\D|$))/g, ''));
  return [...r];
}

export function nombresDe(texte: string): Set<string> {
  const r = new Set<string>();
  const propre = texte.replace(RE_REPERE, ' ');
  // « 2019-2021 », « 03/2021 », « Bac+5 » : chaque partie est lue comme un nombre distinct.
  for (const m of propre.matchAll(RE_NOMBRE)) for (const v of valeurs(m[0])) r.add(v);
  return r;
}

export interface Protection {
  texte: string;
  /** Nombres retirés, dans l'ordre. */
  remplaces: string[];
}

/** Remplace par [X] chaque nombre absent de la source. Les repères [X …] sont conservés. */
export function protegerNombres(suggestion: string, source: string): Protection {
  const connus = nombresDe(source);
  const remplaces: string[] = [];
  // Découpe autour des repères existants pour ne pas les modifier.
  const morceaux = suggestion.split(/(\[\s*X[^\]]*\])/i);
  const texte = morceaux
    .map((m, i) =>
      i % 2 === 1
        ? m
        : m.replace(RE_NOMBRE, (n) => {
            if (valeurs(n).some((v) => connus.has(v))) return n;
            remplaces.push(n);
            return '[X]';
          }),
    )
    .join('');
  return { texte, remplaces };
}

/**
 * Compétences proposées qui n'apparaissent nulle part dans la source.
 * Les variantes d'espacement comptent comme présentes (« Power BI » = « PowerBI »).
 */
export function absentesDe(liste: string[], source: string): string[] {
  const mots = normaliser(source)
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
    .trim()
    .split(' ');
  const s = ` ${mots.join(' ')} `;
  const colles = new Set<string>();
  for (let i = 0; i < mots.length; i++)
    for (let n = 1; n <= 3 && i + n <= mots.length; n++) colles.add(mots.slice(i, i + n).join(''));
  return liste.filter((c) => {
    const k = normaliser(c)
      .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
      .trim();
    return k !== '' && !s.includes(` ${k} `) && !colles.has(k.replaceAll(' ', ''));
  });
}
