import { create } from 'zustand';
import { coutEstime, MODELES_DEFAUT, type IdModele, type Niveau } from '../ai/modeles';
import type { Consommation } from '../ai/client';
import {
  ecrireCle,
  ecrireConsentement,
  ecrireModeles,
  ecrireUsage,
  lireReglages,
  type Usage,
} from '../ai/reglages';

interface EtatIa {
  charge: boolean;
  cle: string;
  modeles: Record<Niveau, IdModele>;
  usage: Usage;
  consentement: boolean;
  charger: () => Promise<void>;
  definirCle: (cle: string) => Promise<void>;
  definirModele: (niveau: Niveau, modele: IdModele) => Promise<void>;
  compter: (fonction: string, c: Consommation) => Promise<void>;
  remettreUsage: () => Promise<void>;
  accepter: () => Promise<void>;
}

export const useIaStore = create<EtatIa>((set, get) => ({
  charge: false,
  cle: '',
  modeles: MODELES_DEFAUT,
  usage: {},
  consentement: false,
  async charger() {
    set({ ...(await lireReglages()), charge: true });
  },
  async definirCle(cle) {
    const propre = cle.trim();
    await ecrireCle(propre);
    set({ cle: propre });
  },
  async definirModele(niveau, modele) {
    const modeles = { ...get().modeles, [niveau]: modele };
    await ecrireModeles(modeles);
    set({ modeles });
  },
  async compter(fonction, c) {
    const avant = get().usage[fonction] ?? { appels: 0, entree: 0, sortie: 0, cout: 0 };
    const usage = {
      ...get().usage,
      [fonction]: {
        appels: avant.appels + 1,
        entree: avant.entree + c.entree,
        sortie: avant.sortie + c.sortie,
        cout: avant.cout + coutEstime(c.modele, c.entree, c.sortie),
      },
    };
    set({ usage });
    await ecrireUsage(usage);
  },
  async remettreUsage() {
    set({ usage: {} });
    await ecrireUsage({});
  },
  async accepter() {
    await ecrireConsentement();
    set({ consentement: true });
  },
}));
