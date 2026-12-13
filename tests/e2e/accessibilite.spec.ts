import { expect, test } from '@playwright/test';

test('écrans sans débordement horizontal à 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ['./', './#/parametres']) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    const deborde = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(deborde, route).toBe(false);
  }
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
