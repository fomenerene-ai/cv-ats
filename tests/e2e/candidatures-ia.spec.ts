import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { creerCv } from './outils';
import { activerIa, simulerApi, type AppelSimule } from './outilsIa';

const LETTRE =
  'Madame, Monsieur,\n\nContrôleuse de gestion, je souhaite rejoindre Acme Industrie.\n\nAvec 15 ans de pratique, j’ai réduit la clôture de 8 à 5 jours.\n\nJe vous prie d’agréer mes salutations distinguées.';

function repondre(a: AppelSimule) {
  if (a.system.includes('lettres de motivation'))
    return { lettre: LETTRE, remarques: ['Exigence SAP absente du CV.'] };
  if (a.system.includes('emails de candidature'))
    return {
      objet: 'Candidature : Contrôleur de gestion',
      corps: 'Madame, Monsieur,\n\nVeuillez trouver mon CV ci-joint.',
      remarques: [],
    };
  if (a.system.includes('profils LinkedIn'))
    return {
      titre: 'Contrôleuse de gestion | Clôtures | Power BI',
      infos: 'Je pilote les clôtures mensuelles.',
      remarques: [],
    };
  return {};
}

async function preparer(page: Page) {
  const appels = await simulerApi(page, repondre);
  await activerIa(page);
  await page.goto('./');
  await creerCv(page, 'CV ia');
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await page.getByLabel('Titre du poste visé').fill('Contrôleuse de gestion');
  await page.getByLabel('Ville').fill('Lyon');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
  return appels;
}

async function consentir(page: Page) {
  const b = page.getByRole('button', { name: /J'ai compris/ });
  if (await b.isVisible().catch(() => false)) await b.click();
}

test('lettre et email par l’IA : avant et après, chiffre inventé remplacé, exports', async ({
  page,
}) => {
  const appels = await preparer(page);
  await page.goto('./#/candidatures/nouvelle');
  await page
    .getByLabel("Texte de l'offre")
    .fill('Contrôleur de gestion\nEntreprise : Acme Industrie\nSAP exigé.');
  await page.getByRole('button', { name: 'Créer la candidature' }).click();

  await page.getByRole('button', { name: 'Rédiger la lettre' }).click();
  await consentir(page);
  const d = page.getByRole('dialog');
  await expect(d.getByTestId('suggestion-apres')).toContainText('[X] ans');
  await expect(d.getByTestId('alerte-x')).toContainText('15');
  await expect(d.getByTestId('suggestion-notes')).toContainText('SAP');
  // Rien n'est appliqué tant que l'utilisateur ne valide pas.
  await expect(page.getByLabel('Lettre de motivation')).toHaveValue('');
  await d.getByRole('button', { name: 'Appliquer' }).click();
  await expect(page.getByLabel('Lettre de motivation')).toHaveValue(/\[X\] ans/);

  const lettre = appels.find((a) => a.system.includes('lettres de motivation'));
  expect(lettre?.message).toContain('SAP exigé');
  expect(lettre?.message).not.toContain('Camille Durand');
  expect(lettre?.system).toContain("N'invente rien");

  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Lettre en PDF' }).click(),
  ]);
  expect(pdf.suggestedFilename()).toBe('Camille_Durand_Lettre_Acme_Industrie.pdf');
  expect((await readFile(await pdf.path())).subarray(0, 5).toString()).toBe('%PDF-');
  const [docx] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Lettre en Word (.docx)' }).click(),
  ]);
  expect(docx.suggestedFilename()).toBe('Camille_Durand_Lettre_Acme_Industrie.docx');

  await page.getByRole('button', { name: "Rédiger l'email" }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Appliquer' }).click();
  await expect(page.getByLabel('Email de candidature')).toHaveValue(
    /^Objet : Candidature : Contrôleur de gestion[\s\S]*Camille Durand$/,
  );
});

test('profil LinkedIn depuis l’éditeur : à copier, compteur de caractères', async ({ page }) => {
  await preparer(page);
  await page.getByRole('button', { name: 'Profil LinkedIn' }).click();
  await consentir(page);
  const d = page.getByRole('dialog');
  await expect(d.getByTestId('suggestion-apres').first()).toContainText('Power BI');
  await expect(d.getByText(/\/ 220 caractères/)).toBeVisible();
  await expect(d.getByText(/\/ 2600 caractères/)).toBeVisible();
});

test('sans clé : fonctions IA grisées, lettre saisissable à la main', async ({ page }) => {
  const appels: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('anthropic.com')) appels.push(r.url());
  });
  await page.goto('./');
  await creerCv(page, 'CV sans cle');
  await page.goto('./#/candidatures/nouvelle');
  await page.getByLabel('Poste').fill('Analyste');
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await expect(page.getByRole('button', { name: 'Rédiger la lettre' })).toBeDisabled();
  await expect(
    page.getByRole('region', { name: 'Lettre et email' }).getByTestId('ia-indisponible'),
  ).toBeVisible();
  await page.getByLabel('Lettre de motivation').fill('Madame, Monsieur,');
  await expect(page.getByRole('button', { name: 'Lettre en PDF' })).toBeEnabled();
  expect(appels).toEqual([]);
});
