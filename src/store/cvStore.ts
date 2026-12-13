import { create } from 'zustand';
import { db } from '../db/db';
import { enregistrerCv } from '../db/cvs';
import type { Cv } from '../schema';

export const DELAI_SAUVEGARDE_MS = 500;

export type EtatSauvegarde = 'enregistre' | 'en_attente' | 'erreur';

interface CvStore {
  cv: Cv | null;
  etat: EtatSauvegarde;
  erreur: string | null;
  charger: (id: string) => Promise<boolean>;
  /** Modifie le CV actif ; la sauvegarde part après DELAI_SAUVEGARDE_MS sans nouvelle frappe. */
  modifier: (maj: (cv: Cv) => Cv) => void;
  /** Force l'écriture immédiate de la modification en attente. */
  vider: () => Promise<void>;
  fermer: () => Promise<void>;
}

let minuteur: ReturnType<typeof setTimeout> | null = null;

export const useCvStore = create<CvStore>((set, get) => {
  async function ecrire() {
    minuteur = null;
    const { cv } = get();
    if (!cv) return;
    try {
      await enregistrerCv(cv);
      // Une frappe pendant l'écriture relance le minuteur : l'état reste « en attente ».
      if (!minuteur) set({ etat: 'enregistre', erreur: null });
    } catch (e) {
      set({ etat: 'erreur', erreur: e instanceof Error ? e.message : String(e) });
    }
  }

  return {
    cv: null,
    etat: 'enregistre',
    erreur: null,

    async charger(id) {
      await get().vider();
      const cv = await db.cvs.get(id);
      set({ cv: cv ?? null, etat: 'enregistre', erreur: null });
      return Boolean(cv);
    },

    modifier(maj) {
      const { cv } = get();
      if (!cv) return;
      set({ cv: { ...maj(cv), majLe: new Date().toISOString() }, etat: 'en_attente' });
      if (minuteur) clearTimeout(minuteur);
      minuteur = setTimeout(() => void ecrire(), DELAI_SAUVEGARDE_MS);
    },

    async vider() {
      if (!minuteur) return;
      clearTimeout(minuteur);
      await ecrire();
    },

    async fermer() {
      await get().vider();
      set({ cv: null, etat: 'enregistre', erreur: null });
    },
  };
});

/** Écrit la modification en attente quand l'app passe en arrière-plan ou se ferme. */
export function installerSauvegardeSortie(): () => void {
  const flush = () => void useCvStore.getState().vider();
  const surVisibilite = () => {
    if (document.visibilityState === 'hidden') flush();
  };
  document.addEventListener('visibilitychange', surVisibilite);
  window.addEventListener('pagehide', flush);
  return () => {
    document.removeEventListener('visibilitychange', surVisibilite);
    window.removeEventListener('pagehide', flush);
  };
}
