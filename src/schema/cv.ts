import { z } from 'zod';

/**
 * Schéma du CV : source unique de vérité.
 * Il valide la structure, pas la complétude : un brouillon incomplet reste valide.
 * Les contrôles de contenu (email, dates cohérentes...) relèvent de l'analyse ATS.
 */

export const LANGUES = ['fr', 'en'] as const;
export const langueSchema = z.enum(LANGUES);

/** Mois ISO « AAAA-MM », année seule « AAAA », ou vide. Le rendu applique un format unique. */
export const dateCvSchema = z.union([
  z.literal(''),
  z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/),
]);

const texte = (max = 200) => z.string().max(max);
const texteLong = z.string().max(5000);
const id = z.string().min(1).max(64);
const puces = z.array(texte(1000)).max(30);

export const formatSchema = z.object({
  page: z.enum(['A4', 'Letter']),
  modele: z.enum(['classique', 'moderne', 'compact']),
  /** Conventions de mise en page : française ou anglo-saxonne. */
  convention: z.enum(['fr', 'en']),
  /** Marges en millimètres. */
  marges: z.number().min(10).max(30),
  interligne: z.number().min(1).max(1.6),
  /** Taille du corps de texte en points : jamais moins de 10. */
  taillePolice: z.number().min(10).max(12),
  /** Format de date unique pour tout le CV. */
  formatDate: z.enum(['MM/AAAA', 'mois AAAA', 'AAAA']),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  photo: z.boolean(),
  /** Resserre automatiquement la mise en page pour tenir sur une page. */
  unePage: z.boolean().default(true),
});

export const coordonneesSchema = z.object({
  nom: texte(),
  titre: texte(),
  email: texte(),
  tel: texte(50),
  ville: texte(),
  linkedin: texte(300),
  site: texte(300),
  /** Photo en data URL, utilisée seulement si format.photo est vrai. */
  photo: z.string().max(2_000_000).nullable(),
});

export const experienceItemSchema = z.object({
  id,
  poste: texte(),
  employeur: texte(),
  lieu: texte(),
  debut: dateCvSchema,
  fin: dateCvSchema,
  enCours: z.boolean(),
  puces,
});

export const formationItemSchema = z.object({
  id,
  diplome: texte(),
  etablissement: texte(),
  lieu: texte(),
  debut: dateCvSchema,
  fin: dateCvSchema,
  details: texteLong,
});

export const competenceItemSchema = z.object({
  id,
  /** Catégorie facultative (ex. « Outils », « Finance »). */
  categorie: texte(),
  competences: z.array(texte(100)).max(50),
});

export const langueItemSchema = z.object({ id, langue: texte(100), niveau: texte(100) });

export const certificationItemSchema = z.object({
  id,
  nom: texte(),
  organisme: texte(),
  date: dateCvSchema,
});

export const projetItemSchema = z.object({
  id,
  nom: texte(),
  lien: texte(300),
  debut: dateCvSchema,
  fin: dateCvSchema,
  description: texteLong,
  puces,
});

export const interetItemSchema = z.object({ id, libelle: texte() });

export const profilItemSchema = z.object({ id, texte: texteLong });

export const customItemSchema = z.object({
  id,
  titre: texte(),
  sousTitre: texte(),
  debut: dateCvSchema,
  fin: dateCvSchema,
  description: texteLong,
  puces,
});

const baseSection = {
  id,
  titre: texte(100),
  ordre: z.number().int().min(0),
  visible: z.boolean(),
};

export const sectionSchema = z.discriminatedUnion('type', [
  z.object({ ...baseSection, type: z.literal('profil'), items: z.array(profilItemSchema).max(1) }),
  z.object({ ...baseSection, type: z.literal('experience'), items: z.array(experienceItemSchema) }),
  z.object({ ...baseSection, type: z.literal('formation'), items: z.array(formationItemSchema) }),
  z.object({
    ...baseSection,
    type: z.literal('competences'),
    items: z.array(competenceItemSchema),
  }),
  z.object({ ...baseSection, type: z.literal('langues'), items: z.array(langueItemSchema) }),
  z.object({
    ...baseSection,
    type: z.literal('certifications'),
    items: z.array(certificationItemSchema),
  }),
  z.object({ ...baseSection, type: z.literal('projets'), items: z.array(projetItemSchema) }),
  z.object({ ...baseSection, type: z.literal('interets'), items: z.array(interetItemSchema) }),
  z.object({ ...baseSection, type: z.literal('custom'), items: z.array(customItemSchema) }),
]);

export const TYPES_SECTION = [
  'profil',
  'experience',
  'formation',
  'competences',
  'langues',
  'certifications',
  'projets',
  'interets',
  'custom',
] as const;

export const cvSchema = z.object({
  id,
  nom: texte(),
  langue: langueSchema,
  format: formatSchema,
  coordonnees: coordonneesSchema,
  sections: z.array(sectionSchema).max(30),
  offreLiee: id.nullable(),
  creeLe: z.iso.datetime(),
  majLe: z.iso.datetime(),
});
