import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diagnostiquer } from '../../extension/src/diagnostic';
import { extraireOffre } from '../../extension/src/extraire';
import { lienApp, lienDiagnostic, MAX_DIAGNOSTIC } from '../../extension/src/format';
import { decoderDiagnostic, decoderOffre } from '../../src/features/importOffre/format';

const page = (nom: string) =>
  new DOMParser().parseFromString(
    readFileSync(resolve(__dirname, '../fixtures/offres', `${nom}.html`), 'utf8'),
    'text/html',
  );

describe('diagnostic de capture', () => {
  it('LinkedIn connecté : source de chaque champ et sélecteurs trouvés', () => {
    const url = 'https://www.linkedin.com/jobs/collections/recommended/?currentJobId=42&q=secret';
    const doc = page('linkedin-connecte');
    const { offre, rapport } = diagnostiquer(doc, url);
    expect(offre).toEqual(extraireOffre(doc, url));
    expect(rapport).toContain('Site : www.linkedin.com/jobs/collections/recommended/');
    expect(rapport).not.toContain('secret');
    expect(rapport).toMatch(/titre : site, \d+ car\. « Analyste FP&A Senior »/);
    expect(rapport).toContain('Sélecteurs du site :');
    expect(rapport).toMatch(/description #job-details : (trouvé|absent)/);
    expect(rapport).toContain('JSON-LD :');
  });

  it('LinkedIn public : types JSON-LD sans leurs valeurs', () => {
    const { rapport } = diagnostiquer(
      page('linkedin-public'),
      'https://www.linkedin.com/jobs/view/1',
    );
    expect(rapport).toMatch(/"JobPosting" : .*hiringOrganization/);
    expect(rapport).toMatch(/description : jsonld/);
  });

  it('ne contient jamais l’offre complète : 80 caractères au plus par champ', () => {
    const longue = 'Mission confidentielle détaillée. '.repeat(40);
    const doc = new DOMParser().parseFromString(
      `<main><h1 class="job-title">Poste</h1><p>${longue}</p></main>`,
      'text/html',
    );
    const { offre, rapport } = diagnostiquer(doc, 'https://exemple.fr/offre');
    expect(offre.description.length).toBeGreaterThan(1000);
    expect(rapport.length).toBeLessThan(MAX_DIAGNOSTIC);
    for (const l of rapport.split('\n')) expect(l.length).toBeLessThan(200);
    expect(rapport).toContain('Règles du site : aucune');
    expect(rapport).toContain('.job-title');
    expect(rapport).toContain('JSON-LD :\n  aucun');
  });

  it('voyage dans le lien de l’offre, ou seul quand rien n’est trouvé', () => {
    const doc = page('linkedin-connecte');
    const { offre, rapport } = diagnostiquer(doc, 'https://www.linkedin.com/jobs/view/42');
    const recu = decoderOffre(
      lienApp(offre, 'http://x/', rapport).split('#/import-offre/')[1] ?? '',
    );
    expect(recu?.diagnostic).toBe(rapport);
    expect(
      decoderDiagnostic(
        lienDiagnostic(rapport, 'http://x/').split('#/diagnostic-capture/')[1] ?? '',
      ),
    ).toBe(rapport);
    expect(decoderDiagnostic('abime')).toBeNull();
  });
});
