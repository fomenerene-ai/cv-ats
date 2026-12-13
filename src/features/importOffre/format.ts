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

const MAX_DIAGNOSTIC = 8000;
const base = [
  z.literal(VERSION_FORMAT),
  champ(200),
  champ(200),
  champ(200),
  champ(50_000).refine((d) => d.trim().length > 0),
  champ(2000).refine((u) => u === '' || estHttp(u)),
] as const;
/** Le 7e élément, facultatif, est le diagnostic de capture. */
const ligneSchema = z.union([z.tuple([...base]), z.tuple([...base, champ(MAX_DIAGNOSTIC)])]);
const diagnosticSchema = z.tuple([z.literal(VERSION_FORMAT), champ(MAX_DIAGNOSTIC).min(1)]);

export interface OffreRecue {
  titre: string;
  entreprise: string;
  lieu: string;
  description: string;
  url: string;
  diagnostic?: string;
}

function lire(donnees: string): unknown {
  const json = lz.decompressFromEncodedURIComponent(donnees);
  return json ? JSON.parse(json) : null;
}

export function decoderOffre(donnees: string): OffreRecue | null {
  try {
    const r = ligneSchema.safeParse(lire(donnees));
    if (!r.success) return null;
    const [, titre, entreprise, lieu, description, url, diagnostic] = r.data;
    return { titre, entreprise, lieu, description, url, ...(diagnostic ? { diagnostic } : {}) };
  } catch {
    return null;
  }
}

/** Diagnostic seul, envoyé par le favori quand aucune offre n'a été trouvée. */
export function decoderDiagnostic(donnees: string): string | null {
  try {
    const r = diagnosticSchema.safeParse(lire(donnees));
    return r.success ? r.data[1] : null;
  } catch {
    return null;
  }
}

/** Texte enregistré comme offre : le lieu n'a pas de champ dédié, il ouvre le texte. */
export function texteOffre(o: OffreRecue): string {
  const tete = o.lieu ? `${o.lieu}\n\n` : '';
  return (tete + o.description).slice(0, 50_000);
}
