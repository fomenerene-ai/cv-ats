import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { accepterDialogues, creerCv } from './outils';

const OFFRE = `Contrôleur de gestion H/F
Entreprise : Acme Industrie
Lien : https://emplois.exemple.fr/offres/42
Missions : budget, reporting mensuel, clôtures.`;

async function cvPret(page: Page, nom: string) {
  await page.goto('./');
  await creerCv(page, nom);
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await page.getByLabel('Titre du poste visé').fill('Contrôleuse de gestion');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
}

test('candidature créée en moins d’une minute depuis une offre collée', async ({ page }) => {
  await cvPret(page, 'CV contrôle');
  const debut = Date.now();
  await page.getByRole('link', { name: 'Candidatures' }).click();
  await page.getByRole('link', { name: 'Nouvelle candidature' }).click();
  await page.getByLabel("Texte de l'offre").fill(OFFRE);
  await expect(page.getByLabel('Poste')).toHaveValue('Contrôleur de gestion H/F');
  await expect(page.getByLabel('Entreprise')).toHaveValue('Acme Industrie');
  await expect(page.getByLabel("Lien de l'offre")).toHaveValue(
    'https://emplois.exemple.fr/offres/42',
  );
  await expect(page.getByLabel('CV utilisé')).toHaveValue(/.+/);
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await expect(
    page.getByRole('heading', { name: 'Contrôleur de gestion H/F, Acme Industrie' }),
  ).toBeVisible();
  expect(Date.now() - debut).toBeLessThan(60_000);

  await page.getByRole('link', { name: 'Retour aux candidatures' }).click();
  await expect(page.getByRole('link', { name: /Contrôleur de gestion H\/F/ })).toBeVisible();
});

test('la fiche retrouve le PDF exact envoyé, même après modification du CV', async ({ page }) => {
  accepterDialogues(page);
  await cvPret(page, 'CV envoi');
  const urlCv = page.url();
  await page.goto('./#/candidatures/nouvelle');
  await page.getByLabel("Texte de l'offre").fill(OFFRE);
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await page.getByRole('button', { name: 'Marquer comme envoyée' }).click();
  await expect(page.getByTestId('piece-envoyee')).toBeVisible();
  await expect(page.getByLabel('Statut')).toHaveValue('envoyee');
  await expect(page.getByLabel('Relance prévue le')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  const urlFiche = page.url();

  const telecharger = async () => {
    const [d] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Télécharger le PDF envoyé' }).click(),
    ]);
    return { nom: d.suggestedFilename(), octets: await readFile(await d.path()) };
  };
  const avant = await telecharger();
  expect(avant.nom).toBe('Camille_Durand_CV_Controleuse_de_gestion.pdf');
  expect(avant.octets.subarray(0, 5).toString()).toBe('%PDF-');

  // Le CV évolue après l'envoi.
  await page.goto(urlCv);
  await page.getByLabel('Titre du poste visé').fill('Responsable du contrôle de gestion');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  await page.goto(urlFiche);
  const apres = await telecharger();
  expect(apres.nom).toBe(avant.nom);
  expect(apres.octets.equals(avant.octets)).toBe(true);
  await expect(page.getByLabel('CV utilisé')).toBeDisabled();
});
