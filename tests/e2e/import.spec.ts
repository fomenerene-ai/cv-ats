import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { archive } from '../fixtures/linkedin';
import { creerCv } from './outils';
import { activerIa, simulerApi } from './outilsIa';

const DOCX = fileURLToPath(new URL('../fixtures/cv-word.docx', import.meta.url));

async function importer(
  page: import('@playwright/test').Page,
  nom: string,
  octets: Buffer,
  mime: string,
) {
  await page.goto('./#/importer');
  await page
    .getByTestId('fichier-import')
    .setInputFiles({ name: nom, mimeType: mime, buffer: octets });
}

test('import Word sans IA : vérification par section puis nouveau CV', async ({ page }) => {
  let appels = 0;
  await page.route('https://api.anthropic.com/**', (r) => {
    appels++;
    return r.abort();
  });
  await page.goto('./');
  await page.getByRole('link', { name: /Importer un CV/ }).click();
  await expect(page).toHaveURL(/#\/importer/);
  await importer(
    page,
    'cv-word.docx',
    await readFile(DOCX),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );

  await expect(page.getByTestId('methode-import')).toContainText('sans IA');
  await expect(page.getByTestId('import-coordonnees')).toContainText('jeanne.martin@mail.com');
  const sections = page.getByTestId('import-section');
  await expect(sections).toHaveCount(6);
  await expect(sections.filter({ hasText: 'EXPÉRIENCES' })).toContainText('Grant & Co');
  // On écarte les centres d'intérêt
  await sections.filter({ hasText: "CENTRES D'INTÉRÊT" }).getByRole('checkbox').uncheck();
  await page.getByRole('button', { name: 'Créer le CV' }).click();

  await expect(page).toHaveURL(/#\/cv\//);
  await expect(page.getByLabel('Nom complet')).toHaveValue('JEANNE MARTIN');
  await expect(page.getByLabel('Titre du poste visé')).toHaveValue('Auditrice financière');
  expect(appels).toBe(0);
});

test('import du PDF exporté par l’app', async ({ page }) => {
  await page.goto('./');
  await creerCv(page, 'Source');
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await page.getByLabel('Titre du poste visé').fill('Contrôleuse de gestion');
  await page.getByLabel('E-mail').fill('camille@exemple.fr');
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exporter en PDF/ }).click(),
  ]);
  const octets = await readFile(await dl.path());
  await importer(page, 'source.pdf', octets, 'application/pdf');
  await expect(page.getByTestId('import-coordonnees')).toContainText('camille@exemple.fr');
  await expect(page.getByTestId('import-coordonnees')).toContainText('Contrôleuse de gestion');
});

test('PDF sans texte : message clair', async ({ page }) => {
  const vide = Buffer.from(
    '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF',
  );
  await importer(page, 'scan.pdf', vide, 'application/pdf');
  await expect(page.getByTestId('erreur-import')).toContainText(/image scannée|illisible/);
});

test('import par l’IA : valeur absente du fichier retirée et signalée', async ({ page }) => {
  await simulerApi(page, () => ({
    langue: 'fr',
    coordonnees: {
      nom: 'JEANNE MARTIN',
      titre: 'Auditrice financière',
      email: 'jeanne.martin@mail.com',
      tel: '06 98 76 54 32',
      ville: 'Paris',
      linkedin: 'linkedin.com/in/jeanne-martin',
      site: '',
    },
    sections: [
      {
        type: 'experience',
        titre: 'EXPÉRIENCES PROFESSIONNELLES',
        elements: [
          {
            titre: 'Auditrice senior',
            sousTitre: 'Grant & Co',
            lieu: 'Paris',
            debut: '2020-09',
            fin: '',
            enCours: true,
            texte: '',
            puces: [
              "Supervision de missions d'audit légal pour 12 clients",
              'Hausse du CA de 40 %',
            ],
            elements: [],
          },
        ],
      },
    ],
  }));
  await activerIa(page);
  await importer(
    page,
    'cv-word.docx',
    await readFile(DOCX),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
  await page.getByRole('button', { name: "Structurer avec l'IA" }).click();
  await page.getByRole('button', { name: /J'ai compris/ }).click();
  await expect(page.getByTestId('methode-import')).toContainText("Structuré par l'IA");
  await expect(page.getByTestId('alerte-import')).toContainText('Hausse du CA de 40 %');
  await expect(page.getByTestId('import-section')).not.toContainText('Hausse du CA');
});

test('import de l’archive LinkedIn sans IA : vérification puis nouveau CV', async ({ page }) => {
  let appels = 0;
  await page.route('https://api.anthropic.com/**', (r) => {
    appels++;
    return r.abort();
  });
  await importer(
    page,
    'Complete_LinkedInDataExport.zip',
    Buffer.from(archive()),
    'application/zip',
  );

  await expect(page.getByTestId('methode-import')).toContainText('Archive LinkedIn');
  await expect(page.getByRole('button', { name: "Structurer avec l'IA" })).toHaveCount(0);
  await expect(page.getByTestId('import-coordonnees')).toContainText('camille@exemple.fr');
  const sections = page.getByTestId('import-section');
  await expect(sections).toHaveCount(7);
  await expect(sections.filter({ hasText: 'Expérience professionnelle' })).toContainText(
    'Animation des rituels agiles',
  );
  await page.getByText("Fichiers lus dans l'archive").click();
  await expect(page.getByTestId('texte-lu')).toContainText('Positions.csv');
  await expect(page.getByTestId('texte-lu')).not.toContainText('messages.csv');
  await page.getByRole('checkbox', { name: /^Projets/ }).uncheck();
  await expect(page.getByLabel('Nom du CV')).toHaveValue('CV LinkedIn');
  await page.getByRole('button', { name: 'Créer le CV' }).click();

  await expect(page).toHaveURL(/#\/cv\//);
  await expect(page.getByLabel('Nom complet')).toHaveValue('Camille Exemple');
  await expect(page.getByLabel('Titre du poste visé')).toHaveValue('Cheffe de projet digital');
  await expect(page.getByText('Site associatif')).toHaveCount(0);
  expect(appels).toBe(0);
});

test('archive ZIP sans données LinkedIn : message clair', async ({ page }) => {
  await importer(
    page,
    'autre.zip',
    Buffer.from(archive({ 'notes.txt': 'rien' })),
    'application/zip',
  );
  await expect(page.getByTestId('erreur-import')).toContainText('ni profil ni postes');
  await expect(page.getByTestId('import-section')).toHaveCount(0);
});
