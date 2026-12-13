import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { accepterDialogues, creerCv } from './outils';

async function exporter(page: import('@playwright/test').Page) {
  await page.goto('./#/parametres');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exporter en JSON/ }).click(),
  ]);
  expect(dl.suggestedFilename()).toMatch(/^cv-ats-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/);
  const chemin = await dl.path();
  return { chemin, json: JSON.parse(await readFile(chemin, 'utf8')) };
}

test('export puis import redonne exactement le même état', async ({ page }) => {
  accepterDialogues(page);
  await page.goto('./');
  await creerCv(page, 'CV un');
  await page.getByLabel('Titre du poste visé').fill('Contrôleur de gestion');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
  await page.goto('./');
  await creerCv(page, 'CV deux');
  await page.goto('./');

  const avant = await exporter(page);
  expect(avant.json.tables.cvs).toHaveLength(2);

  // Tout supprimer
  await page.goto('./');
  for (let i = 0; i < 2; i++) {
    await page.getByTestId('cv-ligne').first().getByText('Actions').click();
    await page.getByRole('button', { name: 'Supprimer' }).click();
  }
  await expect(page.getByTestId('cv-ligne')).toHaveCount(0);

  // Réimporter
  await page.goto('./#/parametres');
  await page.getByLabel(/Importer un fichier JSON/).setInputFiles(avant.chemin);
  await expect(page.getByText(/Import réussi : 2 CV/)).toBeVisible();

  const apres = await exporter(page);
  expect(apres.json.tables).toEqual(avant.json.tables);

  await page.goto('./');
  await expect(page.getByTestId('cv-ligne')).toHaveCount(2);
});

test('un fichier invalide est refusé sans perte', async ({ page }) => {
  accepterDialogues(page);
  await page.goto('./');
  await creerCv(page, 'À garder');
  await page.goto('./#/parametres');
  await page.getByLabel(/Importer un fichier JSON/).setInputFiles({
    name: 'faux.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"app":"autre"}'),
  });
  await expect(page.getByText(/Fichier refusé/)).toBeVisible();
  await page.goto('./');
  await expect(page.getByTestId('cv-ligne')).toContainText('À garder');
});
