import { z } from 'zod';
import controleGestion from './controle-gestion.json';
import finance from './finance.json';
import audit from './audit.json';
import comptabilite from './comptabilite.json';
import analyseDonnees from './analyse-donnees.json';

const metierSchema = z.object({
  id: z.string(),
  libelle: z.object({ fr: z.string(), en: z.string() }),
  competences: z.object({ fr: z.array(z.string()), en: z.array(z.string()) }),
});

export type Metier = z.infer<typeof metierSchema>;

/** Bibliothèque locale, validée au chargement. */
export const METIERS: Metier[] = [
  controleGestion,
  finance,
  audit,
  comptabilite,
  analyseDonnees,
].map((m) => metierSchema.parse(m));
