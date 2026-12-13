import { expect, test } from '@playwright/test';

test.describe('PWA installable', () => {
  test('manifeste complet et icônes accessibles', async ({ page, request }) => {
    await page.goto('./');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(href).toBeTruthy();
    const url = new URL(href ?? '', page.url()).toString();
    const manifeste = await (await request.get(url)).json();

    expect(manifeste.name).toBe('CV ATS');
    expect(manifeste.display).toBe('standalone');
    expect(manifeste.start_url).toBe('/cv-ats/');
    expect(manifeste.scope).toBe('/cv-ats/');
    const tailles = manifeste.icons.map((i: { sizes: string }) => i.sizes);
    expect(tailles).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(manifeste.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);

    for (const icone of manifeste.icons as { src: string }[]) {
      const r = await request.get(new URL(icone.src, url).toString());
      expect(r.status(), icone.src).toBe(200);
      expect(r.headers()['content-type']).toContain('image/png');
    }
  });

  test('balises iPhone présentes', async ({ page, request }) => {
    await page.goto('./');
    const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
    expect((await request.get(new URL(apple ?? '', page.url()).toString())).status()).toBe(200);
    await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
      'content',
      'yes',
    );
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      'content',
      /width=device-width/,
    );
  });

  test('le service worker s’active et contrôle la page', async ({ page }) => {
    await page.goto('./');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  });
});
