import * as pdfjs from 'pdfjs-dist';
import urlTravailleur from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = urlTravailleur;

export { pdfjs };

/** Nombre approximatif de lignes au-delà de la première page. */
export async function lignesEnTrop(doc: pdfjs.PDFDocumentProxy): Promise<number> {
  let lignes = 0;
  for (let n = 2; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const ys = new Set<number>();
    for (const it of (await page.getTextContent()).items) {
      if ('str' in it && it.str.trim()) ys.add(Math.round(it.transform[5] as number));
    }
    lignes += ys.size;
  }
  return lignes;
}
