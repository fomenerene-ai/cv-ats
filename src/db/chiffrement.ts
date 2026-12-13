import { z } from 'zod';
import { depuisBase64, enBase64 } from './base64';

/**
 * Sauvegarde chiffrée pour passer d'un appareil à l'autre.
 * AES-GCM 256 bits, clé tirée du mot de passe par PBKDF2-HMAC-SHA256 (600 000 itérations,
 * recommandation OWASP). Web Crypto du navigateur : aucune bibliothèque, rien n'est envoyé.
 * Le mot de passe n'est jamais stocké.
 */
export const ITERATIONS = 600_000;
export const LONGUEUR_MIN = 8;

export const enveloppeSchema = z.object({
  app: z.literal('cv-ats'),
  chiffre: z.literal(1),
  kdf: z.object({
    nom: z.literal('PBKDF2-SHA256'),
    iterations: z.number().int().min(100_000).max(10_000_000),
    sel: z.string().min(1),
  }),
  iv: z.string().min(1),
  donnees: z.string().min(1),
});
export type Enveloppe = z.infer<typeof enveloppeSchema>;

export class ErreurMotDePasse extends Error {}

async function cle(motDePasse: string, sel: Uint8Array, iterations: number, usage: KeyUsage) {
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(motDePasse),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sel as BufferSource, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  );
}

export async function chiffrer(
  texte: string,
  motDePasse: string,
  iterations = ITERATIONS,
): Promise<Enveloppe> {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await cle(motDePasse, sel, iterations, 'encrypt');
  const chiffre = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    k,
    new TextEncoder().encode(texte),
  );
  return {
    app: 'cv-ats',
    chiffre: 1,
    kdf: { nom: 'PBKDF2-SHA256', iterations, sel: enBase64(sel) },
    iv: enBase64(iv),
    donnees: enBase64(new Uint8Array(chiffre)),
  };
}

/** Rend le texte d'origine. Mauvais mot de passe ou fichier modifié : ErreurMotDePasse. */
export async function dechiffrer(e: Enveloppe, motDePasse: string): Promise<string> {
  const k = await cle(motDePasse, depuisBase64(e.kdf.sel), e.kdf.iterations, 'decrypt');
  try {
    const clair = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: depuisBase64(e.iv) as BufferSource },
      k,
      depuisBase64(e.donnees) as BufferSource,
    );
    return new TextDecoder().decode(clair);
  } catch {
    throw new ErreurMotDePasse('mot de passe incorrect ou fichier modifié');
  }
}

/** Fichier lu : enveloppe chiffrée, ou null pour une sauvegarde en clair (ou illisible). */
export function lireEnveloppe(brut: unknown): Enveloppe | null {
  const r = enveloppeSchema.safeParse(brut);
  return r.success ? r.data : null;
}
