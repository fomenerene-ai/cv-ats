import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';

/** Codes d'opérateurs pdfjs utiles (identiques dans les builds navigateur et Node). */
export interface OpsPdf {
  setFont: number;
  paintImageXObject: number;
  paintInlineImageXObject: number;
  paintImageMaskXObject: number;
  constructPath: number;
}

export interface Fragment {
  page: number;
  x: number;
  y: number;
  largeur: number;
  taille: number;
  texte: string;
}

export interface LignePdf {
  page: number;
  y: number;
  texte: string;
}

/** Ce qu'un ATS « voit » du PDF : texte brut et indices de mise en page. */
export interface ExtractionPdf {
  pages: number;
  hauteurPage: number;
  octets: number;
  lignes: LignePdf[];
  texte: string;
  fragments: Fragment[];
  polices: string[];
  images: number;
  formes: number;
  /** Nombre de remontées franches dans le flux de lecture (signe de colonnes). */
  remontees: number;
  /** Lignes situées tout en haut ou tout en bas de page (zone d'en-tête et de pied). */
  lignesEnMarge: string[];
  /** Lignes répétées au même endroit sur plusieurs pages. */
  lignesRepetees: string[];
  /** Caractères illisibles (remplacement, zone privée Unicode). */
  caracteresIllisibles: number;
}

/** Zone d'en-tête et de pied : 3 % de la hauteur, sous la marge minimale de l'éditeur (10 mm). */
const ZONE_MARGE = 0.03;

const nettoyerPolice = (nom: string) =>
  nom
    .replace(/^[A-Z]{6}\+/, '')
    .replace(/[-,](Regular|Bold|Italic|It|BoldItalic|Medium|Light|Semibold)$/i, '');

export async function extrairePdf(
  doc: PDFDocumentProxy,
  ops: OpsPdf,
  octets: number,
): Promise<ExtractionPdf> {
  const fragments: Fragment[] = [];
  const polices = new Set<string>();
  let images = 0;
  let formes = 0;
  let hauteurPage = 0;

  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const vue = page.view as [number, number, number, number];
    hauteurPage = vue[3] - vue[1];
    const contenu = await page.getTextContent();
    for (const it of contenu.items) {
      if (!('str' in it)) continue;
      const t = it as TextItem;
      if (t.str === '') continue;
      fragments.push({
        page: n,
        x: t.transform[4] as number,
        y: t.transform[5] as number,
        largeur: t.width,
        taille: Math.hypot(t.transform[2] as number, t.transform[3] as number),
        texte: t.str,
      });
    }
    const liste = await page.getOperatorList();
    for (let i = 0; i < liste.fnArray.length; i++) {
      const f = liste.fnArray[i];
      if (f === ops.setFont) {
        const id = (liste.argsArray[i] as [string])[0];
        try {
          const police = page.commonObjs.get(id) as { name?: string } | undefined;
          if (police?.name) polices.add(nettoyerPolice(police.name));
        } catch {
          // police non résolue : ignorée
        }
      } else if (
        f === ops.paintImageXObject ||
        f === ops.paintInlineImageXObject ||
        f === ops.paintImageMaskXObject
      ) {
        images++;
      } else if (f === ops.constructPath) {
        formes++;
      }
    }
  }

  // Regroupement en lignes, dans l'ordre du flux (celui que lit un ATS).
  const lignes: LignePdf[] = [];
  let courante: { page: number; y: number; texte: string; finX: number } | null = null;
  for (const f of fragments) {
    if (f.texte.trim() === '' && courante) {
      courante.texte += ' ';
      continue;
    }
    if (courante && courante.page === f.page && Math.abs(courante.y - f.y) < 2) {
      const espace = f.x - courante.finX > 1 && !courante.texte.endsWith(' ') ? ' ' : '';
      courante.texte += espace + f.texte;
      courante.finX = f.x + f.largeur;
    } else {
      if (courante)
        lignes.push({ page: courante.page, y: courante.y, texte: courante.texte.trim() });
      courante = { page: f.page, y: f.y, texte: f.texte, finX: f.x + f.largeur };
    }
  }
  if (courante) lignes.push({ page: courante.page, y: courante.y, texte: courante.texte.trim() });
  const lignesUtiles = lignes.filter((l) => l.texte !== '');

  // Remontées : une ligne nettement plus haute que la précédente sur la même page.
  let remontees = 0;
  for (let i = 1; i < lignesUtiles.length; i++) {
    const a = lignesUtiles[i - 1] as LignePdf;
    const b = lignesUtiles[i] as LignePdf;
    if (a.page === b.page && b.y > a.y + 20) remontees++;
  }

  const zone = hauteurPage * ZONE_MARGE;
  const lignesEnMarge = lignesUtiles
    .filter((l) => l.y < zone || l.y > hauteurPage - zone)
    .map((l) => l.texte);

  const parTexte = new Map<string, Set<number>>();
  for (const l of lignesUtiles) {
    const cle = `${Math.round(l.y)}|${l.texte.replace(/\d+/g, '#')}`;
    if (!parTexte.has(cle)) parTexte.set(cle, new Set());
    parTexte.get(cle)?.add(l.page);
  }
  const lignesRepetees =
    doc.numPages > 1
      ? [...parTexte.entries()].filter(([, p]) => p.size > 1).map(([k]) => k.split('|')[1] ?? '')
      : [];

  const texte = lignesUtiles.map((l) => l.texte).join('\n');
  const caracteresIllisibles = (texte.match(/[\uFFFD\uE000-\uF8FF]/g) ?? []).length;

  return {
    pages: doc.numPages,
    hauteurPage,
    octets,
    lignes: lignesUtiles,
    texte,
    fragments,
    polices: [...polices].sort(),
    images,
    formes,
    remontees,
    lignesEnMarge,
    lignesRepetees,
    caracteresIllisibles,
  };
}
