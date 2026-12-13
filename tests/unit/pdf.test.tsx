// @vitest-environment node
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { enregistrerPolices } from '../../src/features/pdf/polices';
import { preparerContenu, texteLineaire } from '../../src/features/pdf/contenu';
import { compterPages, genererPdf, rendrePdf } from '../../src/features/pdf/generer';
import { reglagesInitiaux } from '../../src/features/pdf/reglages';
import type { Cv, FormatCv } from '../../src/schema';
import { cvComplet } from '../fixtures/cvs';

beforeAll(() => {
  enregistrerPolices((f) => resolve(__dirname, '../../public/fonts', f));
});

const MM = 72 / 25.4;
const sansBlancs = (s: string) => s.replace(/\s+/g, '');

async function analyser(octets: Uint8Array) {
  const doc = await getDocument({
    data: octets.slice(),
    useSystemFonts: false,
  }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const [, , largeur, hauteur] = page.view as [number, number, number, number];
    const items = (await page.getTextContent()).items.filter(
      (i): i is TextItem => 'str' in i && i.str.trim() !== '',
    );
    const ops = await page.getOperatorList();
    const images = ops.fnArray.filter((f) =>
      [OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject].includes(f),
    ).length;
    pages.push({ largeur, hauteur, items, images });
  }
  return pages;
}

const MODELES: FormatCv['modele'][] = ['classique', 'moderne', 'compact'];
const LANGUES = ['fr', 'en'] as const;

describe.each(LANGUES)('PDF %s', (langue) => {
  describe.each(MODELES)('modèle %s', (modele) => {
    let cv: Cv;
    let pages: Awaited<ReturnType<typeof analyser>>;

    beforeAll(async () => {
      cv = cvComplet(langue);
      cv.format = { ...cv.format, modele, unePage: false };
      pages = await analyser(await rendrePdf(cv, reglagesInitiaux(cv.format)));
    });

    it('texte extrait identique au contenu, dans l’ordre exact, accents compris', () => {
      const extrait = pages.flatMap((p) => p.items.map((i) => i.str)).join('');
      const attendu = texteLineaire(preparerContenu(cv)).join('');
      expect(sansBlancs(extrait)).toBe(sansBlancs(attendu));
    });

    it('lecture linéaire : chaque ligne suit la précédente vers le bas (une seule colonne)', () => {
      for (const p of pages) {
        let yPrec = Infinity;
        for (const it of p.items) {
          const y = it.transform[5] as number;
          expect(y).toBeLessThanOrEqual(yPrec + 0.5);
          yPrec = y;
        }
      }
    });

    it('aucune image, aucun texte dans les marges haute et basse', () => {
      const marge = cv.format.marges * MM;
      for (const p of pages) {
        expect(p.images).toBe(0);
        for (const it of p.items) {
          const y = it.transform[5] as number;
          expect(y).toBeGreaterThan(marge - 4);
          expect(y).toBeLessThan(p.hauteur - marge);
        }
      }
    });

    it('aucun texte sous 10 pt', () => {
      for (const p of pages)
        for (const it of p.items) {
          const taille = Math.hypot(it.transform[2] as number, it.transform[3] as number);
          expect(taille).toBeGreaterThanOrEqual(9.99);
        }
    });
  });
});

describe('format de date unique', () => {
  const textes = async (cv: Cv) =>
    (await analyser(await rendrePdf(cv, reglagesInitiaux(cv.format))))
      .flatMap((p) => p.items.map((i) => i.str))
      .join(' ');

  it('MM/AAAA : aucun nom de mois', async () => {
    const cv = cvComplet('fr');
    const t = await textes(cv);
    expect(t).toContain('09/2021');
    expect(t).not.toMatch(/\b(janv|févr|mars|avr|juin|juil|août|sept|oct|nov|déc)\.?\s\d{4}/);
  });

  it('mois AAAA : aucune date numérique MM/AAAA', async () => {
    const cv = cvComplet('en');
    const t = await textes(cv);
    expect(t).toContain('Sep 2021');
    expect(t).toContain('Present');
    expect(t).not.toMatch(/\b\d{2}\/\d{4}\b/);
  });
});

describe('photo et ajustement', () => {
  const PIXEL =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  it('la photo, activée en convention FR, est la seule image', async () => {
    const cv = cvComplet('fr');
    cv.format.photo = true;
    cv.coordonnees.photo = PIXEL;
    const pages = await analyser(await rendrePdf(cv, reglagesInitiaux(cv.format)));
    expect(pages.reduce((n, p) => n + p.images, 0)).toBe(1);
  });

  it('la photo est ignorée en convention anglo-saxonne', async () => {
    const cv = cvComplet('en');
    cv.format.photo = true;
    cv.coordonnees.photo = PIXEL;
    const pages = await analyser(await rendrePdf(cv, reglagesInitiaux(cv.format)));
    expect(pages.reduce((n, p) => n + p.images, 0)).toBe(0);
  });

  it('un CV un peu long est resserré sur une page, sans descendre sous 10 pt', async () => {
    const cv = cvComplet('fr');
    cv.format.taillePolice = 12;
    cv.format.interligne = 1.4;
    const exp = cv.sections.find((s) => s.type === 'experience');
    if (exp?.type !== 'experience') throw new Error();
    const modele = exp.items[1];
    if (!modele) throw new Error();
    exp.items.push({ ...modele, id: 'e3' });
    const initial = compterPages(await rendrePdf(cv, reglagesInitiaux(cv.format)));
    expect(initial).toBeGreaterThan(1);
    const r = await genererPdf(cv);
    expect(r.pages).toBe(1);
    expect(r.ajuste).toBe(true);
    expect(r.depasse).toBe(false);
    expect(r.reglages.taillePolice).toBeGreaterThanOrEqual(10);
  });

  it('un CV trop long signale le dépassement au réglage minimal', async () => {
    const cv = cvComplet('fr');
    const exp = cv.sections.find((s) => s.type === 'experience');
    if (exp?.type !== 'experience') throw new Error();
    const modele = exp.items[0];
    if (!modele) throw new Error();
    for (let i = 0; i < 8; i++) exp.items.push({ ...modele, id: `x${i}` });
    const r = await genererPdf(cv);
    expect(r.depasse).toBe(true);
    expect(r.pages).toBeGreaterThan(1);
    expect(r.reglages.taillePolice).toBe(10);
  });
});
