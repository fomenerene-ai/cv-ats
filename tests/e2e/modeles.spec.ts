import { expect, test } from '@playwright/test';

test('modèle Audit : pistes, ordre, groupes vides, suggestions du métier', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Nom du CV').fill('Audit');
  await page.getByLabel('Modèle').selectOption({ label: 'Audit' });
  await expect(page.getByTestId('pistes-modele')).toContainText('Certifications avant compétences');
  await page.getByRole('button', { name: 'Créer' }).click();
  await expect(page).toHaveURL(/#\/cv\//);

  await expect(page.getByRole('button', { name: 'Compétences (3)' })).toBeVisible();
  // Ordre du modèle : Certifications avant Compétences.
  const titres = await page
    .getByRole('button', { name: /^Monter / })
    .evaluateAll((b) => b.map((x) => x.getAttribute('aria-label')?.slice(7) ?? ''));
  expect(titres.findIndex((x) => x.startsWith('Certifications'))).toBeLessThan(
    titres.findIndex((x) => x.startsWith('Compétences')),
  );

  const s = page
    .getByTestId('section')
    .filter({ has: page.getByRole('button', { name: /^Compétences/ }) });
  await s.getByRole('button', { name: 'Compétences (3)' }).click();
  await s.getByText('Audit et contrôle interne').first().click();
  // Métier préselectionné d'après l'intitulé du groupe ; rien n'est ajouté sans appui.
  await expect(s.getByLabel('Suggestions par métier').first()).toHaveValue('audit');
  await s.getByRole('button', { name: 'Ajouter Audit légal' }).first().click();
  await expect(s.getByRole('button', { name: 'Ajouter Audit légal' })).toHaveCount(0);
});
