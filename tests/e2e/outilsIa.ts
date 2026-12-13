import { expect, type Page } from '@playwright/test';

export const CLE = 'sk-ant-api03-e2e-factice-0000000000000000';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};

export interface AppelSimule {
  system: string;
  message: string;
  model: string;
}

/**
 * Simule l'API Claude : la CI n'appelle jamais la vraie API.
 * `repondre` reçoit la requête et rend l'objet JSON que le modèle aurait produit.
 */
export async function simulerApi(page: Page, repondre: (a: AppelSimule) => unknown) {
  const appels: AppelSimule[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (req.method() === 'GET')
      return route.fulfill({
        headers: CORS,
        json: { type: 'model', id: 'x', display_name: 'x', created_at: '2026-01-01T00:00:00Z' },
      });
    const corps = req.postDataJSON() as {
      model: string;
      system: string;
      stream?: boolean;
      messages: { content: string }[];
    };
    const a = {
      system: corps.system,
      message: corps.messages[0]?.content ?? '',
      model: corps.model,
    };
    appels.push(a);
    if (corps.stream) {
      // Réponse en flux (coach) : événements SSE de l'API Messages.
      const texte = String(repondre(a));
      const ev = (type: string, data: object) =>
        `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
      const morceaux = texte.match(/.{1,12}/gs) ?? [];
      const body = [
        ev('message_start', {
          message: {
            id: 'msg_flux',
            type: 'message',
            role: 'assistant',
            model: corps.model,
            content: [],
            stop_reason: null,
            stop_sequence: null,
            usage: { input_tokens: 500, output_tokens: 0 },
          },
        }),
        ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }),
        ...morceaux.map((m) =>
          ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: m } }),
        ),
        ev('content_block_stop', { index: 0 }),
        ev('message_delta', {
          delta: { stop_reason: 'end_turn', stop_sequence: null },
          usage: { output_tokens: 80 },
        }),
        ev('message_stop', {}),
      ].join('');
      return route.fulfill({
        headers: { ...CORS, 'content-type': 'text/event-stream' },
        body,
      });
    }
    await route.fulfill({
      headers: CORS,
      json: {
        id: `msg_${appels.length}`,
        type: 'message',
        role: 'assistant',
        model: corps.model,
        content: [{ type: 'text', text: JSON.stringify(repondre(a)) }],
        stop_reason: 'end_turn',
        stop_sequence: null,
        usage: { input_tokens: 1000, output_tokens: 200 },
      },
    });
  });
  return appels;
}

/** Enregistre la clé factice et accepte l'envoi de données à l'IA. */
export async function activerIa(page: Page) {
  await page.goto('./#/parametres');
  await page.getByLabel('Clé API Anthropic').fill(CLE);
  await page.getByRole('button', { name: 'Enregistrer la clé' }).click();
  await expect(page.getByTestId('cle-masquee')).toBeVisible();
}
