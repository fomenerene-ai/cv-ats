import { useEffect, useState } from 'react';
import type { Cv } from '../../schema';
import { genererPdfCv } from '../pdf/client';
import type { ResultatPdf } from '../pdf/generer';

export type EtatPdf = 'calcul' | 'pret' | 'erreur';

interface Etat {
  pour: Cv | null;
  resultat: ResultatPdf | null;
  erreur: string | null;
}

/**
 * PDF du CV, recalculé après DELAI ms sans modification.
 * L'état « calcul » se déduit : le dernier résultat ne correspond pas au CV affiché.
 */
export function usePdf(cv: Cv | null, delai = 300) {
  const [e, setE] = useState<Etat>({ pour: null, resultat: null, erreur: null });

  useEffect(() => {
    if (!cv) return;
    let actuel = true;
    const minuteur = setTimeout(() => {
      genererPdfCv(cv).then(
        (resultat) => actuel && setE({ pour: cv, resultat, erreur: null }),
        (err: unknown) =>
          actuel &&
          setE((p) => ({
            ...p,
            pour: cv,
            erreur: err instanceof Error ? err.message : String(err),
          })),
      );
    }, delai);
    return () => {
      actuel = false;
      clearTimeout(minuteur);
    };
  }, [cv, delai]);

  const etat: EtatPdf = e.pour !== cv ? 'calcul' : e.erreur ? 'erreur' : 'pret';
  return { resultat: e.resultat, pour: e.pour, etat, erreur: e.erreur };
}
