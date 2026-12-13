import type { Cv, Section } from '../../schema';
import { sectionsTriees } from '../editeur/operations';
import type { Cible } from './types';

export interface ChampTexte {
  cible: Cible;
  texte: string;
  section?: Section;
}

/** Tous les champs de texte du CV, dans l'ordre de lecture, avec leur cible dans l'éditeur. */
export function champsTexte(cv: Cv): ChampTexte[] {
  const r: ChampTexte[] = [];
  const c = cv.coordonnees;
  for (const champ of ['nom', 'titre', 'email', 'tel', 'ville', 'linkedin', 'site'] as const)
    r.push({ cible: { type: 'coordonnees', champ }, texte: c[champ] });
  for (const s of sectionsTriees(cv)) {
    if (!s.visible) continue;
    const base = { type: 'section' as const, sectionId: s.id };
    r.push({ cible: { ...base, champ: 'titre' }, texte: s.titre, section: s });
    for (const it of s.items as Record<string, unknown>[]) {
      const itemId = it.id as string;
      for (const [champ, v] of Object.entries(it)) {
        if (champ === 'id') continue;
        if (typeof v === 'string')
          r.push({ cible: { ...base, itemId, champ }, texte: v, section: s });
        else if (Array.isArray(v))
          v.forEach((x, index) => {
            if (typeof x === 'string')
              r.push({ cible: { ...base, itemId, champ, index }, texte: x, section: s });
          });
      }
    }
  }
  return r;
}

export function sectionsVisibles(cv: Cv, type: Section['type']): Section[] {
  return sectionsTriees(cv).filter((s) => s.type === type && s.visible);
}

/** Puces d'expérience, de projets et de sections personnalisées, avec leur cible. */
export function puces(cv: Cv): { cible: Cible; texte: string }[] {
  return champsTexte(cv).filter(
    (c) => c.cible.type === 'section' && c.cible.champ === 'puces' && c.texte.trim() !== '',
  );
}
