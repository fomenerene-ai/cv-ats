import type { TFunction } from 'i18next';
import { avecStatut, enregistrerCandidature, marquerEnvoyee } from '../../db/candidatures';
import { db } from '../../db/db';
import type { Candidature, StatutCandidature } from '../../schema';
import { genererPdfCv } from '../pdf/client';
import { nomFichier } from '../pdf/nomFichier';

/**
 * Change le statut d'une candidature. Le premier passage à « Envoyée » fige le CV lié
 * et son PDF exact, après confirmation. Renvoie null si l'utilisateur annule.
 */
export async function changerStatut(
  c: Candidature,
  statut: StatutCandidature,
  t: TFunction,
): Promise<Candidature | null> {
  if (statut !== 'envoyee' || c.pieceId) {
    const suivante = avecStatut(c, statut);
    await enregistrerCandidature(suivante);
    return suivante;
  }
  const cv = c.cvId ? await db.cvs.get(c.cvId) : undefined;
  const question = cv ? t('cand.confirmerEnvoi', { nom: cv.nom }) : t('cand.confirmerEnvoiSansCv');
  if (!window.confirm(question)) return null;
  if (!cv) return marquerEnvoyee(c, null);
  const { octets } = await genererPdfCv(cv);
  return marquerEnvoyee(c, {
    cv,
    octets: new Uint8Array(octets),
    nomFichier: nomFichier(cv, 'pdf'),
  });
}
