import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import mammoth from 'mammoth';
import { creerCv } from './outils';

test('exports Word et texte brut : même contenu, noms de fichiers normalisés', async ({ page }) => {
  await page.goto('./');
  await creerCv(page, 'Export');
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await page.getByLabel('Titre du poste visé').fill('Contrôleuse de gestion');
  await page.getByLabel('E-mail').fill('camille@exemple.fr');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  await page.getByText('Autres formats').click();
  const [docx] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Word (.docx)' }).click(),
  ]);
  expect(docx.suggestedFilename()).toBe('Camille_Durand_CV_Controleuse_de_gestion.docx');
  const texteDocx = (await mammoth.extractRawText({ path: await docx.path() })).value;
  expect(texteDocx).toContain('Camille Durand');
  expect(texteDocx).toContain('camille@exemple.fr');

  await page.getByText('Autres formats').click();
  const [txt] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Texte brut (.txt)' }).click(),
  ]);
  expect(txt.suggestedFilename()).toBe('Camille_Durand_CV_Controleuse_de_gestion.txt');
  const brut = await readFile(await txt.path(), 'utf8');
  expect(brut.split('\n').slice(0, 3)).toEqual([
    'Camille Durand',
    'Contrôleuse de gestion',
    'camille@exemple.fr',
  ]);
});
