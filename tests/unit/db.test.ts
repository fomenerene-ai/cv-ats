import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/db/db';
import { creerEtEnregistrerCv, enregistrerCv, supprimerCv } from '../../src/db/cvs';
import { ecrireParametre, lireParametre } from '../../src/db/parametres';
import type { Cv } from '../../src/schema';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('base Dexie', () => {
  it('crée, relit et supprime un CV', async () => {
    const cv = await creerEtEnregistrerCv('Mon CV', 'fr');
    expect(await db.cvs.get(cv.id)).toEqual(cv);
    await supprimerCv(cv.id);
    expect(await db.cvs.get(cv.id)).toBeUndefined();
  });

  it('refuse d’enregistrer un CV invalide', async () => {
    const cv = await creerEtEnregistrerCv('Mon CV', 'fr');
    const casse = { ...cv, format: { ...cv.format, taillePolice: 8 } } as Cv;
    await expect(enregistrerCv(casse)).rejects.toThrow();
    expect((await db.cvs.get(cv.id))?.format.taillePolice).toBe(10.5);
  });

  it('stocke les paramètres en JSON', async () => {
    await ecrireParametre('langueInterface', 'en');
    expect(await lireParametre('langueInterface')).toBe('en');
  });
});
