import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const CLE = 'sk-ant-api03-e2e-factice-0000000000000000';

test('clé API : saisie, test simulé, jamais exportée, oubliée', async ({ page }) => {
  const appels: Record<string, string>[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    const req = route.request();
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    appels.push(await req.allHeaders());
    await route.fulfill({
      headers: cors,
      json: {
        type: 'model',
        id: 'claude-haiku-5-5',
        display_name: 'Haiku',
        created_at: '2026-01-01T00:00:00Z',
      },
    });
  });

  await page.goto('./#/parametres');
  await page.getByLabel('Clé API Anthropic').fill(CLE);
  await page.getByRole('button', { name: 'Enregistrer la clé' }).click();
  await expect(page.getByTestId('cle-masquee')).toBeVisible();
  await expect(page.getByTestId('cle-masquee')).not.toContainText(CLE);

  await page.getByRole('button', { name: 'Tester la connexion' }).click();
  await expect(page.getByTestId('etat-test')).toContainText('Connexion réussie');
  expect(appels).toHaveLength(1);
  const h = appels[0] ?? {};
  expect(h['anthropic-dangerous-direct-browser-access']).toBe('true');
  // Le SDK 1.x envoie la clé en Bearer ; on accepte aussi x-api-key.
  expect(h['x-api-key'] ?? h['authorization']?.replace(/^Bearer /, '')).toBe(CLE);

  // Persistance après rechargement
  await page.reload();
  await expect(page.getByTestId('cle-masquee')).toBeVisible();

  // Jamais dans l'export
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exporter en JSON/ }).click(),
  ]);
  const texte = await readFile(await dl.path(), 'utf8');
  expect(texte).not.toContain(CLE);
  expect(texte).not.toContain('secret.');

  await page.getByRole('button', { name: 'Oublier la clé' }).click();
  await expect(page.getByLabel('Clé API Anthropic')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('cle-masquee')).toHaveCount(0);
});

test('aucun appel réseau vers l’API sans action explicite', async ({ page }) => {
  let appels = 0;
  await page.route('https://api.anthropic.com/**', (r) => {
    appels++;
    return r.abort();
  });
  await page.goto('./#/parametres');
  await page.getByLabel('Clé API Anthropic').fill(CLE);
  await page.getByRole('button', { name: 'Enregistrer la clé' }).click();
  await page.goto('./');
  await page.waitForTimeout(500);
  expect(appels).toBe(0);
});
