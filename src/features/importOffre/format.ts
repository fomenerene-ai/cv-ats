import lz from 'lz-string';
import { z } from 'zod';

/**
 * Offre reçue de l'extension ou du favori par le lien `#/import-offre/<données>`.
 * Format : [version, titre, entreprise, lieu, description, url], compressé par lz-string.
 * Les données viennent de l'extérieur : tout est revalidé, un lien abîmé donne null.
 */
export const VERSION_FORMAT = 1;

const champ = (max: number) => z.string().max(max);

/** Seuls les liens http(s) bien formés sont gardés : ils deviennent un lien cliquable. */
function estHttp(u: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(u).protocol);
  } catch {
    return false;
  }
}

const ligneSchema = z.tuple([
  z.literal(VERSION_FORMAT),
  champ(200),
  champ(200),
  champ(200),
  champ(50_000).refine((d) => d.trim().length > 0),
  champ(2000).refine((u) => u === '' || estHttp(u)),
]);

export interface OffreRecue {
  titre: string;
  entreprise: string;
  lieu: string;
  description: string;
  url: string;
}

export function decoderOffre(donnees: string): OffreRecue | null {
  try {
    const json = lz.decompressFromEncodedURIComponent(donnees);
    if (!json) return null;
    const r = ligneSchema.safeParse(JSON.parse(json));
    if (!r.success) return null;
    const [, titre, entreprise, lieu, description, url] = r.data;
    return { titre, entreprise, lieu, description, url };
  } catch {
    return null;
  }
}

/** Texte enregistré comme offre : le lieu n'a pas de champ dédié, il ouvre le texte. */
export function texteOffre(o: OffreRecue): string {
  const tete = o.lieu ? `${o.lieu}\n\n` : '';
  return (tete + o.description).slice(0, 50_000);
}
