import { CONFIG_ATS } from './config';
import type { Correspondance } from './correspondance';
import type { Categorie, Constat } from './types';

export interface Score {
  /** Score global sur 100, ou null pour la part offre si aucune offre n'est fournie. */
  global: number;
  parCategorie: Record<Categorie, number | null>;
  /** Pondérations réellement appliquées (renormalisées sans offre). */
  poids: Record<Categorie, number>;
}

/** Au-delà de ce nombre, un même code ne retire plus de points (évite qu'un défaut répété écrase le score). */
export const OCCURRENCES_PENALISEES_PAR_CODE = 3;

export function sousScore(constats: Constat[]): number {
  const parCode = new Map<string, number>();
  let points = 100;
  for (const c of constats) {
    const n = (parCode.get(c.code) ?? 0) + 1;
    parCode.set(c.code, n);
    if (n <= OCCURRENCES_PENALISEES_PAR_CODE) points -= CONFIG_ATS.penalites[c.gravite];
  }
  return Math.max(0, points);
}

export function scoreOffre(corr: Correspondance): number {
  const brut =
    corr.taux * 100 - corr.surOptimises.length * CONFIG_ATS.offre.penaliteSurOptimisation;
  return Math.max(0, Math.min(100, Math.round(brut)));
}

export function calculerScore(constats: Constat[], corr: Correspondance | null): Score {
  const P = CONFIG_ATS.poids;
  const de = (cat: Categorie) => sousScore(constats.filter((c) => c.categorie === cat));
  const parCategorie: Record<Categorie, number | null> = {
    offre: corr ? scoreOffre(corr) : null,
    structure: de('structure'),
    qualite: de('qualite'),
    completude: de('completude'),
  };
  const somme = corr ? 1 : 1 - P.offre;
  const poids: Record<Categorie, number> = {
    offre: corr ? P.offre : 0,
    structure: P.structure / somme,
    qualite: P.qualite / somme,
    completude: P.completude / somme,
  };
  let global = 0;
  for (const k of Object.keys(poids) as Categorie[]) global += (parCategorie[k] ?? 0) * poids[k];
  return { global: Math.round(global), parCategorie, poids };
}
