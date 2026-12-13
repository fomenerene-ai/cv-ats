import { useEffect, useMemo, useState } from 'react';
import type { Cv } from '../../schema';
import type { ResultatPdf } from '../pdf/generer';
import { analyser, type Analyse } from './analyser';
import type { ExtractionPdf } from './extraction';
import type { MotCle } from './offre';
import { extraireOctets } from './navigateur';

interface Lecture {
  pour: ResultatPdf | null;
  extraction: ExtractionPdf | null;
  erreur: string | null;
}

/**
 * Analyse ATS du PDF déjà généré pour l'aperçu (un seul rendu partagé).
 * L'offre modifie seulement la correspondance : pas de nouvelle lecture du PDF.
 */
export function useAnalyse(
  cv: Cv | null,
  resultat: ResultatPdf | null,
  offre: string,
  enrichis?: MotCle[],
) {
  const [lecture, setLecture] = useState<Lecture>({ pour: null, extraction: null, erreur: null });

  useEffect(() => {
    if (!resultat) return;
    let actuel = true;
    extraireOctets(resultat.octets).then(
      (extraction) => actuel && setLecture({ pour: resultat, extraction, erreur: null }),
      (e: unknown) =>
        actuel &&
        setLecture({
          pour: resultat,
          extraction: null,
          erreur: e instanceof Error ? e.message : String(e),
        }),
    );
    return () => {
      actuel = false;
    };
  }, [resultat]);

  const analyse = useMemo<Analyse | null>(
    () => (cv && lecture.extraction ? analyser(cv, lecture.extraction, offre, enrichis) : null),
    [cv, lecture.extraction, offre, enrichis],
  );
  const calcul = !!resultat && lecture.pour !== resultat;
  return { analyse, calcul, erreur: lecture.erreur };
}
