import type { Coordonnees, FormatCv } from '../../schema';
import type { Gravite } from './config';

export type Categorie = 'structure' | 'qualite' | 'completude' | 'offre';

/** Champ de l'éditeur à corriger. Chaque constat en porte un. */
export type Cible =
  | { type: 'coordonnees'; champ: Exclude<keyof Coordonnees, 'photo'> }
  | { type: 'format'; champ: keyof FormatCv }
  | {
      type: 'section';
      sectionId: string;
      /** Sans élément : titre, case Afficher ou bouton Ajouter de la section. */
      itemId?: string;
      champ: string;
      /** Rang de la puce ou du mot dans une liste. */
      index?: number;
    };

export interface Constat {
  /** Identifiant stable : code + cible. */
  id: string;
  code: string;
  categorie: Categorie;
  gravite: Gravite;
  params: Record<string, string | number>;
  cible: Cible;
}

export const ORDRE_GRAVITE: Record<Gravite, number> = { critique: 0, majeur: 1, mineur: 2 };

/** Identifiant DOM du champ ciblé : convention partagée par l'éditeur et l'analyse. */
export function idChamp(c: Cible): string {
  switch (c.type) {
    case 'coordonnees':
      return `champ-coord-${c.champ}`;
    case 'format':
      return `champ-format-${c.champ}`;
    case 'section':
      return `champ-${c.sectionId}-${c.itemId ?? 'section'}-${c.champ}${c.index !== undefined ? `-${c.index}` : ''}`;
  }
}

export function creerConstat(
  code: string,
  categorie: Categorie,
  gravite: Gravite,
  cible: Cible,
  params: Record<string, string | number> = {},
): Constat {
  return { id: `${code}:${idChamp(cible)}`, code, categorie, gravite, params, cible };
}
