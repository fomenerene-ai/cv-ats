import { Font } from '@react-pdf/renderer';
import type { FormatCv } from '../../schema';

export const FAMILLES: Record<FormatCv['modele'], { famille: string; fichiers: [string, string] }> =
  {
    classique: {
      famille: 'SourceSerif4',
      fichiers: ['SourceSerif4-Regular.ttf', 'SourceSerif4-Bold.ttf'],
    },
    moderne: {
      famille: 'SourceSans3',
      fichiers: ['SourceSans3-Regular.ttf', 'SourceSans3-Bold.ttf'],
    },
    compact: { famille: 'Carlito', fichiers: ['Carlito-Regular.ttf', 'Carlito-Bold.ttf'] },
  };

let enregistrees = false;

/**
 * Déclare les polices embarquées. `source` transforme un nom de fichier en URL (navigateur)
 * ou en chemin (tests Node). Désactive la césure : un mot coupé gêne la lecture des ATS.
 */
export function enregistrerPolices(source: (fichier: string) => string): void {
  if (enregistrees) return;
  for (const { famille, fichiers } of Object.values(FAMILLES)) {
    Font.register({
      family: famille,
      fonts: [
        { src: source(fichiers[0]), fontWeight: 'normal' },
        { src: source(fichiers[1]), fontWeight: 'bold' },
      ],
    });
  }
  Font.registerHyphenationCallback((mot) => [mot]);
  enregistrees = true;
}
