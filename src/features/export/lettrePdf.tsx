import { pdf } from '@react-pdf/renderer';
import type { FormatCv } from '../../schema';
import { DocumentLettre } from './DocumentLettre';
import type { ContenuLettre } from './lettre';

/** Rendu PDF de la lettre. Les polices doivent être enregistrées avant l'appel. */
export async function rendreLettre(
  l: ContenuLettre,
  format: FormatCv,
  langue: 'fr' | 'en',
): Promise<Uint8Array> {
  const blob = await pdf(<DocumentLettre l={l} format={format} langue={langue} />).toBlob();
  return new Uint8Array(await blob.arrayBuffer());
}
