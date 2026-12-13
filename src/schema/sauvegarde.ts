import { z } from 'zod';
import { cvSchema } from './cv';
import {
  candidatureSchema,
  offreSchema,
  parametreSchema,
  pieceSauvegardeSchema,
  realisationSchema,
  versionCvSchema,
} from './autres';

/**
 * 2 : candidatures enrichies et pièces jointes (Phase 5).
 * 3 : banque de réalisations (Phase 7). Les sauvegardes 1 et 2 restent importables.
 */
export const VERSION_SCHEMA = 3;

/** Enveloppe d'un export complet : toutes les tables. */
export const sauvegardeSchema = z.object({
  app: z.literal('cv-ats'),
  schemaVersion: z.union([z.literal(1), z.literal(2), z.literal(VERSION_SCHEMA)]),
  exporteLe: z.iso.datetime(),
  tables: z.object({
    cvs: z.array(cvSchema),
    versions: z.array(versionCvSchema),
    offres: z.array(offreSchema),
    candidatures: z.array(candidatureSchema),
    parametres: z.array(parametreSchema),
    pieces: z.array(pieceSauvegardeSchema).default([]),
    realisations: z.array(realisationSchema).default([]),
  }),
});
