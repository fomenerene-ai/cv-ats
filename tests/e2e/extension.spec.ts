import { resolve } from 'node:path';
import { chromium, expect, test } from '@playwright/test';

/**
 * Extension non empaquetée chargée dans Chromium, comme en mode développeur.
 * Un seul projet suffit : le navigateur est lancé ici, avec son propre profil.
 */
test('l’extension se charge et sa fenêtre gère une page illisible', async ({
  browserName,
}, info) => {
  test.skip(
    browserName !== 'chromium' || info.project.name !== 'desktop',
    'extension : un seul lancement suffit',
  );
  const dossier = resolve('extension/dist');
  const contexte = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    locale: 'fr-FR',
    args: [`--disable-extensions-except=${dossier}`, `--load-extension=${dossier}`],
  });
  try {
    // Sans service worker, l'identifiant se lit dans la page des extensions.
    const page = await contexte.newPage();
    await page.goto('chrome://extensions');
    const id = await page.evaluate(async () => {
      type Ext = { id: string; name: string };
      const api = (
        globalThis as unknown as { chrome: { management: { getAll(): Promise<Ext[]> } } }
      ).chrome;
      const liste = await api.management.getAll();
      return liste.find((e) => e.name.startsWith('CV ATS'))?.id ?? '';
    });
    expect(id).toMatch(/^[a-p]{32}$/);

    const sorties: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith('chrome-extension://')) sorties.push(r.url());
    });
    // Ouverte dans un onglet, la fenêtre vise sa propre page : lecture refusée, message clair.
    await page.goto(`chrome-extension://${id}/popup.html`);
    await expect(page.getByRole('heading', { name: /CV ATS/ })).toBeVisible();
    await expect(page.locator('#etat')).toContainText(/ne peut pas être lue|Aucune offre/);
    await expect(page.locator('#confidentialite')).toBeVisible();
    // Page illisible : pas de diagnostic à copier.
    await expect(page.locator('#diagnostic')).toBeHidden();
    expect(sorties).toEqual([]);
  } finally {
    await contexte.close();
  }
});
