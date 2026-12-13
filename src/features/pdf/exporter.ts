import type { Cv } from '../../schema';
import { nomFichierPdf } from './nomFichier';

/**
 * Télécharge le PDF. Sur mobile, propose le menu de partage quand il accepte les fichiers :
 * c'est le seul moyen fiable d'enregistrer un fichier depuis une PWA installée sur iPhone.
 */
export async function telechargerPdf(
  cv: Cv,
  octets: Uint8Array,
): Promise<'partage' | 'telechargement'> {
  const nom = nomFichierPdf(cv);
  const fichier = new File([octets as BlobPart], nom, { type: 'application/pdf' });
  const tactile = window.matchMedia?.('(pointer: coarse)').matches;
  if (tactile && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: nom });
      return 'partage';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'partage';
    }
  }
  const url = URL.createObjectURL(fichier);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'telechargement';
}
