import { expect, it } from 'vitest';
import { creerCv } from '../../src/schema';
import { db } from '../../src/db/db';
import { classerCv, classementCv } from '../../src/db/classement';
import { supprimerCv } from '../../src/db/cvs';
import { exporterTout, importerTout } from '../../src/db/sauvegarde';

it('classement réversible, sauvegardé sans toucher au CV et supprimé avec lui', async () => {
  const cv = creerCv('Budget', 'fr');
  await db.cvs.add(cv);
  await classerCv(cv.id, 'favori', true);
  await classerCv(cv.id, 'archive', true);
  const copie = await exporterTout();
  await classerCv(cv.id, 'archive', false);
  expect((await classementCv()).archives.has(cv.id)).toBe(false);
  await importerTout(copie);
  const { favoris, archives } = await classementCv();
  expect(favoris.has(cv.id) && archives.has(cv.id)).toBe(true);
  expect(await db.cvs.get(cv.id)).toEqual(cv);
  await supprimerCv(cv.id);
  expect(await classementCv()).toEqual({ favoris: new Set(), archives: new Set() });
});
