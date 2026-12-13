// @vitest-environment node
import { resolve } from 'node:path';
import mammoth from 'mammoth';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { beforeAll, describe, expect, it } from 'vitest';
import { rendreLettre } from '../../src/features/export/lettrePdf';
import { contenuLettre, nomFichierLettre, texteLettre } from '../../src/features/export/lettre';
import { genererLettreDocx } from '../../src/features/export/lettreDocx';
import { enregistrerPolices } from '../../src/features/pdf/polices';
import { cvComplet } from '../fixtures/cvs';

beforeAll(() => {
  enregistrerPolices((f) => resolve(__dirname, '../../public/fonts', f));
});

const TEXTE = `Madame, Monsieur,

Contrôleuse de gestion depuis six ans, je souhaite rejoindre votre direction financière.

J'ai réduit les délais de clôture de 8 à 5 jours.

Je vous prie d'agréer mes salutations distinguées.`;

const sansBlancs = (s: string) => s.replace(/\s+/g, '');
const QUAND = new Date('2026-12-13T10:00:00Z');

describe('lettre de motivation', () => {
  const cv = cvComplet('fr');
  const l = contenuLettre(cv, TEXTE, 'Contrôleur de gestion', QUAND);

  it('reprend nom et coordonnées du CV, objet, paragraphes, signature', () => {
    expect(l.nom).toBe(cv.coordonnees.nom);
    expect(l.lieuDate).toMatch(/le 13 décembre 2026$/);
    expect(l.objet).toBe('Objet : candidature au poste de Contrôleur de gestion');
    expect(l.paragraphes).toHaveLength(4);
    expect(l.signature).toBe(cv.coordonnees.nom);
  });

  it('PDF : texte extrait identique, une page, aucun élément fixe', async () => {
    const octets = await rendreLettre(l, cv.format, 'fr');
    const doc = await getDocument({ data: octets.slice(), useSystemFonts: false }).promise;
    expect(doc.numPages).toBe(1);
    const page = await doc.getPage(1);
    const texte = (await page.getTextContent()).items
      .filter((i): i is TextItem => 'str' in i)
      .map((i) => i.str)
      .join('');
    expect(sansBlancs(texte)).toBe(sansBlancs(texteLettre(l)));
  });

  it('Word : texte relu identique', async () => {
    const octets = await genererLettreDocx(l, cv.format, 'fr');
    const lu = (await mammoth.extractRawText({ buffer: Buffer.from(octets) })).value;
    expect(sansBlancs(lu)).toBe(sansBlancs(texteLettre(l)));
  });

  it('anglais et nom de fichier', () => {
    const en = cvComplet('en');
    const le = contenuLettre(en, 'Dear Hiring Manager,\n\nBody.', 'Analyst', QUAND);
    expect(le.lieuDate).toBe('December 13, 2026');
    expect(le.objet).toBe('Re: Application for Analyst');
    expect(nomFichierLettre(en, 'Acme & Co', 'pdf')).toMatch(/_Cover_Letter_Acme_Co\.pdf$/);
  });
});
