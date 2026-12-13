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
  }
}

export const db = new BaseCv();

export const NOMS_TABLES = ['cvs', 'versions', 'offres', 'candidatures', 'parametres'] as const;
