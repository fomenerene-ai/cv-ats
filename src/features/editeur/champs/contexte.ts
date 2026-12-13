import { createContext, useContext, useId } from 'react';

/**
 * Préfixe des identifiants de champs (« champ-coord », « champ-<section>-<élément> »).
 * Avec un nom de champ, l'identifiant suit la convention idChamp de l'analyse ATS,
 * ce qui permet au rapport de placer le curseur dans le bon champ.
 */
export const ContexteChamp = createContext<string | null>(null);

export function useIdChamp(nom?: string): string {
  const prefixe = useContext(ContexteChamp);
  const auto = useId();
  return prefixe && nom ? `${prefixe}-${nom}` : auto;
}
