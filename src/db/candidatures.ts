import { modifierAgenda } from './agenda';
import {
  candidatureSchema,
  nouvelId,
  offreSchema,
  pieceSchema,
  versionCvSchema,
  type Candidature,
  type Cv,
  type StatutCandidature,
} from '../schema';
import { db } from './db';

/** Délai de relance proposé après l'envoi, en jours. */
export const RELANCE_JOURS = 7;

export function ajouterJours(iso: string, jours: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

export interface NouvelleCandidature {
  entreprise: string;
  poste: string;
  url: string;
  texteOffre: string;
  cvId: string | null;
}

/** Crée l'offre et la candidature « À postuler » dans une seule transaction. */
export async function creerCandidature(
  n: NouvelleCandidature,
  maintenant = new Date(),
): Promise<Candidature> {
  const le = maintenant.toISOString();
  const offre = n.texteOffre.trim()
    ? offreSchema.parse({
        id: nouvelId('o'),
        titre: n.poste.trim(),
        entreprise: n.entreprise.trim(),
        url: n.url.trim(),
        texte: n.texteOffre,
        creeLe: le,
      })
    : null;
  const c = candidatureSchema.parse({
    id: nouvelId('k'),
    entreprise: n.entreprise.trim(),
    poste: n.poste.trim(),
    statut: 'a_postuler',
    offreId: offre?.id ?? null,
    cvId: n.cvId,
    url: n.url.trim(),
    historique: [{ statut: 'a_postuler', le }],
    creeLe: le,
    majLe: le,
  });
  await db.transaction('rw', [db.offres, db.candidatures], async () => {
    if (offre) await db.offres.add(offre);
    await db.candidatures.add(c);
  });
  return c;
}

export async function enregistrerCandidature(c: Candidature, maintenant = new Date()) {
  await db.candidatures.put(candidatureSchema.parse({ ...c, majLe: maintenant.toISOString() }));
}

/** Change le statut et l'inscrit dans l'historique (sans figer de PDF). */
export function avecStatut(
  c: Candidature,
  statut: StatutCandidature,
  maintenant = new Date(),
): Candidature {
  if (c.statut === statut) return c;
  const le = maintenant.toISOString();
  return { ...c, statut, historique: [...c.historique, { statut, le }], majLe: le };
}

export interface Envoi {
  cv: Cv;
  octets: Uint8Array<ArrayBuffer>;
  nomFichier: string;
}

/**
 * Passe la candidature à « Envoyée » : fige une copie du CV et le PDF exact,
 * date l'envoi et propose une relance. Tout ou rien, dans une transaction.
 */
export async function marquerEnvoyee(
  c: Candidature,
  envoi: Envoi | null,
  maintenant = new Date(),
): Promise<Candidature> {
  const le = maintenant.toISOString();
  let suivante: Candidature = {
    ...avecStatut(c, 'envoyee', maintenant),
    envoyeeLe: c.envoyeeLe ?? le,
    relanceLe: c.relanceLe ?? ajouterJours(le, RELANCE_JOURS),
  };
  await db.transaction('rw', [db.candidatures, db.versions, db.pieces], async () => {
    if (envoi && !c.pieceId) {
      const version = versionCvSchema.parse({
        id: nouvelId('v'),
        cvId: envoi.cv.id,
        libelle: [c.poste, c.entreprise].filter(Boolean).join(', ').slice(0, 200),
        cv: envoi.cv,
        creeLe: le,
      });
      const piece = pieceSchema.parse({
        id: nouvelId('p'),
        candidatureId: c.id,
        nomFichier: envoi.nomFichier,
        type: 'application/pdf',
        octets: envoi.octets,
        creeLe: le,
      });
      await db.versions.add(version);
      await db.pieces.add(piece);
      suivante = { ...suivante, versionId: version.id, pieceId: piece.id };
    }
    await db.candidatures.put(candidatureSchema.parse(suivante));
  });
  return suivante;
}

/** Supprime la candidature, son PDF et sa copie figée. L'offre reste (elle peut servir ailleurs). */
export async function supprimerCandidature(c: Candidature) {
  await db.transaction('rw', [db.candidatures, db.versions, db.pieces, db.parametres], async () => {
    await db.pieces.where('candidatureId').equals(c.id).delete();
    if (c.versionId) await db.versions.delete(c.versionId);
    await modifierAgenda(c.id, null);
    await db.candidatures.delete(c.id);
  });
}
