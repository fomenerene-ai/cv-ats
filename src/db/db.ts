import Dexie, { type EntityTable } from 'dexie';
import { candidatureSchema } from '../schema/autres';
import type { Candidature, Cv, Offre, Parametre, Piece, Realisation, VersionCv } from '../schema';

export class BaseCv extends Dexie {
  cvs!: EntityTable<Cv, 'id'>;
  versions!: EntityTable<VersionCv, 'id'>;
  offres!: EntityTable<Offre, 'id'>;
  candidatures!: EntityTable<Candidature, 'id'>;
  parametres!: EntityTable<Parametre, 'cle'>;
  pieces!: EntityTable<Piece, 'id'>;
  realisations!: EntityTable<Realisation, 'id'>;

  constructor(nom = 'cv-ats') {
    super(nom);
    this.version(1).stores({
      cvs: 'id, majLe',
      versions: 'id, cvId, creeLe',
      offres: 'id, creeLe',
      candidatures: 'id, statut, cvId, offreId, majLe',
      parametres: 'cle',
    });
    // v2 : ajout de format.unePage (Phase 1).
    this.version(2).upgrade(async (tx) => {
      await tx
        .table('cvs')
        .toCollection()
        .modify((cv: { format: { unePage?: boolean } }) => {
          cv.format.unePage ??= true;
        });
      await tx
        .table('versions')
        .toCollection()
        .modify((v: { cv: { format: { unePage?: boolean } } }) => {
          v.cv.format.unePage ??= true;
        });
    });
    // v3 (Phase 5) : candidatures enrichies, index de relance, table des pièces jointes.
    this.version(3)
      .stores({
        candidatures: 'id, statut, cvId, offreId, majLe, relanceLe',
        pieces: 'id, candidatureId',
      })
      .upgrade(async (tx) => {
        await tx
          .table('candidatures')
          .toCollection()
          .modify((c: Record<string, unknown>) => {
            const res = candidatureSchema.safeParse(c);
            if (res.success) Object.assign(c, res.data);
          });
      });
    // v4 (Phase 7) : banque de réalisations, index multiple sur les étiquettes ;
    // candidatures complétées (fiche d'entretien vide).
    this.version(4)
      .stores({ realisations: 'id, creeLe, *etiquettes' })
      .upgrade(async (tx) => {
        await tx
          .table('candidatures')
          .toCollection()
          .modify((c: Record<string, unknown>) => {
            const res = candidatureSchema.safeParse(c);
            if (res.success) Object.assign(c, res.data);
          });
      });
  }
}

export const db = new BaseCv();

export const NOMS_TABLES = [
  'cvs',
  'versions',
  'offres',
  'candidatures',
  'parametres',
  'pieces',
  'realisations',
] as const;
