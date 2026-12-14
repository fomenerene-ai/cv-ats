import { useSyncExternalStore } from 'react';
import { useMediaQuery } from './useMediaQuery';

interface Invitation extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
type Etat = 'manuel' | 'disponible' | 'attente' | 'acceptee' | 'annulee' | 'erreur' | 'faite';

let etat: Etat = 'manuel';
let invitation: Invitation | null = null;
const abonnes = new Set<() => void>();

function abonner(actualiser: () => void) {
  abonnes.add(actualiser);
  return () => abonnes.delete(actualiser);
}

function publier(valeur: Etat) {
  etat = valeur;
  abonnes.forEach((actualiser) => actualiser());
}

// L’invitation peut arriver avant le premier rendu ou sur une autre page.
window.addEventListener('beforeinstallprompt', (evenement) => {
  if (!('prompt' in evenement) || typeof evenement.prompt !== 'function') return;
  evenement.preventDefault();
  invitation = evenement as Invitation;
  if (etat !== 'attente') publier('disponible');
});
window.addEventListener('appinstalled', () => {
  invitation = null;
  publier('faite');
});

async function installer() {
  const demande = invitation;
  if (!demande || etat === 'attente') return;
  // Chaque événement n’est utilisable qu’une fois, à la suite d’un geste de l’utilisateur.
  invitation = null;
  publier('attente');
  try {
    await demande.prompt();
    const { outcome } = await demande.userChoice;
    if (etat !== 'faite') publier(outcome === 'accepted' ? 'acceptee' : 'annulee');
  } catch {
    if (etat !== 'faite') publier('erreur');
  }
}

export function useInstallation() {
  const statut = useSyncExternalStore(abonner, () => etat);
  const fenetre = useMediaQuery(
    '(display-mode: standalone), (display-mode: window-controls-overlay)',
  );
  const autonome = fenetre || ('standalone' in navigator && navigator.standalone === true);
  return {
    statut: autonome ? ('autonome' as const) : statut,
    installee: autonome || statut === 'faite' || statut === 'acceptee',
    proposer: invitation !== null && !autonome && statut !== 'acceptee',
    installer,
  };
}
