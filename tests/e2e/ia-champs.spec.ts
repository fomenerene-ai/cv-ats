import { expect, test, type Page } from '@playwright/test';
import { creerCv } from './outils';
import { activerIa, simulerApi } from './outilsIa';

const PUCE = 'Réduction des délais de clôture de 8 à 5 jours';

function experience(page: Page) {
  return page
    .getByTestId('section')
    .filter({ has: page.getByRole('button', { name: /^Expérience professionnelle/ }) });
}

async function preparerCv(page: Page) {
  await page.goto('./');
  await creerCv(page, 'CV IA');
  const s = experience(page);
  await s.getByRole('button', { name: /^Expérience professionnelle/ }).click();
  await s.getByRole('button', { name: 'Ajouter une expérience' }).click();
  await s.getByLabel('Intitulé du poste').fill('Contrôleur de gestion');
  await s.getByLabel('Puce 1', { exact: true }).fill(PUCE);
  return s;
}

test('sans clé, les fonctions IA sont grisées avec une explication', async ({ page }) => {
  const s = await preparerCv(page);
  const bouton = s.getByTestId('bouton-ia').first();
  await expect(bouton).toBeDisabled();
  await expect(s.getByTestId('ia-indisponible').first()).toContainText('clé');
  await expect(s.getByTestId('ia-indisponible').first().getByRole('link')).toHaveAttribute(
    'href',
    '#/parametres',
  );
});

test('suggestion avant/après, nombre inventé remplacé, rien sans Appliquer', async ({ page }) => {
  const appels = await simulerApi(page, () => ({
    elements: ['Réduit les délais de clôture de 8 à 5 jours, soit 45 % de gain'],
    remarques: ['Verbe d’action ajouté en tête.'],
  }));
  await activerIa(page);
  const s = await preparerCv(page);

  await s.getByTestId('bouton-ia').first().click();
  // Premier usage : consentement explicite
  await page.getByRole('button', { name: /J'ai compris/ }).click();
  await page.getByRole('button', { name: /Verbes d'action/ }).click();

  const dlg = page.getByRole('dialog');
  await expect(dlg.getByTestId('suggestion-avant')).toContainText(PUCE);
  await expect(dlg.getByTestId('suggestion-apres')).toContainText('soit [X] % de gain');
  await expect(dlg.getByTestId('alerte-x')).toContainText('45');
  await expect(dlg.getByTestId('suggestion-apres').locator('mark')).toHaveText('[X]');

  // Règle de vérité dans le prompt, données minimales
  expect(appels).toHaveLength(1);
  expect(appels[0]?.system).toContain("N'invente rien");
  expect(appels[0]?.model).toBe('claude-haiku-5-5');

  // Rien n'est appliqué tant que l'utilisateur n'a pas validé
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(PUCE);
  await dlg.getByRole('button', { name: 'Ignorer' }).click();
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(PUCE);

  // Deuxième passage : application
  await s.getByTestId('bouton-ia').first().click();
  await page.getByRole('button', { name: /Verbes d'action/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Appliquer' }).click();
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(
    'Réduit les délais de clôture de 8 à 5 jours, soit [X] % de gain',
  );

  // Compteur de tokens mis à jour
  await page.goto('./#/parametres');
  await expect(page.getByTestId('compteur-ia')).toContainText(/Verbes/);
});

test('puces depuis des notes : ajoutées après les puces existantes', async ({ page }) => {
  await simulerApi(page, (a) => {
    expect(a.message).toContain('<notes>');
    return { elements: ['Automatisé le reporting mensuel'], remarques: [] };
  });
  await activerIa(page);
  const s = await preparerCv(page);
  await s.getByTestId('bouton-ia').first().click();
  await page.getByRole('button', { name: /J'ai compris/ }).click();
  await page.getByRole('button', { name: /Puces depuis des notes/ }).click();
  await page.getByLabel('Notes brutes').fill('jai automatisé le reporting mensuel sous power bi');
  await page.getByRole('button', { name: 'Lancer' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Appliquer' }).click();
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(PUCE);
  await expect(s.getByLabel('Puce 2', { exact: true })).toHaveValue(
    'Automatisé le reporting mensuel',
  );
});

test('erreur de clé : message clair, CV intact', async ({ page }) => {
  await page.route('https://api.anthropic.com/**', (r) =>
    r.request().method() === 'OPTIONS'
      ? r.fulfill({
          status: 204,
          headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
        })
      : r.fulfill({
          status: 401,
          headers: { 'access-control-allow-origin': '*' },
          json: {
            type: 'error',
            error: { type: 'authentication_error', message: 'invalid x-api-key' },
          },
        }),
  );
  await activerIa(page);
  const s = await preparerCv(page);
  await s.getByTestId('bouton-ia').first().click();
  await page.getByRole('button', { name: /J'ai compris/ }).click();
  await page.getByRole('button', { name: /Correction/ }).click();
  await expect(page.getByTestId('ia-erreur')).toContainText('Clé API refusée');
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(PUCE);
});

test('rapport ATS : « Proposer avec l’IA » corrige la puce visée', async ({ page }) => {
  await simulerApi(page, () => ({
    elements: ['Gestion du budget du service de [X k€]'],
    remarques: [],
  }));
  await activerIa(page);
  const s = await preparerCv(page);
  await s.getByLabel('Puce 1', { exact: true }).fill('Gestion du budget du service');
  await page.getByRole('tab', { name: 'Analyse' }).click();
  const constat = page
    .getByRole('listitem')
    .filter({ has: page.getByTestId('constat').filter({ hasText: 'puces chiffrées' }) })
    .first();
  await constat.getByTestId('bouton-ia').click();
  await page.getByRole('button', { name: /J'ai compris/ }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByTestId('suggestion-apres')).toContainText('[X k€]');
  await dlg.getByRole('button', { name: 'Appliquer' }).click();
  // Le constat traité disparaît ; « Corriger » sur l'employeur du même élément ramène à l'éditeur.
  await expect(page.getByTestId('constat').filter({ hasText: 'puces chiffrées' })).toHaveCount(0);
  await page.getByTestId('constat').filter({ hasText: 'employeur' }).click();
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(
    'Gestion du budget du service de [X k€]',
  );
});
