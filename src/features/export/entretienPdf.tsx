import { pdf } from '@react-pdf/renderer';
import type { FormatCv } from '../../schema';
import { DocumentEntretien } from './DocumentEntretien';

/** Rendu PDF de la fiche d'entretien. Les polices doivent être enregistrées avant l'appel. */
export async function rendreEntretien(
  titre: string,
  texte: string,
  format: FormatCv,
  langue: 'fr' | 'en',
): Promise<Uint8Array> {
  const blob = await pdf(
    <DocumentEntretien titre={titre} texte={texte} format={format} langue={langue} />,
  ).toBlob();
  return new Uint8Array(await blob.arrayBuffer());
}
