import { readFile, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { accepterDialogues, creerCv } from './outils';

test('transfert chiffré : export, mauvais mot de passe sans effet, restauration', async ({
  page,
  browser,
}, info) => {
  // Téléphone : le fichier part par le menu de partage, simulé ici pour en lire le contenu.
  await page.addInitScript(() => {
    const w = window as unknown as { __partage?: string };
    navigator.canShare = () => true;
    navigator.share = async (d?: ShareData) => {
      w.__partage = await d?.files?.[0]?.text();
    };
  });
  await page.goto('./');
  await creerCv(page, 'CV à transférer');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
  await page.goto('./#/parametres');

  const creer = page.getByRole('button', { name: 'Créer le fichier chiffré' });
  await page.getByLabel('Mot de passe', { exact: true }).fill('court');
  await expect(creer).toBeDisabled();
  await page.getByLabel('Mot de passe', { exact: true }).fill('cheval-agrafe');
  await page.getByLabel('Confirmer le mot de passe').fill('cheval-agrafx');
  await expect(page.getByText('Les deux mots de passe diffèrent.')).toBeVisible();
  await expect(creer).toBeDisabled();
  await page.getByLabel('Confirmer le mot de passe').fill('cheval-agrafe');
  const chemin = info.outputPath('transfert.json');
  if (info.project.name === 'mobile-390') {
    await creer.click();
    await expect(page.getByText('Fichier chiffré créé.')).toBeVisible();
    await writeFile(
      chemin,
      await page.evaluate(() => (window as unknown as { __partage: string }).__partage),
    );
  } else {
    const [telechargement] = await Promise.all([page.waitForEvent('download'), creer.click()]);
    await expect(page.getByText('Fichier chiffré créé.')).toBeVisible();
    await telechargement.saveAs(chemin);
  }
  const contenu = await readFile(chemin, 'utf8');
  expect(contenu).not.toContain('CV à transférer');
  expect(JSON.parse(contenu)).toMatchObject({ app: 'cv-ats', chiffre: 1 });

  // Autre appareil : navigateur neuf, aucune donnée.
  const contexte = await browser.newContext();
  const autre = await contexte.newPage();
  accepterDialogues(autre);
  await autre.goto('./#/parametres');
  await autre.getByLabel('Importer un fichier JSON').setInputFiles(chemin);
  await autre.locator('#import-mdp').fill('pas-le-bon');
  await autre.getByRole('button', { name: 'Déchiffrer et importer' }).click();
  await expect(autre.getByText(/Mot de passe incorrect/)).toBeVisible();
  await autre.getByRole('link', { name: 'Mes CV' }).click();
  await expect(autre.getByTestId('cv-ligne')).toHaveCount(0);

  await autre.goto('./#/parametres');
  await autre.getByLabel('Importer un fichier JSON').setInputFiles(chemin);
  await autre.locator('#import-mdp').fill('cheval-agrafe');
  await autre.getByRole('button', { name: 'Déchiffrer et importer' }).click();
  await expect(autre.getByText(/Import réussi : 1 CV/)).toBeVisible();
  await autre.getByRole('link', { name: 'Mes CV' }).click();
  await expect(autre.getByTestId('cv-ligne')).toHaveText(/CV à transférer/);
  await contexte.close();
});
