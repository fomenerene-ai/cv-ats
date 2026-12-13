import { offreSchema, type Offre } from '../schema';
import { db } from './db';

export async function lireOffre(id: string): Promise<Offre | undefined> {
  return db.offres.get(id);
}

/** Enregistre l'offre après validation Zod. */
export async function enregistrerOffre(offre: Offre): Promise<void> {
  await db.offres.put(offreSchema.parse(offre));
}
