import { expect, test, type Page } from '@playwright/test';
import { accepterDialogues } from './outils';

async function creer(page: Page, poste: string, entreprise: string) {
  await page.goto('./#/candidatures/nouvelle');
  await page.getByLabel('Poste').fill(poste);
  await page.getByLabel('Entreprise').fill(entreprise);
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await expect(page.getByRole('heading', { name: `${poste}, ${entreprise}` })).toBeVisible();
}

test.describe('tableau des candidatures', () => {
  test.beforeEach(async ({ page }) => {
    accepterDialogues(page);
    await creer(page, 'Auditeur', 'Acme');
    await creer(page, 'Analyste FP&A', 'Northwind');
    await page.goto('./#/candidatures');
  });

  test('téléphone : onglets par statut, changement par le menu, recherche', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 1024, 'vue téléphone');
    await expect(page.getByRole('tab', { name: 'À postuler (2)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.getByLabel('Statut de Auditeur').selectOption('entretien');
    await expect(page.getByRole('tab', { name: 'À postuler (1)' })).toBeVisible();
    await page.getByRole('tab', { name: 'Entretien (1)' }).click();
    await expect(page.getByTestId('carte-candidature')).toContainText('Auditeur');
    await page.getByRole('tab', { name: 'À postuler (1)' }).click();
    await page.getByPlaceholder('Rechercher un poste ou une entreprise').fill('northwind');
    await expect(page.getByTestId('carte-candidature')).toHaveCount(1);
    await page.getByPlaceholder('Rechercher un poste ou une entreprise').fill('acme');
    await expect(page.getByRole('tab', { name: 'Entretien (1)' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'À postuler (0)' })).toBeVisible();
  });

  test('grand écran : glisser à la souris et au clavier', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1024, 'vue bureau');
    const colonne = (s: string) => page.getByTestId(`colonne-${s}`);
    await expect(colonne('a_postuler').getByTestId('carte-candidature')).toHaveCount(2);

    // Souris : poignée de la carte vers la colonne Entretien.
    const poignee = page.getByRole('button', { name: 'Déplacer Auditeur' });
    const cible = await colonne('entretien').boundingBox();
    if (!cible) throw new Error('colonne absente');
    await poignee.hover();
    await page.mouse.down();
    await page.mouse.move(cible.x + cible.width / 2, cible.y + 60, { steps: 12 });
    await page.mouse.up();
    await expect(colonne('entretien')).toContainText('Auditeur');

    // Clavier : Espace, flèche droite jusqu'à Relance, Espace.
    await page.getByRole('button', { name: 'Déplacer Analyste FP&A' }).focus();
    await page.keyboard.press('Space');
    await expect(colonne('a_postuler')).toHaveClass(/border-accent/);
    // dnd-kit n'écoute les flèches qu'au tick suivant la prise : un humain ne frappe pas si vite.
    await page.waitForTimeout(100);
    for (const statut of ['envoyee', 'relance']) {
      await page.keyboard.press('ArrowRight');
      await expect(colonne(statut)).toHaveClass(/border-accent/);
    }
    await page.keyboard.press('Space');
    await expect(colonne('relance')).toContainText('Analyste FP&A');
    await expect(colonne('a_postuler').getByTestId('carte-candidature')).toHaveCount(0);
  });
});
