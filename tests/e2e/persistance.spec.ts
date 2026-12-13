import { expect, test } from '@playwright/test';
import { attendreServiceWorker, creerCv } from './outils';

test('les données survivent au rechargement', async ({ page }) => {
  await page.goto('./');
  await creerCv(page, 'CV contrôle de gestion FR');
  await page.getByLabel(/Nom complet/).fill('Ménélik Éloïse Œuvré');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  await page.reload();
  await expect(page.getByLabel(/Nom complet/)).toHaveValue('Ménélik Éloïse Œuvré');
  await page.goto('./');
  await expect(page.getByTestId('cv-ligne')).toHaveCount(1);
  await expect(page.getByTestId('cv-ligne')).toContainText('CV contrôle de gestion FR');
});

test('les données et l’app restent disponibles en mode avion', async ({ page, context }) => {
  await page.goto('./');
  await attendreServiceWorker(page);
  await creerCv(page, 'CV hors ligne');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel(/Nom du CV/)).toHaveValue('CV hors ligne');

  // Navigation et modification hors ligne
  await page.getByLabel(/Nom du CV/).fill('CV modifié sans réseau');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
  await page.goto('./');
  await expect(page.getByText(/Hors ligne/)).toBeVisible();
  await expect(page.getByTestId('cv-ligne')).toContainText('CV modifié sans réseau');
  await context.setOffline(false);
});

test('la sauvegarde part quand on quitte l’écran avant le délai', async ({ page }) => {
  await page.goto('./');
  await creerCv(page, 'Rapide');
  await page.getByLabel(/Nom du CV/).fill('Rapide modifié');
  await page.getByRole('link', { name: /Retour/ }).click();
  await expect(page.getByTestId('cv-ligne')).toContainText('Rapide modifié');
});
