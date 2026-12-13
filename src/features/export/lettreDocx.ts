import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import type { FormatCv } from '../../schema';
import type { ContenuLettre } from './lettre';

const POLICES = { classique: 'Cambria', moderne: 'Calibri', compact: 'Calibri' } as const;
const MM = 56.6929;
const PAGES = {
  A4: { width: 11906, height: 16838 },
  Letter: { width: 12240, height: 15840 },
} as const;

/** Lettre en .docx : paragraphes simples, ni tableau, ni en-tête, ni pied de page. */
export async function genererLettreDocx(
  l: ContenuLettre,
  format: FormatCv,
  langue: 'fr' | 'en',
): Promise<Uint8Array> {
  const taille = Math.round(Math.max(format.taillePolice, 10.5) * 2);
  const accent = format.accent.replace('#', '');
  const p = (
    texte: string,
    o: { avant?: number; apres?: number; gras?: boolean; droite?: boolean } = {},
  ) =>
    new Paragraph({
      alignment: o.droite ? AlignmentType.RIGHT : undefined,
      spacing: { before: o.avant ?? 0, after: o.apres ?? 0 },
      children: [new TextRun({ text: texte, bold: o.gras })],
    });
  const corps: Paragraph[] = [];
  if (l.nom)
    corps.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(l.nom)] }));
  if (l.contacts.length) corps.push(p(l.contacts.join(' | ')));
  corps.push(p(l.lieuDate, { avant: 480, droite: true }));
  if (l.objet) corps.push(p(l.objet, { avant: 360, gras: true }));
  l.paragraphes.forEach((x, i) => corps.push(p(x, { avant: i === 0 ? 360 : 0, apres: 200 })));
  if (l.signature) corps.push(p(l.signature, { avant: 360 }));

  const doc = new Document({
    creator: 'CV ATS',
    title: l.objet || l.nom,
    styles: {
      default: {
        document: {
          run: {
            font: POLICES[format.modele],
            size: taille,
            language: { value: langue === 'fr' ? 'fr-FR' : 'en-US' },
          },
          paragraph: { spacing: { line: Math.round(240 * Math.max(format.interligne, 1.15)) } },
        },
        title: {
          run: {
            font: POLICES[format.modele],
            size: Math.round(taille * 1.6),
            bold: true,
            color: format.modele === 'moderne' ? accent : '111111',
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: PAGES[format.page],
            margin: {
              top: Math.round(Math.max(format.marges, 20) * MM),
              bottom: Math.round(Math.max(format.marges, 20) * MM),
              left: Math.round(Math.max(format.marges, 20) * MM),
              right: Math.round(Math.max(format.marges, 20) * MM),
            },
          },
        },
        children: corps,
      },
    ],
  });
  return new Uint8Array(await (await Packer.toBlob(doc)).arrayBuffer());
}
