import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import type { Cv } from '../../schema';
import { preparerContenu, SEPARATEUR } from '../pdf/contenu';

/** Polices présentes dans Word, Google Docs et LibreOffice : les polices embarquées du PDF ne le sont pas. */
const POLICES = { classique: 'Cambria', moderne: 'Calibri', compact: 'Calibri' } as const;

const MM = 56.6929; // twips par millimètre
const PAGES = {
  A4: { width: 11906, height: 16838 },
  Letter: { width: 12240, height: 15840 },
} as const;

/**
 * DOCX conforme ATS : une colonne, titres en styles Word, puces natives,
 * ni tableau, ni zone de texte, ni en-tête, ni pied de page, ni image.
 */
export async function genererDocx(cv: Cv): Promise<Uint8Array> {
  const c = preparerContenu(cv);
  const f = cv.format;
  const police = POLICES[f.modele];
  const taille = Math.round(f.taillePolice * 2); // demi-points
  const accent = f.accent.replace('#', '');
  const ligne = Math.round(240 * f.interligne);
  const lang = cv.langue === 'fr' ? 'fr-FR' : 'en-US';

  const corps: Paragraph[] = [];
  if (c.nom)
    corps.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(c.nom)] }));
  if (c.titre)
    corps.push(new Paragraph({ style: 'SousTitreCv', children: [new TextRun(c.titre)] }));
  if (c.contacts.length)
    corps.push(new Paragraph({ children: [new TextRun(c.contacts.join(SEPARATEUR))] }));

  for (const s of c.sections) {
    corps.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(s.titre)] }),
    );
    for (const e of s.entrees) {
      if (e.titre)
        corps.push(
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(e.titre)] }),
        );
      if (e.sousTitre)
        corps.push(new Paragraph({ style: 'Precision', children: [new TextRun(e.sousTitre)] }));
      if (e.paragraphe)
        for (const p of e.paragraphe.split('\n').filter((x) => x.trim()))
          corps.push(new Paragraph({ children: [new TextRun(p)] }));
      for (const p of e.puces ?? [])
        corps.push(
          new Paragraph({
            numbering: { reference: 'puces', level: 0 },
            children: [new TextRun(p)],
          }),
        );
      if (e.ligne) corps.push(new Paragraph({ children: [new TextRun(e.ligne)] }));
    }
  }

  const doc = new Document({
    creator: c.nom || 'CV ATS',
    title: [c.nom, c.titre].filter(Boolean).join(' – ') || cv.nom,
    styles: {
      default: {
        document: {
          run: { font: police, size: taille, language: { value: lang } },
          paragraph: { spacing: { after: 60, line: ligne } },
        },
        title: {
          run: { font: police, size: taille + 16, bold: true, color: '111827' },
          paragraph: { spacing: { after: 40 } },
        },
        heading1: {
          run: { font: police, size: taille + 4, bold: true, color: accent },
          paragraph: {
            spacing: { before: 240, after: 80 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: accent, space: 2 } },
            keepNext: true,
          },
        },
        heading2: {
          run: { font: police, size: taille + 1, bold: true, color: '111827' },
          paragraph: { spacing: { before: 120, after: 0 }, keepNext: true },
        },
      },
      paragraphStyles: [
        {
          id: 'SousTitreCv',
          name: 'Sous-titre CV',
          basedOn: 'Normal',
          run: { size: taille + 4 },
          paragraph: { spacing: { after: 40 } },
        },
        {
          id: 'Precision',
          name: 'Précision',
          basedOn: 'Normal',
          run: { color: '4B5563' },
          paragraph: { keepNext: true },
        },
      ],
    },
    numbering: {
      config: [
        {
          reference: 'puces',
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: '•',
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 360, hanging: 240 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: PAGES[f.page],
            margin: {
              top: Math.round(f.marges * MM),
              bottom: Math.round(f.marges * MM),
              left: Math.round(f.marges * MM),
              right: Math.round(f.marges * MM),
            },
          },
        },
        children: corps,
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  return new Uint8Array(await blob.arrayBuffer());
}
