import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { creerCv } from './outils';

/** Annonce Indeed de test, servie par Playwright : aucun accès au vrai site. */
const SITE = 'https://fr.indeed.com/viewjob?jk=42';
const APP_PROD = 'https://fomenerene-ai.github.io/cv-ats/';

/** Exécute le favori sur l'annonce et renvoie le lien qu'il ouvre, ramené sur l'app de test. */
async function capturer(page: Page, baseURL: string) {
  const html = await readFile('tests/fixtures/offres/indeed.html', 'utf8');
  const favori = await readFile('dist/favori.js', 'utf8');
  const sorties: string[] = [];
  let surLeSite = false;
  await page.route(/^https:\/\/fr\.indeed\.com\/viewjob/, (r) =>
    r.fulfill({ contentType: 'text/html', body: html }),
  );
  await page.addInitScript(() => {
    (window as unknown as { __ouvert: string[] }).__ouvert = [];
    window.open = (u?: string | URL) => {
      (window as unknown as { __ouvert: string[] }).__ouvert.push(String(u));
      return {} as Window;
    };
  });
  await page.goto(SITE);
  surLeSite = true;
  page.on('request', (r) => {
    if (surLeSite && !r.url().startsWith(SITE)) sorties.push(r.url());
  });
  await page.addScriptTag({ content: favori });
  const ouvert = await page.evaluate(
    () => (window as unknown as { __ouvert?: string[] }).__ouvert?.[0] ?? '',
  );
  expect(ouvert.startsWith(`${APP_PROD}#/import-offre/`)).toBe(true);
  // Aucune requête vers un autre site que l'annonce pendant la capture.
  expect(sorties).toEqual([]);
  surLeSite = false;
  return ouvert.replace(APP_PROD, baseURL);
}

test.beforeEach(async ({ page }) => {
  // Le site de production n'est jamais joint : sa navigation est coupée net.
  await page.route(`${APP_PROD}**`, (r) => r.abort());
});

test('le favori envoie l’offre à l’app, qui prépare la candidature', async ({ page, baseURL }) => {
  await page.goto('./');
  await creerCv(page, 'CV data');
  const lien = await capturer(page, baseURL ?? '');

  await page.goto(lien);
  await expect(page.getByRole('heading', { name: 'Offre reçue' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Auditeur interne F/H' })).toBeVisible();
  // Rien n'est enregistré avant le choix de l'utilisateur.
  expect(await compter(page, 'offres')).toBe(0);

  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await expect(page.getByLabel('Poste')).toHaveValue('Auditeur interne F/H');
  await expect(page.getByLabel('Entreprise')).toHaveValue('Groupe Durand');
  await expect(page.getByLabel("Lien de l'offre")).toHaveValue(SITE);
  await expect(page.getByLabel("Texte de l'offre")).toHaveValue(/Cartographie des risques/);
  await expect(page.getByLabel('CV utilisé')).not.toHaveValue('');
  await page.getByRole('button', { name: 'Créer la candidature' }).click();
  await expect(
    page.getByRole('heading', { name: 'Auditeur interne F/H, Groupe Durand' }),
  ).toBeVisible();
});

test('« Analyser » lie l’offre au CV et ouvre l’analyse', async ({ page, baseURL }) => {
  await page.goto('./');
  await creerCv(page, 'CV data');
  const lien = await capturer(page, baseURL ?? '');
  await page.goto(lien);
  await page.getByRole('button', { name: 'Analyser ce CV pour cette offre' }).click();
  await expect(page).toHaveURL(/#\/cv\//);
  await expect(page.getByTestId('score-global')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#offre-titre')).toHaveValue('Auditeur interne F/H');
  await expect(page.locator('#offre-texte')).toHaveValue(/Cartographie des risques/);
  expect(await compter(page, 'offres')).toBe(1);
});

test('lien d’offre abîmé : message clair', async ({ page }) => {
  await page.goto('./#/import-offre/abime');
  await expect(page.getByRole('alert')).toContainText('illisible');
});

test('les paramètres présentent le favori', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./#/parametres');
  const lien = page.getByTestId('lien-favori');
  await expect(lien).toHaveAttribute('href', /^javascript:/);
  await page.getByRole('button', { name: 'Copier le code du favori' }).click();
  await expect(page.getByRole('button', { name: 'Code copié' })).toBeVisible();
  const copie = await page.evaluate(() => navigator.clipboard.readText());
  expect(copie).toBe(await lien.getAttribute('href'));
});

function compter(page: Page, table: string) {
  return page.evaluate(
    (t) =>
      new Promise<number>((ok, ko) => {
        const r = indexedDB.open('cv-ats');
        r.onerror = () => ko(r.error);
        r.onsuccess = () => {
          const c = r.result.transaction(t).objectStore(t).count();
          c.onsuccess = () => ok(c.result);
        };
      }),
    table,
  );
}

test('l’offre reçue joint un diagnostic de capture à copier', async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const lien = await capturer(page, baseURL ?? '');
  await page.goto(lien);
  await page.getByText('Un champ est faux ou vide ? Diagnostic de capture').click();
  const rapport = page.getByTestId('diagnostic');
  await expect(rapport).toContainText('Site : fr.indeed.com/viewjob');
  await expect(rapport).toContainText(/titre : (jsonld|site)/);
  await page.getByRole('button', { name: 'Copier le diagnostic' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Diagnostic copié' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('CV ATS diagnostic');
});

test('page sans offre : le favori propose d’ouvrir le diagnostic', async ({ page, baseURL }) => {
  const favori = await readFile('dist/favori.js', 'utf8');
  const vide = 'https://exemple.fr/accueil?session=secret';
  await page.route(/^https:\/\/exemple\.fr\//, (r) =>
    r.fulfill({ contentType: 'text/html', body: '<h1>Accueil</h1><p>Bienvenue.</p>' }),
  );
  await page.addInitScript(() => {
    (window as unknown as { __ouvert: string[] }).__ouvert = [];
    window.open = (u?: string | URL) => {
      (window as unknown as { __ouvert: string[] }).__ouvert.push(String(u));
      return {} as Window;
    };
  });
  await page.goto(vide);
  page.once('dialog', (d) => {
    expect(d.type()).toBe('confirm');
    expect(d.message()).toContain('aucune offre trouvée');
    void d.accept();
  });
  await page.addScriptTag({ content: favori });
  const ouvert = await page.evaluate(
    () => (window as unknown as { __ouvert?: string[] }).__ouvert?.[0] ?? '',
  );
  expect(ouvert.startsWith(`${APP_PROD}#/diagnostic-capture/`)).toBe(true);

  await page.goto(ouvert.replace(APP_PROD, baseURL ?? ''));
  await expect(page.getByRole('heading', { name: 'Diagnostic de capture' })).toBeVisible();
  const rapport = page.getByTestId('diagnostic');
  await expect(rapport).toContainText('Site : exemple.fr/accueil');
  await expect(rapport).toContainText('description : vide');
  await expect(rapport).not.toContainText('secret');
});

test('diagnostic abîmé : message clair', async ({ page }) => {
  await page.goto('./#/diagnostic-capture/abime');
  await expect(page.getByRole('alert')).toContainText('illisible');
});
