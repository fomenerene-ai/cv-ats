import type { Cv } from '../../../schema';
import { CONFIG_ATS } from '../config';
import verbes from '../dictionnaires/verbes-action.json';
import { champsTexte, puces, sectionsVisibles } from '../champs';
import { normaliser } from '../texte';
import { creerConstat, type Constat } from '../types';

const VERBES = {
  fr: new Set(verbes.fr.map(normaliser)),
  en: new Set(verbes.en.map(normaliser)),
};

/** Premier mot d'une puce, normalisé. */
export function premierMot(texte: string): string {
  const m = normaliser(texte).match(/\p{L}[\p{L}'-]*/u);
  return m ? m[0].replace(/^(l|d)'/, '') : '';
}

export function commenceParVerbe(texte: string, langue: 'fr' | 'en'): boolean {
  return VERBES[langue].has(premierMot(texte));
}

/** Contient un chiffre ou un repère à compléter : [X], [X %], [X €], [X k€], [X jours]. */
export const estChiffree = (t: string) => /\d|\[\s*x\b[^\]]*\]/i.test(t);

const PRONOMS = {
  fr: /(^|[\s'’])(je|j|moi|mon|ma|mes)(?=[\s'’]|$)/i,
  en: /(^|\s)(i|me|my|mine)(?=\s|$)/i,
};
const RE_EMOJI = /[\p{Extended_Pictographic}\u{2190}-\u{21FF}\u{2700}-\u{27BF}\u{E000}-\u{F8FF}]/u;

export function controlesQualite(cv: Cv): Constat[] {
  const r: Constat[] = [];
  const add = (...a: Parameters<typeof creerConstat>) => r.push(creerConstat(...a));
  const L = CONFIG_ATS.longueur;
  const liste = puces(cv);

  for (const p of liste) {
    if (!commenceParVerbe(p.texte, cv.langue))
      add('puce-sans-verbe', 'qualite', 'mineur', p.cible, { debut: p.texte.slice(0, 40) });
    if (p.texte.length > L.pucesCaracteresMax)
      add('puce-longue', 'qualite', 'mineur', p.cible, {
        n: p.texte.length,
        max: L.pucesCaracteresMax,
      });
  }
  if (liste.length) {
    const chiffrees = liste.filter((p) => estChiffree(p.texte)).length;
    const part = chiffrees / liste.length;
    const premiere = liste.find((p) => !estChiffree(p.texte));
    if (part < CONFIG_ATS.qualite.partPucesChiffreesMin && premiere)
      add('puces-peu-chiffrees', 'qualite', 'majeur', premiere.cible, {
        part: Math.round(part * 100),
        min: Math.round(CONFIG_ATS.qualite.partPucesChiffreesMin * 100),
      });
    // Même verbe en tête de plus de 3 puces
    const comptes = new Map<string, typeof liste>();
    for (const p of liste) {
      const v = premierMot(p.texte);
      if (!v || !commenceParVerbe(p.texte, cv.langue)) continue;
      comptes.set(v, [...(comptes.get(v) ?? []), p]);
    }
    for (const [verbe, ps] of comptes) {
      const quatrieme = ps[3];
      if (quatrieme)
        add('verbe-repete', 'qualite', 'mineur', quatrieme.cible, { verbe, n: ps.length });
    }
  }

  const profil = sectionsVisibles(cv, 'profil')[0];
  const texteProfil = profil?.type === 'profil' ? profil.items[0] : undefined;
  if (profil && texteProfil && texteProfil.texte.trim().length < L.profilCaracteresMin)
    add(
      'profil-court',
      'qualite',
      'mineur',
      {
        type: 'section',
        sectionId: profil.id,
        itemId: texteProfil.id,
        champ: 'texte',
      },
      { n: texteProfil.texte.trim().length, min: L.profilCaracteresMin },
    );

  let pronom = false;
  let emoji = false;
  for (const c of champsTexte(cv)) {
    if (
      !pronom &&
      c.cible.type === 'section' &&
      c.cible.itemId &&
      PRONOMS[cv.langue].test(c.texte)
    ) {
      pronom = true;
      add('pronoms', 'qualite', 'mineur', c.cible);
    }
    if (!emoji && RE_EMOJI.test(c.texte)) {
      emoji = true;
      add('symboles', 'qualite', 'mineur', c.cible);
    }
  }
  return r;
}
