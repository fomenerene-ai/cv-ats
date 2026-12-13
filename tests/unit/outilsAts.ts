import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { extrairePdf, type ExtractionPdf } from '../../src/features/ats/extraction';

export async function extraire(octets: Uint8Array): Promise<ExtractionPdf> {
  const tache = getDocument({
    data: octets.slice(),
    useSystemFonts: false,
    fontExtraProperties: true,
  });
  try {
    return await extrairePdf(await tache.promise, OPS, octets.byteLength);
  } finally {
    await tache.destroy();
  }
}
