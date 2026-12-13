import { expect, test } from '@playwright/test';
import { creerCv } from './outils';

test('lien de partage : lisible dans un navigateur neuf, coordonnées décochées absentes', async ({
  page,
  browser,
}) => {
  await page.goto('./');
  await creerCv(page, 'Partage');
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await page.getByLabel('Titre du poste visé').fill('Contrôleuse de gestion');
  await page.getByLabel('E-mail').fill('camille@exemple.fr');
  await page.getByLabel('Téléphone').fill('06 12 34 56 78');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  await page.getByRole('button', { name: 'Partager', exact: true }).click();
  const dialogue = page.getByRole('dialog');
  await expect(dialogue.getByLabel('E-mail')).toBeChecked();
  await dialogue.getByLabel('Téléphone').uncheck();
  const lien = await dialogue.getByTestId('lien-partage').inputValue();
  expect(lien).toContain('#/view/');
  await expect(dialogue.getByTestId('qr')).toBeVisible();

  // Contexte vierge : aucune donnée locale, aucun appel réseau hors application.
  const contexte = await browser.newContext({ locale: 'fr-FR' });
  const autre = await contexte.newPage();
  const externes: string[] = [];
  autre.on('request', (r) => {
    if (!r.url().startsWith('http://localhost')) externes.push(r.url());
  });
  await autre.goto(lien);
  const cv = autre.getByTestId('cv-partage');
  await expect(cv).toContainText('Camille Durand');
  await expect(cv).toContainText('camille@exemple.fr');
  await expect(cv).not.toContainText('06 12 34 56 78');
  const [pdf] = await Promise.all([
    autre.waitForEvent('download'),
    autre.getByRole('button', { name: 'Exporter en PDF' }).click(),
  ]);
  expect(pdf.suggestedFilename()).toMatch(/^Camille_Durand_CV.*\.pdf$/);
  // L'application ouvre sa base au démarrage, mais aucun CV n'y est écrit.
  const nbCvs = await autre.evaluate(
    () =>
      new Promise<number>((ok, ko) => {
        const r = indexedDB.open('cv-ats');
        r.onerror = () => ko(r.error);
        r.onsuccess = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains('cvs')) return ok(0);
          const c = db.transaction('cvs').objectStore('cvs').count();
          c.onsuccess = () => ok(c.result);
        };
      }),
  );
  expect(nbCvs).toBe(0);
  expect(externes).toEqual([]);
  await contexte.close();
});

test('lien abîmé : message clair, pas de plantage', async ({ page }) => {
  await page.goto('./#/view/nimportequoi');
  await expect(page.getByRole('heading', { name: 'Lien invalide ou incomplet' })).toBeVisible();
});
