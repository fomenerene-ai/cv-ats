import { useEffect, useRef, useState } from 'react';
import { enregistrerOffre, lireOffre } from '../../db/offres';
import { nouvelId, type Cv, type Offre } from '../../schema';
import { useCvStore } from '../../store/cvStore';

export type ChampsOffre = Pick<
  Offre,
  'titre' | 'entreprise' | 'texte' | 'motsClesIa' | 'utiliserIa'
>;
type Champs = ChampsOffre;
const VIDE: Champs = { titre: '', entreprise: '', texte: '' };

/**
 * Offre liée au CV (table offres, champ offreLiee). Saisie immédiate,
 * enregistrement local après 500 ms de pause.
 */
export function useOffre(cv: Cv | null) {
  const lien = cv?.offreLiee ?? null;
  const [etat, setEtat] = useState<{ pour: string | null; offre: Offre | null }>({
    pour: null,
    offre: null,
  });
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Offre créée ici : l'état local est en avance sur la base, on ne la relit pas.
  const creeeIci = useRef<string | null>(null);

  useEffect(() => {
    if (!lien || creeeIci.current === lien) return;
    let actuel = true;
    void lireOffre(lien).then((o) => actuel && setEtat({ pour: lien, offre: o ?? null }));
    return () => {
      actuel = false;
    };
  }, [lien]);

  useEffect(() => () => clearTimeout(minuteur.current), []);

  const offre = lien && etat.pour === lien ? etat.offre : null;
  const champs: Champs = offre ?? VIDE;

  const maj = (patch: Partial<Champs>) => {
    const id = offre?.id ?? lien ?? nouvelId('o');
    const suivante: Offre = {
      ...VIDE,
      ...offre,
      ...patch,
      id,
      url: offre?.url ?? '',
      creeLe: offre?.creeLe ?? new Date().toISOString(),
    };
    creeeIci.current = id;
    setEtat({ pour: id, offre: suivante });
    if (!lien) useCvStore.getState().modifier((x) => ({ ...x, offreLiee: id }));
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => void enregistrerOffre(suivante), 500);
  };

  return { champs, maj };
}
