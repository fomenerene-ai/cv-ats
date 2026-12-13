import { expect, type Page } from '@playwright/test';

/** Accepte automatiquement les confirmations (suppression, import). */
export function accepterDialogues(page: Page) {
  page.on('dialog', (d) => void d.accept());
}

export async function creerCv(page: Page, nom: string) {
  await page.getByLabel(/Nom du CV|Resume name/).fill(nom);
  await page.getByRole('button', { name: /Créer|Create/ }).click();
  await expect(page).toHaveURL(/#\/cv\//);
}

/** Attend que le service worker contrôle la page (précache terminé). */
export async function attendreServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Un rechargement fait passer la page sous le contrôle du worker actif.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}
