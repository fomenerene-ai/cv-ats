import Dexie, { type EntityTable } from 'dexie';
import type { Candidature, Cv, Offre, Parametre, VersionCv } from '../schema';

export class BaseCv extends Dexie {
  cvs!: EntityTable<Cv, 'id'>;
  versions!: EntityTable<VersionCv, 'id'>;
  offres!: EntityTable<Offre, 'id'>;
  candidatures!: EntityTable<Candidature, 'id'>;
  parametres!: EntityTable<Parametre, 'cle'>;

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
  }
}

export const db = new BaseCv();

export const NOMS_TABLES = ['cvs', 'versions', 'offres', 'candidatures', 'parametres'] as const;
