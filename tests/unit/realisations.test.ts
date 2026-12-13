import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { BaseCv, db } from '../../src/db/db';
import {
  ajouterRealisation,
  filtrerRealisations,
  lireEtiquettes,
  modifierRealisation,
  supprimerRealisation,
  toutesEtiquettes,
} from '../../src/db/realisations';
import { exporterTout, importerTout } from '../../src/db/sauvegarde';
import { VERSION_SCHEMA } from '../../src/schema';

const T = new Date('2026-03-01T10:00:00.000Z');

describe('banque de réalisations', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });

  it('garde le texte tel quel et ne duplique pas (casse, accents, espaces)', async () => {
    const a = await ajouterRealisation('Clôtures réduites de 8 à 5 jours', ['Finance'], T);
    expect(a.nouvelle).toBe(true);
    expect(a.realisation.texte).toBe('Clôtures réduites de 8 à 5 jours');
    const b = await ajouterRealisation('  clotures  REDUITES de 8 a 5 jours ', [], T);
    expect(b.nouvelle).toBe(false);
    expect(b.realisation.id).toBe(a.realisation.id);
    expect(await db.realisations.count()).toBe(1);
  });

  it('refuse un texte vide, modifie et supprime', async () => {
    await expect(ajouterRealisation('   ')).rejects.toThrow();
    const { realisation } = await ajouterRealisation('Budget de 12 M€ piloté', [], T);
    await modifierRealisation({ ...realisation, etiquettes: ['budget'] });
    expect((await db.realisations.get(realisation.id))?.etiquettes).toEqual(['budget']);
    await supprimerRealisation(realisation.id);
    expect(await db.realisations.count()).toBe(0);
  });

  it('lit les étiquettes saisies', () => {
    expect(lireEtiquettes(' finance, Excel ; FINANCE,, management ')).toEqual([
      'finance',
      'Excel',
      'management',
    ]);
    expect(lireEtiquettes(Array.from({ length: 15 }, (_, i) => `e${i}`).join(','))).toHaveLength(
      10,
    );
  });

  it('filtre par mots et par étiquette, sans accents ni casse', async () => {
    const r1 = (await ajouterRealisation('Clôtures mensuelles accélérées', ['Finance'], T))
      .realisation;
    const r2 = (await ajouterRealisation('Équipe de 6 personnes encadrée', ['management'], T))
      .realisation;
    const liste = [r1, r2];
    expect(filtrerRealisations(liste, 'clotures', null)).toEqual([r1]);
    expect(filtrerRealisations(liste, 'equipe 6', null)).toEqual([r2]);
    expect(filtrerRealisations(liste, '', 'finance')).toEqual([r1]);
    expect(filtrerRealisations(liste, 'management', null)).toEqual([r2]);
    expect(filtrerRealisations(liste, 'clotures', 'management')).toEqual([]);
    expect(toutesEtiquettes(liste)).toEqual(['Finance', 'management']);
  });

  it('sauvegarde version 3 : aller-retour ; version 2 importable sans banque', async () => {
    await ajouterRealisation('Délais de clôture divisés par deux', ['finance'], T);
    const s = await exporterTout(T);
    expect(s.schemaVersion).toBe(VERSION_SCHEMA);
    expect(s.tables.realisations).toHaveLength(1);
    await importerTout(JSON.stringify(s));
    expect(await exporterTout(T)).toEqual(s);

    const v2 = { ...s, schemaVersion: 2, tables: { ...s.tables } } as Record<string, unknown>;
    delete (v2.tables as Record<string, unknown>).realisations;
    const relue = await importerTout(v2);
    expect(relue.tables.realisations).toEqual([]);
    expect(await db.realisations.count()).toBe(0);
  });
});

describe('migration de la base v3 vers v4', () => {
  it('ajoute la banque et la fiche d’entretien sans rien perdre', async () => {
    const nom = 'migration-v4';
    const ancienne = new Dexie(nom);
    ancienne.version(3).stores({
      cvs: 'id, majLe',
      versions: 'id, cvId, creeLe',
      offres: 'id, creeLe',
      candidatures: 'id, statut, cvId, offreId, majLe, relanceLe',
      parametres: 'cle',
      pieces: 'id, candidatureId',
    });
    await ancienne.open();
    await ancienne.table('parametres').add({ cle: 'langue', valeur: 'fr' });
    await ancienne.table('candidatures').add({
      id: 'k1',
      entreprise: 'Acme',
      poste: 'Analyste',
      statut: 'entretien',
      offreId: null,
      cvId: null,
      historique: [],
      creeLe: T.toISOString(),
      majLe: T.toISOString(),
    });
    ancienne.close();

    const nouvelle = new BaseCv(nom);
    await nouvelle.open();
    expect(await nouvelle.parametres.get('langue')).toEqual({ cle: 'langue', valeur: 'fr' });
    expect(await nouvelle.realisations.count()).toBe(0);
    expect(await nouvelle.candidatures.get('k1')).toMatchObject({
      poste: 'Analyste',
      entretien: '',
    });
    nouvelle.close();
    await Dexie.delete(nom);
  });
});
