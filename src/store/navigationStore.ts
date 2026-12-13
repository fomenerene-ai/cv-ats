import { create } from 'zustand';
import type { Cible } from '../features/ats/types';

interface EtatNavigation {
  /** Champ à atteindre dans l'éditeur, posé par le rapport d'analyse. */
  cible: Cible | null;
  /** Incrémenté à chaque demande : deux clics sur le même point relancent la navigation. */
  jeton: number;
  aller: (cible: Cible) => void;
  terminer: () => void;
}

export const useNavigationStore = create<EtatNavigation>((set) => ({
  cible: null,
  jeton: 0,
  aller: (cible) => set((e) => ({ cible, jeton: e.jeton + 1 })),
  terminer: () => set({ cible: null }),
}));
