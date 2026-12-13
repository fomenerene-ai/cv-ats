import { expect, test } from '@playwright/test';

test('écrans sans débordement horizontal à 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    './',
    './#/parametres',
    './#/candidatures',
    './#/candidatures/nouvelle',
    './#/candidatures/statistiques',
    './#/import-offre/abime',
    './#/realisations',
    './#/diagnostic-capture/abime',
  ]) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    const deborde = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(deborde, route).toBe(false);
  }
  // Éditeur : toutes les sections ouvertes, puis l'onglet Mise en forme
  await page.goto('./');
  await page.getByLabel('Nom du CV').fill('Largeur');
  await page.getByRole('button', { name: 'Créer' }).click();
  for (const b of await page.getByRole('button', { expanded: false }).all()) await b.click();
  for (const b of await page.getByRole('button', { name: /^Ajouter (une|un) / }).all())
    await b.click();
  const deborde = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
  expect(await deborde(), 'éditeur contenu').toBe(false);
  await page.getByRole('tab', { name: 'Mise en forme' }).click();
  expect(await deborde(), 'éditeur mise en forme').toBe(false);
  await page.getByRole('tab', { name: 'Analyse' }).click();
  await expect(page.getByTestId('score-global')).toBeVisible();
  await page.getByLabel("Texte de l'offre").fill('Contrôleur de gestion. Excel, SAP, Power BI.');
  for (const s of await page.getByTestId('panneau-analyse').locator('details').all())
    await s.evaluate((d) => ((d as HTMLDetailsElement).open = true));
  expect(await deborde(), 'éditeur analyse').toBe(false);
});

test('navigation clavier jusqu’au bouton Créer', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Nom du CV').focus();
  await page.keyboard.type('Clavier');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/cv\//);
});

test('langue de l’interface mémorisée', async ({ page }) => {
  await page.goto('./#/parametres');
  await page.getByLabel(/Langue de l'interface/).selectOption('en');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
