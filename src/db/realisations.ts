import { nouvelId, realisationSchema, type Realisation } from '../schema';
import { db } from './db';

/** Comparaison sans casse ni accents. */
const cle = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Étiquettes saisies « finance, Excel ; budget » : nettoyées, sans doublon, 10 au plus. */
export function lireEtiquettes(saisie: string): string[] {
  const vues = new Set<string>();
  const res: string[] = [];
  for (const brute of saisie.split(/[,;]/)) {
    const e = brute.trim().slice(0, 40);
    if (e && !vues.has(cle(e))) {
      vues.add(cle(e));
      res.push(e);
    }
  }
  return res.slice(0, 10);
}

/**
 * Ajoute une réalisation telle que saisie : aucun texte n'est réécrit.
 * Un texte déjà présent (casse et accents ignorés) n'est pas dupliqué.
 */
export async function ajouterRealisation(
  texte: string,
  etiquettes: string[] = [],
  maintenant = new Date(),
): Promise<{ realisation: Realisation; nouvelle: boolean }> {
  const existante = (await db.realisations.toArray()).find((r) => cle(r.texte) === cle(texte));
  if (existante) return { realisation: existante, nouvelle: false };
  const realisation = realisationSchema.parse({
    id: nouvelId('r'),
    texte,
    etiquettes,
    creeLe: maintenant.toISOString(),
  });
  await db.realisations.add(realisation);
  return { realisation, nouvelle: true };
}

export async function modifierRealisation(r: Realisation): Promise<void> {
  await db.realisations.put(realisationSchema.parse(r));
}

export async function supprimerRealisation(id: string): Promise<void> {
  await db.realisations.delete(id);
}

/** Filtre par mots (tous présents, dans le texte ou les étiquettes) et par étiquette. */
export function filtrerRealisations(
  liste: Realisation[],
  recherche: string,
  etiquette: string | null,
): Realisation[] {
  const mots = cle(recherche).split(' ').filter(Boolean);
  return liste.filter((r) => {
    if (etiquette && !r.etiquettes.some((e) => cle(e) === cle(etiquette))) return false;
    const foin = cle([r.texte, ...r.etiquettes].join(' '));
    return mots.every((m) => foin.includes(m));
  });
}

/** Étiquettes distinctes, triées, pour les filtres. */
export function toutesEtiquettes(liste: Realisation[]): string[] {
  const parCle = new Map<string, string>();
  for (const r of liste)
    for (const e of r.etiquettes) if (!parCle.has(cle(e))) parCle.set(cle(e), e);
  return [...parCle.values()].sort((a, b) => a.localeCompare(b, 'fr'));
}
