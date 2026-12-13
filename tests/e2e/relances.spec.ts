import { readFile } from 'node:fs/promises';
import ICAL from 'ical.js';
import { expect, test } from '@playwright/test';
import { accepterDialogues, creerCv } from './outils';

test('relance due : bandeau à l’ouverture, export .ics importable, statistiques', async ({
  page,
}) => {
  accepterDialogues(page);
  await page.goto('./');
  await creerCv(page, 'CV relance');
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  await page.goto('./#/candidatures/nouvelle');
  await page.getByLabel('Poste').fill('Auditeur');
  await page.getByLabel('Entreprise').fill('Acme');
  await page.getByLabel("Lien de l'offre").fill('https://exemple.fr/offre/7');
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await page.getByRole('button', { name: 'Marquer comme envoyée' }).click();
  await expect(page.getByTestId('piece-envoyee')).toBeVisible();

  // Relance avancée à hier : elle devient due.
  const hier = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel('Relance prévue le').fill(hier);
  const [unique] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Ajouter la relance à mon agenda (.ics)' }).click(),
  ]);
  const ics = await readFile(await unique.path(), 'utf8');
  const evt = new ICAL.Event(
    new ICAL.Component(ICAL.parse(ics)).getFirstSubcomponent('vevent') as ICAL.Component,
  );
  expect(evt.summary).toBe('Relancer : Auditeur, Acme');
  expect(evt.startDate.toString()).toBe(hier);

  // Date enregistrée (lue depuis la base dans la liste), puis réouverture de l'app.
  await page.goto('./#/candidatures');
  await expect(page.getByTestId('relances-dues')).toContainText('Auditeur, Acme');
  await page.goto('./');
  await page.reload();
  const bandeau = page.getByTestId('bandeau-relances');
  await expect(bandeau).toContainText('1 relance à faire');
  await bandeau.getByRole('link', { name: 'Voir' }).click();
  await expect(page.getByTestId('relances-dues')).toContainText('Auditeur, Acme');
  const [tout] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exporter la relance prévue/ }).click(),
  ]);
  expect(tout.suggestedFilename()).toBe('cv-ats-relances.ics');

  // Statistiques : un envoi, puis un entretien.
  const onglet = page.getByRole('tab', { name: 'Envoyée (1)' });
  if (await onglet.isVisible()) await onglet.click();
  await page.getByLabel('Statut de Auditeur').selectOption('entretien');
  await page.getByRole('link', { name: 'Statistiques' }).click();
  await expect(page.getByTestId('stat-envoyees')).toContainText('1');
  await expect(page.getByTestId('stat-tauxReponse')).toContainText('100');
  await expect(page.getByTestId('table-cv')).toContainText('CV relance');

  // Masqué pour la session.
  await page.goto('./');
  await page.getByTestId('bandeau-relances').getByRole('button', { name: 'Masquer' }).click();
  await page.reload();
  await expect(page.getByTestId('bandeau-relances')).toHaveCount(0);
});
