import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decompressFromEncodedURIComponent } from 'lz-string';
import { describe, expect, it } from 'vitest';
import { extraireOffre, texteDe } from '../../extension/src/extraire';
import { encoderOffre, lienApp } from '../../extension/src/format';

const page = (nom: string) =>
  new DOMParser().parseFromString(
    readFileSync(resolve(__dirname, '../fixtures/offres', `${nom}.html`), 'utf8'),
    'text/html',
  );

describe('capture d’offre : quatre sites et repli général', () => {
  it('LinkedIn public : JSON-LD, description HTML échappée', () => {
    const o = extraireOffre(page('linkedin-public'), 'https://www.linkedin.com/jobs/view/123');
    expect(o).toMatchObject({
      titre: 'Contrôleur de gestion H/F',
      entreprise: 'Acme Industrie',
      lieu: 'Lyon, Auvergne-Rhône-Alpes, FR',
      source: 'jsonld',
    });
    expect(o.description).toContain('• Clôtures mensuelles');
    expect(o.description).toContain('maîtrise de SAP et Power BI');
    expect(o.description).not.toMatch(/<|&lt;/);
  });

  it('LinkedIn connecté : sélecteurs du site, sans navigation ni encarts', () => {
    const o = extraireOffre(
      page('linkedin-connecte'),
      'https://www.linkedin.com/jobs/collections/recommended/?currentJobId=42',
    );
    expect(o).toMatchObject({
      titre: 'Analyste FP&A Senior',
      entreprise: 'Northwind Traders',
      lieu: 'Paris, Île-de-France, France',
      source: 'site',
    });
    expect(o.description).toContain('• Reporting mensuel au comité de direction');
    expect(o.description).not.toContain('Personnes que vous connaissez');
  });

  it('Indeed : sélecteurs du site', () => {
    const o = extraireOffre(page('indeed'), 'https://fr.indeed.com/viewjob?jk=abc');
    expect(o).toMatchObject({
      titre: 'Auditeur interne F/H - job post',
      entreprise: 'Groupe Durand',
      lieu: '69003 Lyon',
      source: 'site',
    });
    expect(o.description).toContain('• Cartographie des risques');
  });

  it('Welcome to the Jungle : JSON-LD dans @graph, plusieurs lieux', () => {
    const o = extraireOffre(
      page('wttj'),
      'https://www.welcometothejungle.com/fr/companies/pennylane/jobs/data-analyst',
    );
    expect(o).toMatchObject({
      titre: 'Data Analyst Finance',
      entreprise: 'Pennylane',
      lieu: 'Paris, FR ; Nantes, FR',
      source: 'jsonld',
    });
    expect(o.description).toContain('• SQL et Python au quotidien');
  });

  it('APEC : sélecteurs du site', () => {
    const o = extraireOffre(
      page('apec'),
      'https://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/1',
    );
    expect(o).toMatchObject({
      titre: 'Responsable comptable H/F',
      entreprise: 'Cabinet Martin & Associés',
      lieu: 'Bordeaux - 33',
      source: 'site',
    });
    expect(o.description).toContain('DSCG ou équivalent');
  });

  it('site inconnu, JSON-LD invalide : bloc principal, sans en-tête ni pied de page', () => {
    const o = extraireOffre(page('generique'), 'https://carrieres.exemple.fr/offre/9');
    expect(o.source).toBe('page');
    expect(o.titre).toBe('Chargé de trésorerie (H/F)');
    expect(o.description).toContain('relations bancaires');
    expect(o.description).not.toContain('© Société Exemple');
  });

  it('une sélection volontaire l’emporte sur la page', () => {
    const sel = 'Offre sélectionnée à la main. '.repeat(10);
    const o = extraireOffre(page('indeed'), 'https://fr.indeed.com/viewjob?jk=abc', sel);
    expect(o.source).toBe('selection');
    expect(o.description).toBe(sel.trim());
    expect(o.titre).toBe('Auditeur interne F/H - job post');
  });

  it('page sans offre : description vide, pas de source', () => {
    const d = new DOMParser().parseFromString('<p>Bonjour</p>', 'text/html');
    expect(extraireOffre(d, 'https://exemple.fr').source).toBeNull();
  });

  it('texte lisible : scripts et boutons ignorés', () => {
    const d = new DOMParser().parseFromString(
      '<div>Un<script>x()</script><button>Postuler</button><p>Deux</p></div>',
      'text/html',
    );
    expect(texteDe(d.body)).toBe('Un\nDeux');
  });
});

describe('lien vers l’app', () => {
  it('compact, compressé, vers l’app seulement', () => {
    const o = { titre: 'T', entreprise: 'E', lieu: 'L', description: 'D é', url: 'https://x.fr' };
    expect(JSON.parse(decompressFromEncodedURIComponent(encoderOffre(o)) ?? '')).toEqual([
      1,
      'T',
      'E',
      'L',
      'D é',
      'https://x.fr',
    ]);
    expect(lienApp(o)).toMatch(/^https:\/\/fomenerene-ai\.github\.io\/cv-ats\/#\/import-offre\//);
  });
});
