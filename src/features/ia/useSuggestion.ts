import { useCallback, useRef, useState } from 'react';
import { ErreurIa, type CodeErreurIa } from '../../ai/client';
import type { Suggestion } from './PanneauSuggestion';
import { suggerer, type Demande } from './suggestions';

export type EtatSuggestion =
  | { etat: 'repos' }
  | { etat: 'encours'; demande: Demande }
  | { etat: 'erreur'; demande: Demande; code: CodeErreurIa }
  | { etat: 'pret'; demande: Demande; suggestion: Suggestion };

/** Cycle d'une suggestion : appel annulable, erreur traduite, résultat à valider. */
export function useSuggestion() {
  const [etat, setEtat] = useState<EtatSuggestion>({ etat: 'repos' });
  const ctrl = useRef<AbortController | null>(null);
  const lancer = useCallback(async (demande: Demande) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setEtat({ etat: 'encours', demande });
    try {
      const suggestion = await suggerer(demande, c.signal);
      if (!c.signal.aborted) setEtat({ etat: 'pret', demande, suggestion });
    } catch (e) {
      if (!c.signal.aborted)
        setEtat({ etat: 'erreur', demande, code: e instanceof ErreurIa ? e.code : 'inconnu' });
    }
  }, []);
  const fermer = useCallback(() => {
    ctrl.current?.abort();
    setEtat({ etat: 'repos' });
  }, []);
  return { etat, lancer, fermer };
}
