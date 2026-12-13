import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { creerCv } from './outils';
import { activerIa, simulerApi, type AppelSimule } from './outilsIa';

const REPONSE = {
  questions: [
    {
      question: 'Comment avez-vous accéléré les clôtures ?',
      pourquoi: 'Capacité à améliorer un processus.',
      situation: 'Clôtures mensuelles trop longues',
      tache: 'Réduire les délais',
      action: 'Calendrier refondu avec 4 équipes',
      resultat: 'Clôtures de 8 à 5 jours',
      conseil: '',
    },
    {
      question: 'Quelle est votre pratique de SAP ?',
      pourquoi: "SAP est exigé par l'offre.",
      situation: '',
      tache: '',
      action: '',
      resultat: '',
      conseil: 'SAP absent du CV : préparez une réponse honnête.',
    },
  ],
  remarques: ['SAP exigé mais absent du CV.'],
};

const repondre = (a: AppelSimule) => (a.system.includes("entretiens d'embauche") ? REPONSE : {});

async function candidature(page: Page) {
  await page.goto('./');
  await creerCv(page, 'CV entretien');
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await page
    .getByRole('tab', { name: 'Contenu' })
    .click()
    .catch(() => {});
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
  await page.goto('./#/candidatures/nouvelle');
  await page
    .getByLabel("Texte de l'offre")
    .fill(
      'Contrôleur de gestion\nEntreprise : Acme Industrie\nSAP exigé. Clôtures réduites de 8 à 5 jours attendues.',
    );
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await expect(page.getByTestId('entretien')).toBeVisible();
}

test('préparation d’entretien : avant et après, rien d’inventé, PDF de révision', async ({
  page,
}) => {
  const appels = await simulerApi(page, repondre);
  await activerIa(page);
  await candidature(page);
  const bloc = page.getByTestId('entretien');
  await bloc.getByRole('button', { name: "Préparer l'entretien" }).click();
  const consentement = page.getByRole('button', { name: /J'ai compris/ });
  if (await consentement.isVisible().catch(() => false)) await consentement.click();

  const d = page.getByRole('dialog');
  // 4 est absent du CV et des notes ; 8 et 5 viennent de l'offre seulement : remplacés aussi.
  await expect(d.getByTestId('suggestion-apres')).toContainText(
    'Calendrier refondu avec [X] équipes',
  );
  await expect(d.getByTestId('suggestion-apres')).toContainText('Clôtures de [X] à [X] jours');
  await expect(d.getByTestId('suggestion-apres')).toContainText('À préparer : SAP absent du CV');
  await expect(d.getByTestId('suggestion-notes')).toContainText('SAP');
  await expect(bloc.getByLabel('Fiche de préparation')).toHaveValue('');
  await d.getByRole('button', { name: 'Appliquer' }).click();
  await expect(bloc.getByLabel('Fiche de préparation')).toHaveValue(/^1\. Comment avez-vous/);

  const appel = appels.find((a) => a.system.includes("entretiens d'embauche"));
  expect(appel?.system).toContain("N'invente rien");
  expect(appel?.message).toContain('SAP exigé');
  expect(appel?.message).not.toContain('Camille Durand');

  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    bloc.getByRole('button', { name: 'Fiche de révision en PDF' }).click(),
  ]);
  expect(pdf.suggestedFilename()).toBe('Entretien_Acme_Industrie.pdf');
  expect((await readFile(await pdf.path())).subarray(0, 5).toString()).toBe('%PDF-');
});

test('sans clé : bouton grisé, aucun appel', async ({ page }) => {
  const appels = await simulerApi(page, repondre);
  await candidature(page);
  await expect(
    page.getByTestId('entretien').getByRole('button', { name: "Préparer l'entretien" }),
  ).toBeDisabled();
  expect(appels).toHaveLength(0);
});
