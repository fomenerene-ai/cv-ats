import { extraireOctets } from '../ats/navigateur';

export type ErreurLecture = 'format' | 'taille' | 'vide' | 'illisible';

export class ErreurImport extends Error {
  code: ErreurLecture;
  constructor(code: ErreurLecture) {
    super(code);
    this.code = code;
  }
}

const TAILLE_MAX = 10 * 1024 * 1024;

/** Lignes de texte d'un CV PDF ou Word. Le fichier ne quitte pas l'appareil. */
export async function lireFichier(f: File): Promise<string[]> {
  if (f.size > TAILLE_MAX) throw new ErreurImport('taille');
  const nom = f.name.toLowerCase();
  const octets = new Uint8Array(await f.arrayBuffer());
  let lignes: string[];
  try {
    if (nom.endsWith('.pdf') || f.type === 'application/pdf') {
      lignes = (await extraireOctets(octets)).lignes.map((l) => l.texte);
    } else if (nom.endsWith('.docx')) {
      // Chargé à la demande : inutile tant qu'on n'importe pas de Word.
      const mammoth = await import('mammoth');
      const r = await mammoth.extractRawText({ arrayBuffer: octets.buffer });
      lignes = r.value.split('\n');
    } else throw new ErreurImport('format');
  } catch (e) {
    throw e instanceof ErreurImport ? e : new ErreurImport('illisible');
  }
  lignes = lignes.map((l) => l.normalize('NFC').replace(/\s+/g, ' ').trim()).filter(Boolean);
  // PDF scanné (image) : aucun texte à lire.
  if (lignes.join('').length < 50) throw new ErreurImport('vide');
  return lignes;
}
