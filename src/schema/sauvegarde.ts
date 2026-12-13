import { z } from 'zod';
import { cvSchema } from './cv';
import {
  candidatureSchema,
  offreSchema,
  parametreSchema,
  pieceSauvegardeSchema,
  versionCvSchema,
} from './autres';

/** 2 : candidatures enrichies et pièces jointes (Phase 5). Une sauvegarde 1 reste importable. */
export const VERSION_SCHEMA = 2;

/** Enveloppe d'un export complet : toutes les tables. */
export const sauvegardeSchema = z.object({
  app: z.literal('cv-ats'),
  schemaVersion: z.union([z.literal(1), z.literal(VERSION_SCHEMA)]),
  exporteLe: z.iso.datetime(),
  tables: z.object({
    cvs: z.array(cvSchema),
    versions: z.array(versionCvSchema),
    offres: z.array(offreSchema),
    candidatures: z.array(candidatureSchema),
    parametres: z.array(parametreSchema),
    pieces: z.array(pieceSauvegardeSchema).default([]),
  }),
});
