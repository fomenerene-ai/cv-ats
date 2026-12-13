import lz from 'lz-string';
import {
  cvSchema,
  formatParDefaut,
  nouvelId,
  TYPES_SECTION,
  type Coordonnees,
  type Cv,
  type Section,
} from '../../schema';
import { itemVide, sectionsTriees } from '../editeur/operations';

/** Coordonnées que l'utilisateur peut retirer du lien. La photo n'y figure jamais. */
export const CONTACTS_PARTAGEABLES = ['email', 'tel', 'ville', 'linkedin', 'site'] as const;
export type ContactPartageable = (typeof CONTACTS_PARTAGEABLES)[number];

const VERSION = 1;
const CLES_COORD = ['nom', 'titre', 'email', 'tel', 'ville', 'linkedin', 'site'] as const;

/** Champs d'un élément dans l'ordre du schéma, sans l'identifiant. */
const champsDe = (type: Section['type']) => Object.keys(itemVide(type)).filter((k) => k !== 'id');

/**
 * Forme compacte : tableaux de valeurs, sans identifiants ni dates de création
 * (des UUID aléatoires ne se compressent pas). Sections masquées exclues.
 */
function compacter(cv: Cv, inclus: ReadonlySet<ContactPartageable>) {
  const c = cv.coordonnees;
  return [
    VERSION,
    cv.langue,
    cv.nom,
    cv.format,
    CLES_COORD.map((k) =>
      (CONTACTS_PARTAGEABLES as readonly string[]).includes(k) &&
      !inclus.has(k as ContactPartageable)
        ? ''
        : c[k],
    ),
    sectionsTriees(cv)
      .filter((s) => s.visible)
      .map((s) => [
        TYPES_SECTION.indexOf(s.type),
        s.titre,
        (s.items as Record<string, unknown>[]).map((it) => champsDe(s.type).map((k) => it[k])),
      ]),
  ];
}

/** Données du lien (après `#/view/`), compressées et sûres pour une URL. */
export function encoder(cv: Cv, inclus: ReadonlySet<ContactPartageable>): string {
  return lz.compressToEncodedURIComponent(JSON.stringify(compacter(cv, inclus)));
}

/**
 * Relit un lien partagé. Les données viennent de l'extérieur : tout est revalidé par le
 * schéma Zod, et un lien abîmé ou modifié donne null plutôt qu'un CV partiel.
 */
export function decoder(donnees: string): Cv | null {
  try {
    const json = lz.decompressFromEncodedURIComponent(donnees);
    if (!json) return null;
    const [version, langue, nom, format, coord, sections] = JSON.parse(json) as [
      number,
      Cv['langue'],
      string,
      Cv['format'],
      string[],
      [number, string, unknown[][]][],
    ];
    if (version !== VERSION) return null;
    const maintenant = new Date().toISOString();
    const coordonnees = Object.fromEntries(CLES_COORD.map((k, i) => [k, coord[i] ?? ''])) as Omit<
      Coordonnees,
      'photo'
    >;
    const cv = {
      id: nouvelId('cv'),
      nom,
      langue,
      format: { ...formatParDefaut(langue), ...format, photo: false },
      coordonnees: { ...coordonnees, photo: null },
      sections: sections.map(([t, titre, items], ordre) => {
        const type = TYPES_SECTION[t] ?? 'custom';
        const champs = champsDe(type);
        return {
          id: nouvelId('s'),
          type,
          titre,
          ordre,
          visible: true,
          items: items.map((v) => ({
            id: nouvelId('i'),
            ...Object.fromEntries(champs.map((k, i) => [k, v[i]])),
          })),
        };
      }),
      offreLiee: null,
      creeLe: maintenant,
      majLe: maintenant,
    };
    const r = cvSchema.safeParse(cv);
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

/** Lien complet vers la page publique, sur l'adresse actuelle de l'application. */
export function lienPartage(cv: Cv, inclus: ReadonlySet<ContactPartageable>): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/view/${encoder(cv, inclus)}`;
}
