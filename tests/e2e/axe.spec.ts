import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import lz from 'lz-string';
import { archive } from '../fixtures/linkedin';
import { creerCv } from './outils';

const OFFRE = lz.compressToEncodedURIComponent(
  JSON.stringify([
    1,
    'Contrôleur de gestion',
    'Acme',
    'Lyon',
    'Budget, reporting, clôtures.',
    '',
    'CV ATS diagnostic v1\nSite : exemple.fr/offre',
  ]),
);
const DIAGNOSTIC = lz.compressToEncodedURIComponent(
  JSON.stringify([1, 'CV ATS diagnostic v1\nSite : exemple.fr/offre\n\nRésultat :']),
);

/** Règles WCAG 2.1 A et AA. Échec sur toute violation grave ou critique. */
async function auditer(page: Page, ecran: string) {
  await page.waitForLoadState('networkidle');
  // Contraste mesuré sur l'état final, pas pendant une animation d'ouverture.
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const graves = r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}) : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  const mineures = r.violations.filter((v) => !['serious', 'critical'].includes(v.impact ?? ''));
  if (mineures.length) console.log(`${ecran} : ${mineures.map((v) => v.id).join(', ')}`);
  expect.soft(graves, ecran).toEqual([]);
}

test('écrans principaux sans violation grave', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./');
  await auditer(page, 'accueil vide');
  await creerCv(page, 'CV audit');
  await page.getByLabel('Nom complet').fill('Camille Durand');
  await auditer(page, 'éditeur contenu');
  await page.getByRole('tab', { name: 'Mise en forme' }).click();
  await auditer(page, 'éditeur mise en forme');
  // Mobile : aperçu et analyse en onglets. Grand écran : volet de droite.
  for (const volet of ['Aperçu', 'Analyse']) {
    await page.getByRole('tab', { name: volet }).click();
    if (volet === 'Analyse') await expect(page.getByTestId('score-global')).toBeVisible();
    await auditer(page, `éditeur ${volet}`);
  }
  await page.getByRole('button', { name: 'Partager' }).click();
  await auditer(page, 'fenêtre de partage');
  await page.keyboard.press('Escape');
  for (const [ecran, route] of [
    ['accueil', './'],
    ['import', './#/importer'],
    ['candidatures', './#/candidatures'],
    ['nouvelle candidature', './#/candidatures/nouvelle'],
    ['statistiques', './#/candidatures/statistiques'],
    ['paramètres', './#/parametres'],
    ['banque', './#/realisations'],
    ['offre reçue invalide', './#/import-offre/abime'],
    ['offre reçue', `./#/import-offre/${OFFRE}`],
    ['diagnostic de capture', `./#/diagnostic-capture/${DIAGNOSTIC}`],
  ] as const) {
    await page.goto(route);
    await auditer(page, ecran);
  }
  await page.goto('./#/candidatures/nouvelle');
  await page.getByLabel('Poste').fill('Contrôleur de gestion');
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await expect(page.getByRole('heading', { name: /Contrôleur de gestion/ })).toBeVisible();
  await auditer(page, 'fiche candidature');
  await page.goto('./#/importer');
  await page.getByTestId('fichier-import').setInputFiles({
    name: 'export.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(archive()),
  });
  await expect(page.getByTestId('import-section').first()).toBeVisible();
  await auditer(page, 'import LinkedIn');
});
