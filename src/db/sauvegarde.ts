import { sauvegardeSchema, VERSION_SCHEMA, type Sauvegarde } from '../schema';
import { db } from './db';
import { depuisBase64, enBase64 } from './base64';
import { chiffrer } from './chiffrement';

/** Paramètres secrets (clé API) : jamais exportés, jamais remplacés par un import. */
export const PREFIXE_SECRET = 'secret.';
const estSecret = (cle: string) => cle.startsWith(PREFIXE_SECRET);

/** Lit toutes les tables et produit une sauvegarde complète, validée par Zod. */
export async function exporterTout(maintenant = new Date()): Promise<Sauvegarde> {
  return db.transaction(
    'r',
    [db.cvs, db.versions, db.offres, db.candidatures, db.parametres, db.pieces, db.realisations],
    async () =>
      sauvegardeSchema.parse({
        app: 'cv-ats',
        schemaVersion: VERSION_SCHEMA,
        exporteLe: maintenant.toISOString(),
        tables: {
          cvs: await db.cvs.orderBy('id').toArray(),
          versions: await db.versions.orderBy('id').toArray(),
          offres: await db.offres.orderBy('id').toArray(),
          candidatures: await db.candidatures.orderBy('id').toArray(),
          parametres: (await db.parametres.orderBy('cle').toArray()).filter(
            (p) => !estSecret(p.cle),
          ),
          pieces: (await db.pieces.orderBy('id').toArray()).map(({ octets, ...p }) => ({
            ...p,
            donnees: enBase64(octets),
          })),
          realisations: await db.realisations.orderBy('id').toArray(),
        },
      }),
  );
}

export class ErreurImport extends Error {}

function lireJson(texte: string): unknown {
  try {
    return JSON.parse(texte);
  } catch {
    throw new ErreurImport('JSON illisible');
  }
}

/**
 * Remplace toutes les données par la sauvegarde.
 * Validation complète avant toute écriture ; écriture dans une transaction unique :
 * en cas d'échec, l'état précédent reste intact.
 */
export async function importerTout(source: string | unknown): Promise<Sauvegarde> {
  const brut = typeof source === 'string' ? lireJson(source) : source;
  const res = sauvegardeSchema.safeParse(brut);
  if (!res.success) {
    const premier = res.error.issues[0];
    throw new ErreurImport(
      premier ? `${premier.path.join('.') || 'racine'} : ${premier.message}` : 'format inconnu',
    );
  }
  const { tables } = res.data;
  await db.transaction(
    'rw',
    [db.cvs, db.versions, db.offres, db.candidatures, db.parametres, db.pieces, db.realisations],
    async () => {
      await Promise.all([
        db.cvs.clear(),
        db.versions.clear(),
        db.offres.clear(),
        db.candidatures.clear(),
        db.pieces.clear(),
        db.realisations.clear(),
        // Les secrets de l'appareil restent : un fichier importé ne les remplace pas.
        db.parametres.filter((p) => !estSecret(p.cle)).delete(),
      ]);
      await db.cvs.bulkAdd(tables.cvs);
      await db.versions.bulkAdd(tables.versions);
      await db.offres.bulkAdd(tables.offres);
      await db.candidatures.bulkAdd(tables.candidatures);
      await db.parametres.bulkAdd(tables.parametres.filter((p) => !estSecret(p.cle)));
      await db.pieces.bulkAdd(
        tables.pieces.map(({ donnees, ...p }) => ({ ...p, octets: depuisBase64(donnees) })),
      );
      await db.realisations.bulkAdd(tables.realisations);
    },
  );
  return res.data;
}

export function nomFichierSauvegarde(maintenant = new Date()): string {
  return `cv-ats-sauvegarde-${maintenant.toISOString().slice(0, 10)}.json`;
}

/** Déclenche le téléchargement du fichier de sauvegarde. */
export async function telechargerSauvegarde(): Promise<void> {
  const donnees = await exporterTout();
  const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomFichierSauvegarde();
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Fichier de transfert : la sauvegarde complète, chiffrée par le mot de passe. */
export async function fichierChiffre(motDePasse: string, maintenant = new Date()): Promise<File> {
  const enveloppe = await chiffrer(JSON.stringify(await exporterTout(maintenant)), motDePasse);
  return new File(
    [JSON.stringify(enveloppe)],
    `cv-ats-transfert-${maintenant.toISOString().slice(0, 10)}.json`,
    { type: 'application/json' },
  );
}
