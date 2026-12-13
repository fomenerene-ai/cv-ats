import { useCallback, useRef, useState } from 'react';
import type { z } from 'zod';
import { demanderJson, ErreurIa, type CodeErreurIa } from '../../ai/client';
import type { DefPrompt } from '../../ai/prompts/commun';
import { useIaStore } from '../../store/iaStore';
import { useEnLigne } from '../../app/composants/useEnLigne';

export type RaisonIndispo = 'chargement' | 'sansCle' | 'horsLigne';

/** L'IA est utilisable : clé saisie et réseau disponible. Sinon, la raison à afficher. */
export function useDisponibiliteIa(): RaisonIndispo | null {
  const { charge, cle } = useIaStore();
  const enLigne = useEnLigne();
  if (!charge) return 'chargement';
  if (!cle) return 'sansCle';
  if (!enLigne) return 'horsLigne';
  return null;
}

/** Appel d'une fonction IA : modèle selon le niveau, compteur de tokens mis à jour. */
export async function executer<E, S extends z.ZodType>(
  p: DefPrompt<E, S>,
  entree: E,
  signal?: AbortSignal,
): Promise<z.infer<S>> {
  const { cle, modeles, compter } = useIaStore.getState();
  if (!cle) throw new ErreurIa('sansCle');
  if (!navigator.onLine) throw new ErreurIa('horsLigne');
  const { resultat, conso } = await demanderJson({
    cle,
    modele: modeles[p.niveau],
    effort: p.effort,
    systeme: p.systeme,
    message: p.message(entree),
    schema: p.schema,
    signal,
  });
  await compter(p.id, conso);
  return resultat;
}

export type EtatAction<R> =
  | { etat: 'repos' }
  | { etat: 'encours' }
  | { etat: 'erreur'; code: CodeErreurIa }
  | { etat: 'pret'; resultat: R };

/** Action IA déclenchée par un bouton, annulable. */
export function useActionIa<E, S extends z.ZodType>(p: DefPrompt<E, S>) {
  const [etat, setEtat] = useState<EtatAction<z.infer<S>>>({ etat: 'repos' });
  const controleur = useRef<AbortController | null>(null);
  const lancer = useCallback(
    async (entree: E) => {
      controleur.current?.abort();
      const c = new AbortController();
      controleur.current = c;
      setEtat({ etat: 'encours' });
      try {
        const resultat = await executer(p, entree, c.signal);
        if (!c.signal.aborted) setEtat({ etat: 'pret', resultat });
      } catch (e) {
        if (!c.signal.aborted)
          setEtat({ etat: 'erreur', code: e instanceof ErreurIa ? e.code : 'inconnu' });
      }
    },
    [p],
  );
  const fermer = useCallback(() => {
    controleur.current?.abort();
    setEtat({ etat: 'repos' });
  }, []);
  return { ...etat, lancer, fermer } as EtatAction<z.infer<S>> & {
    lancer: (e: E) => Promise<void>;
    fermer: () => void;
  };
}
