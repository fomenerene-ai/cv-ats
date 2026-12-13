import { useCallback, useRef, useState } from 'react';
import { ErreurIa, type CodeErreurIa } from '../../ai/client';

export type EtatTache<T> =
  | { etat: 'repos' }
  | { etat: 'encours' }
  | { etat: 'erreur'; code: CodeErreurIa }
  | { etat: 'pret'; resultat: T };

/** Tâche IA annulable : attente, erreur traduite, résultat. */
export function useTache<T>() {
  const [etat, setEtat] = useState<EtatTache<T>>({ etat: 'repos' });
  const ctrl = useRef<AbortController | null>(null);
  const derniere = useRef<((s: AbortSignal) => Promise<T>) | null>(null);
  const lancer = useCallback(async (f: (s: AbortSignal) => Promise<T>) => {
    derniere.current = f;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setEtat({ etat: 'encours' });
    try {
      const resultat = await f(c.signal);
      if (!c.signal.aborted) setEtat({ etat: 'pret', resultat });
    } catch (e) {
      if (!c.signal.aborted)
        setEtat({ etat: 'erreur', code: e instanceof ErreurIa ? e.code : 'inconnu' });
    }
  }, []);
  const reessayer = useCallback(() => {
    if (derniere.current) void lancer(derniere.current);
  }, [lancer]);
  const fermer = useCallback(() => {
    ctrl.current?.abort();
    setEtat({ etat: 'repos' });
  }, []);
  return { etat, lancer, reessayer, fermer };
}
