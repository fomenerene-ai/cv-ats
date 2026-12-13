import { z } from 'zod';
import { cvSchema } from './cv';

/** Schémas minimaux des autres tables, enrichis en Phases 2 et 5. */

export const versionCvSchema = z.object({
  id: z.string().min(1),
  cvId: z.string().min(1),
  libelle: z.string().max(200),
  cv: cvSchema,
  creeLe: z.iso.datetime(),
});

export const offreSchema = z.object({
  id: z.string().min(1),
  titre: z.string().max(200),
  entreprise: z.string().max(200),
  url: z.string().max(2000),
  texte: z.string().max(50_000),
  creeLe: z.iso.datetime(),
  /** Mots-clés enrichis par l'IA (Phase 3), facultatifs : un ancien export reste valide. */
  motsClesIa: z
    .array(
      z.object({
        terme: z.string().max(200),
        synonymes: z.array(z.string().max(200)).max(20),
        importance: z.enum(['haute', 'moyenne', 'basse']),
      }),
    )
    .max(60)
    .optional(),
  /** L'analyse utilise les mots-clés enrichis plutôt que l'extraction automatique. */
  utiliserIa: z.boolean().optional(),
});

export const STATUTS_CANDIDATURE = [
  'a_postuler',
  'envoyee',
  'relance',
  'entretien',
  'offre',
  'refus',
] as const;

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const evenementStatutSchema = z.object({
  statut: z.enum(STATUTS_CANDIDATURE),
  le: z.iso.datetime(),
});

/**
 * Candidature. Les champs ajoutés en Phase 5 ont une valeur par défaut :
 * une sauvegarde ou une base antérieure reste lisible.
 */
export const candidatureSchema = z.object({
  id: z.string().min(1),
  entreprise: z.string().max(200),
  poste: z.string().max(200),
  statut: z.enum(STATUTS_CANDIDATURE),
  offreId: z.string().nullable(),
  cvId: z.string().nullable(),
  url: z.string().max(2000).default(''),
  contact: z
    .object({
      nom: z.string().max(200),
      email: z.string().max(200),
      tel: z.string().max(50),
    })
    .default({ nom: '', email: '', tel: '' }),
  notes: z.string().max(20_000).default(''),
  lettre: z.string().max(20_000).default(''),
  /** Email d'accompagnement de la candidature. */
  message: z.string().max(10_000).default(''),
  /** Fiche de préparation d'entretien (Phase 7), modifiable. */
  entretien: z.string().max(30_000).default(''),
  envoyeeLe: z.iso.datetime().nullable().default(null),
  /** Date de relance prévue (AAAA-MM-JJ). */
  relanceLe: jour.nullable().default(null),
  /** Copie figée du CV envoyé (table versions). */
  versionId: z.string().nullable().default(null),
  /** PDF exact envoyé (table pieces). */
  pieceId: z.string().nullable().default(null),
  historique: z.array(evenementStatutSchema).max(500).default([]),
  creeLe: z.iso.datetime(),
  majLe: z.iso.datetime(),
});

/** Fichier joint à une candidature, stocké tel quel (octets du PDF envoyé). */
export const pieceSchema = z.object({
  id: z.string().min(1),
  candidatureId: z.string().min(1),
  nomFichier: z.string().max(300),
  type: z.literal('application/pdf'),
  octets: z.instanceof(Uint8Array),
  creeLe: z.iso.datetime(),
});

/** Même pièce dans une sauvegarde JSON : octets encodés en base64. */
export const pieceSauvegardeSchema = pieceSchema.omit({ octets: true }).extend({
  donnees: z.base64(),
});

export const parametreSchema = z.object({
  cle: z.string().min(1).max(100),
  valeur: z.json(),
});

/** Banque de réalisations (Phase 7) : puces réutilisables, saisies par l'utilisateur. */
export const realisationSchema = z.object({
  id: z.string().min(1),
  texte: z.string().trim().min(1).max(1000),
  etiquettes: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  creeLe: z.iso.datetime(),
});
export type Realisation = z.infer<typeof realisationSchema>;
