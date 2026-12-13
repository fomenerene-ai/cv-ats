import type { z } from 'zod';
import type {
  coordonneesSchema,
  cvSchema,
  formatSchema,
  langueSchema,
  sectionSchema,
  TYPES_SECTION,
} from './cv';
import type {
  candidatureSchema,
  evenementStatutSchema,
  offreSchema,
  parametreSchema,
  pieceSchema,
  versionCvSchema,
} from './autres';
import type { sauvegardeSchema } from './sauvegarde';

export type Langue = z.infer<typeof langueSchema>;
export type FormatCv = z.infer<typeof formatSchema>;
export type Coordonnees = z.infer<typeof coordonneesSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type TypeSection = (typeof TYPES_SECTION)[number];
export type Cv = z.infer<typeof cvSchema>;
export type VersionCv = z.infer<typeof versionCvSchema>;
export type Offre = z.infer<typeof offreSchema>;
export type Candidature = z.infer<typeof candidatureSchema>;
export type StatutCandidature = Candidature['statut'];
export type EvenementStatut = z.infer<typeof evenementStatutSchema>;
export type Piece = z.infer<typeof pieceSchema>;
export type Parametre = z.infer<typeof parametreSchema>;
export type Sauvegarde = z.infer<typeof sauvegardeSchema>;
