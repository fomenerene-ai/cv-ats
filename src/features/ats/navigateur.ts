import { pdfjs } from '../pdf/pdfjs';
import { extrairePdf, type ExtractionPdf } from './extraction';

/** Lecture ATS du PDF dans le navigateur, avec le même pdfjs que l'aperçu. */
export async function extraireOctets(octets: Uint8Array): Promise<ExtractionPdf> {
  // fontExtraProperties : nécessaire pour lire le nom réel des polices embarquées.
  const tache = pdfjs.getDocument({ data: octets.slice(), fontExtraProperties: true });
  try {
    return await extrairePdf(await tache.promise, pdfjs.OPS, octets.byteLength);
  } finally {
    await tache.destroy();
  }
}
