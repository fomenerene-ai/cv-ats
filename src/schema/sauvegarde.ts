import { z } from 'zod';
import { cvSchema } from './cv';
import { candidatureSchema, offreSchema, parametreSchema, versionCvSchema } from './autres';

export const VERSION_SCHEMA = 1;

/** Enveloppe d'un export complet : toutes les tables. */
export const sauvegardeSchema = z.object({
  app: z.literal('cv-ats'),
  schemaVersion: z.literal(VERSION_SCHEMA),
  exporteLe: z.iso.datetime(),
  tables: z.object({
    cvs: z.array(cvSchema),
    versions: z.array(versionCvSchema),
    offres: z.array(offreSchema),
    candidatures: z.array(candidatureSchema),
    parametres: z.array(parametreSchema),
  }),
});
