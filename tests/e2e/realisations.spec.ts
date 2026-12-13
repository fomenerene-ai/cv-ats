import { expect, test, type Page } from '@playwright/test';
import { accepterDialogues, creerCv } from './outils';

const section = (page: Page, titre: string) =>
  page
    .getByTestId('section')
    .filter({ has: page.getByRole('button', { name: new RegExp(`^${titre}`) }) });

async function experience(page: Page) {
  const s = section(page, 'Expérience professionnelle');
  await s.getByRole('button', { name: /^Expérience professionnelle/ }).click();
  await s.getByRole('button', { name: 'Ajouter une expérience' }).click();
  return s;
}

test('banque : une puce mise de côté s’insère telle quelle dans un autre CV', async ({ page }) => {
  accepterDialogues(page);
  await page.goto('./');
  await creerCv(page, 'CV source');
  let s = await experience(page);
  await s.getByLabel('Puce 1', { exact: true }).fill('Clôtures réduites de 8 à 5 jours');
  await s.getByRole('button', { name: 'Ajouter la puce 1 à la banque' }).click();
  await expect(s.getByText('Ajoutée à la banque.')).toBeVisible();
  await s.getByRole('button', { name: 'Ajouter la puce 1 à la banque' }).click();
  await expect(s.getByText('Déjà dans la banque.')).toBeVisible();

  // Écran de la banque : ajout direct avec étiquettes, filtre.
  await page.getByRole('navigation').getByRole('link', { name: 'Mes CV' }).click();
  await page.getByRole('link', { name: 'Banque de réalisations' }).click();
  await expect(page.getByTestId('realisation')).toHaveCount(1);
  await page.getByLabel('Réalisation', { exact: true }).fill('Équipe de 6 personnes encadrée');
  await page.getByLabel('Étiquettes').fill('management, encadrement');
  await page.getByRole('button', { name: 'Ajouter à la banque' }).click();
  await expect(page.getByTestId('realisation')).toHaveCount(2);
  await page.getByRole('button', { name: 'management', exact: true }).click();
  await expect(page.getByTestId('realisation')).toHaveCount(1);
  await page.getByRole('button', { name: 'Toutes' }).click();

  // Autre CV : insertion depuis la banque, texte identique.
  await page.goto('./');
  await creerCv(page, 'CV cible');
  s = await experience(page);
  await s.getByRole('button', { name: 'Insérer depuis la banque' }).click();
  const fenetre = page.getByRole('dialog', { name: 'Insérer depuis la banque' });
  await fenetre.getByLabel('Rechercher une réalisation').fill('clotures');
  await fenetre.getByRole('checkbox', { name: /Clôtures réduites/ }).check();
  await fenetre.getByRole('button', { name: 'Insérer 1 réalisation' }).click();
  await expect(fenetre).toBeHidden();
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(
    'Clôtures réduites de 8 à 5 jours',
  );
  await expect(s.getByLabel('Puce 2', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  // Supprimer de la banque ne touche pas au CV.
  await page.goto('./#/realisations');
  await page.getByRole('button', { name: /^Supprimer « Clôtures/ }).click();
  await expect(page.getByTestId('realisation')).toHaveCount(1);
  const puces = await page.evaluate(
    () =>
      new Promise<string[]>((ok) => {
        const r = indexedDB.open('cv-ats');
        r.onsuccess = () => {
          const q = r.result.transaction('cvs').objectStore('cvs').getAll();
          q.onsuccess = () =>
            ok(
              (
                q.result as {
                  nom: string;
                  sections: { type: string; items: { puces?: string[] }[] }[];
                }[]
              )
                .filter((cv) => cv.nom === 'CV cible')
                .flatMap((cv) => cv.sections)
                .filter((x) => x.type === 'experience')
                .flatMap((x) => x.items.flatMap((it) => it.puces ?? [])),
            );
        };
      }),
  );
  expect(puces).toEqual(['Clôtures réduites de 8 à 5 jours']);
});
