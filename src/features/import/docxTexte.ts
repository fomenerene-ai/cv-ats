/** Lignes lisibles d'un HTML produit par mammoth : paragraphes, titres et puces « • ». */
export function htmlEnLignes(html: string): string[] {
  return html
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/(p|h\d|li|tr)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
    .split('\n');
}

/** Un DOCX en lignes : les puces natives de Word restent des puces. */
export async function lignesDocx(octets: ArrayBuffer | Uint8Array): Promise<string[]> {
  const mammoth = (await import('mammoth')).default;
  const entree =
    octets instanceof Uint8Array && typeof Buffer !== 'undefined'
      ? { buffer: Buffer.from(octets) }
      : { arrayBuffer: octets instanceof Uint8Array ? octets.slice().buffer : octets };
  const r = await mammoth.convertToHtml(entree as { arrayBuffer: ArrayBuffer });
  return htmlEnLignes(r.value);
}
