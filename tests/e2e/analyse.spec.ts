import { expect, test, type Page } from '@playwright/test';
import { cvComplet } from '../fixtures/cvs';
import { creerCv } from './outils';

/** Importe un CV de test volontairement imparfait, puis l'ouvre. */
async function importerCv(page: Page) {
  const cv = cvComplet('fr');
  cv.coordonnees.linkedin = '';
  cv.coordonnees.tel = 'abc';
  // Couvre chaque type de cible : coordonnée, format, titre de section, bouton Ajouter,
  // champ d'élément, puce, date et liste de compétences.
  for (const s of cv.sections) {
    if (s.type === 'formation') s.titre = 'Mon cursus';
    if (s.type === 'langues') s.items = [];
    if (s.type === 'profil' && s.items[0]) s.items[0].texte += ' Certifié en mars 2020.';
    if (s.type === 'competences')
      s.items = s.items.slice(0, 1).map((i) => ({ ...i, competences: ['Excel'] }));
    if (s.type === 'experience') {
      const [premier, second] = s.items;
      if (premier) premier.puces = ['Je suivais les dossiers', ...premier.puces];
      if (second) Object.assign(second, { employeur: '', debut: '' });
    }
  }
  const sauvegarde = {
    app: 'cv-ats',
    schemaVersion: 1,
    exporteLe: new Date().toISOString(),
    tables: { cvs: [cv], versions: [], offres: [], candidatures: [], parametres: [] },
  };
  page.on('dialog', (d) => void d.accept());
  await page.goto('./');
  await page.getByRole('link', { name: 'Paramètres' }).click();
  await page.getByLabel(/Importer un fichier JSON/).setInputFiles({
    name: 'cv.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(sauvegarde)),
  });
  await expect(page.getByText(/Import réussi : 1 CV/)).toBeVisible();
  await page.goto('./');
  await page.getByTestId('cv-ligne').getByRole('link').first().click();
  await expect(page).toHaveURL(/#\/cv\//);
}

/** Mobile : onglet Analyse. Grand écran : volet Analyse à droite. */
async function voirAnalyse(page: Page) {
  await page.getByRole('tab', { name: 'Analyse' }).click();
  await expect(page.getByTestId('score-global')).toBeVisible();
}

test('chaque point du rapport mène à son champ', async ({ page }) => {
  test.setTimeout(120_000);
  await importerCv(page);
  await voirAnalyse(page);
  const constats = page.getByTestId('constat');
  const n = await constats.count();
  expect(n).toBeGreaterThanOrEqual(8);
  const cibles = await page
    .getByTestId('constat')
    .evaluateAll((l) => l.map((e) => e.getAttribute('data-cible') ?? ''));
  for (const motif of [
    /^champ-coord-/,
    /^champ-format-/,
    /-section-titre$/,
    /-section-ajouter$/,
    /-puces-\d+$/,
    /-debut$/,
    /-competences$/,
    /-employeur$/,
  ])
    expect(
      cibles.some((c) => motif.test(c)),
      String(motif),
    ).toBe(true);
  for (let i = 0; i < n; i++) {
    const point = page.getByTestId('constat').nth(i);
    const cible = await point.getAttribute('data-cible');
    await point.click();
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.id), { message: cible ?? '' })
      .toBe(cible);
    await expect(page.locator(`[id="${cible}"]`)).toBeInViewport();
    const retour = page.getByRole('button', { name: 'Retour au rapport' });
    if (await retour.isVisible()) await retour.click();
    await expect(page.getByTestId('rapport')).toBeVisible();
  }
});

test('l’offre collée donne les mots-clés et le score se recalcule en moins d’une seconde', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await importerCv(page);
  await voirAnalyse(page);
  await page
    .getByLabel("Texte de l'offre")
    .fill(
      'Contrôleur de gestion H/F. Vous maîtrisez Excel, SAP et Power BI. Reporting mensuel, clôtures, budget. Python apprécié.',
    );
  await expect(page.getByTestId('score-offre')).toBeVisible();
  await expect(page.getByTestId('mots-manquants')).toContainText('Python');
  await expect(page.getByTestId('mots-trouves')).toContainText('Power BI');

  // Lecture ATS : le texte brut du PDF est visible.
  await page.getByTestId('lecture-ats').locator('summary').click();
  await expect(page.getByTestId('texte-ats')).toContainText('Contrôleur de gestion');

  // Recalcul : un titre non standard apparaît dans le rapport en moins d'une seconde.
  const avant = page.getByTestId('constat').filter({ hasText: /Titre non standard.*Mon parcours/ });
  await expect(avant).toHaveCount(0);
  if (await page.getByRole('tab', { name: 'Contenu' }).isVisible())
    await page.getByRole('tab', { name: 'Contenu' }).click();
  await page.getByRole('button', { name: /^Expérience professionnelle/ }).click();
  const champ = page.getByLabel('Titre de la section');
  await champ.fill('Mon parcours');
  const debut = Date.now();
  await page.getByRole('tab', { name: 'Analyse' }).click();
  await expect(
    page.getByTestId('constat').filter({ hasText: /Titre non standard.*Mon parcours/ }),
  ).toBeVisible({
    timeout: 5_000,
  });
  const duree = Date.now() - debut;
  test.info().annotations.push({ type: 'recalcul (ms)', description: String(duree) });
  console.log(`recalcul ${test.info().project.name} : ${duree} ms`);
  expect(duree).toBeLessThan(1000);
});

test('l’offre reste liée au CV après rechargement', async ({ page }) => {
  await importerCv(page);
  await voirAnalyse(page);
  await page.getByLabel("Texte de l'offre").fill('Auditeur financier. IFRS, consolidation.');
  await page.waitForTimeout(800);
  await page.reload();
  await voirAnalyse(page);
  await expect(page.getByLabel("Texte de l'offre")).toHaveValue(
    'Auditeur financier. IFRS, consolidation.',
  );
});

test('l’adresse ?onglet=analyse ouvre directement l’analyse', async ({ page }) => {
  await page.goto('./');
  await creerCv(page, 'Lien direct');
  const id = /#\/cv\/([^?]+)/.exec(page.url())?.[1] ?? '';
  await page.goto(`./#/cv/${id}?onglet=analyse`);
  await expect(page.getByTestId('score-global')).toBeVisible();
});
