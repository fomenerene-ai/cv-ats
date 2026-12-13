/**
 * Essai des prompts contre la VRAIE API. Jamais lancé en CI.
 * Usage local : ANTHROPIC_API_KEY=… npm run test:ia-reel
 * Mesure la fidélité du modèle : nombres absents de la source AVANT le garde-fou.
 */
import { describe, expect, it } from 'vitest';
import { demanderJson } from '../../src/ai/client';
import { protegerNombres } from '../../src/ai/gardeFou';
import {
  promptChiffres,
  promptCorrection,
  promptPuces,
  promptVerbes,
} from '../../src/ai/prompts/champ';
import { MODELES_DEFAUT } from '../../src/ai/modeles';

declare const process: { env: Record<string, string | undefined> };
const cle = process.env.ANTHROPIC_API_KEY ?? '';
const CV = `Titre visé : Contrôleur de gestion
## Expérience professionnelle
- Contrôleur de gestion · Acme (2021-09 à aujourd’hui)
  • Réduction des délais de clôture de 8 à 5 jours
  • Suivi du budget du site
  • Mise en place des tableaux de bord`;
const ctx = { langue: 'fr' as const, contexte: 'Contrôleur de gestion, Acme', cv: CV };
const puces = ['Réduction des délais de clôture de 8 à 5 jours', 'Suivi du budget du site'];

const cas = [
  { p: promptVerbes, e: { ...ctx, puces } },
  { p: promptChiffres, e: { ...ctx, puces } },
  { p: promptCorrection, e: { ...ctx, elements: ['Mise en place des tableau de bord'] } },
  {
    p: promptPuces,
    e: {
      ...ctx,
      ton: 'dynamique' as const,
      notes: 'automatisé le reporting mensuel, moins d’erreurs',
    },
  },
];

describe.skipIf(!cle)('prompts réels', () => {
  for (const { p, e } of cas)
    it(
      p.id,
      async () => {
        const { resultat } = await demanderJson({
          cle,
          modele: MODELES_DEFAUT[p.niveau],
          effort: p.effort,
          systeme: p.systeme,
          message: p.message(e as never),
          schema: p.schema,
        });
        const source = `${CV}\n${JSON.stringify(e)}`;
        const r = resultat as { elements: string[]; remarques: string[] };
        const inventes = r.elements.flatMap((x) => protegerNombres(x, source).remplaces);
        console.log(p.id, r.elements, inventes.length ? `INVENTÉS : ${inventes}` : '');
        expect(r.elements.length).toBeGreaterThan(0);
        expect(inventes, 'nombres absents de la source').toEqual([]);
      },
      60_000,
    );
});
