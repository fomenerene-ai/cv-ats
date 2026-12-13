import { useEffect } from 'react';
import { useNavigationStore } from '../../store/navigationStore';
import { idChamp } from './types';

/**
 * Place le curseur dans le champ demandé par le rapport. Le champ peut n'apparaître
 * qu'après le changement d'onglet et l'ouverture de sa section : on réessaie
 * pendant quelques images, puis on abandonne sans erreur.
 */
export function useAllerAuChamp(pret: unknown) {
  const { cible, jeton, terminer } = useNavigationStore();
  useEffect(() => {
    if (!cible) return;
    const id = idChamp(cible);
    let essais = 0;
    let image = 0;
    const tenter = () => {
      const el = document.getElementById(id);
      if (el) {
        // Ouvre les éléments repliés qui contiennent le champ.
        for (let p = el.parentElement; p; p = p.parentElement)
          if (p instanceof HTMLDetailsElement && !p.open) p.open = true;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.focus({ preventScroll: true });
        terminer();
        return;
      }
      if (++essais < 30) image = requestAnimationFrame(tenter);
      else terminer();
    };
    image = requestAnimationFrame(tenter);
    return () => cancelAnimationFrame(image);
  }, [cible, jeton, pret, terminer]);
}
