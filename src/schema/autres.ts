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
});

export const STATUTS_CANDIDATURE = [
  'a_postuler',
  'envoyee',
  'relance',
  'entretien',
  'offre',
  'refus',
] as const;

export const candidatureSchema = z.object({
  id: z.string().min(1),
  entreprise: z.string().max(200),
  poste: z.string().max(200),
  statut: z.enum(STATUTS_CANDIDATURE),
  offreId: z.string().nullable(),
  cvId: z.string().nullable(),
  creeLe: z.iso.datetime(),
  majLe: z.iso.datetime(),
});

export const parametreSchema = z.object({
  cle: z.string().min(1).max(100),
  valeur: z.json(),
});
