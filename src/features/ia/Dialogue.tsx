import { Icone } from '../../app/composants/Icone';
import { useTranslation } from 'react-i18next';
import { useLayoutEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { boutonPrincipal, boutonSecondaire } from '../editeur/champs/styles';

interface Action {
  libelle: string;
  onClick: () => void;
  principal?: boolean;
  desactive?: boolean;
}

/** Fenêtre modale accessible : focus initial, Échap pour fermer, focus rendu à la fermeture. */
export function Dialogue({
  titre,
  children,
  actions,
  onFermer,
  icone = 'ia',
}: {
  /** Icône d'en-tête : l'IA par défaut ; une autre pour les fenêtres sans IA. */
  icone?: Parameters<typeof Icone>[0]['nom'];
  titre: string;
  children: ReactNode;
  actions: Action[];
  onFermer: () => void;
}) {
  const id = useId();
  const { t } = useTranslation();
  const boite = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const fenetre = boite.current;
    if (!fenetre) return;
    fenetre.showModal();
    // Fermer avant le retrait du DOM permet au navigateur de rendre le focus.
    return () => fenetre.close();
  }, []);
  return createPortal(
    <dialog
      ref={boite}
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onFermer();
      }}
      className="fixed inset-0 m-auto mb-0 max-h-[94dvh] w-full max-w-2xl overflow-hidden rounded-t-[22px] bg-white text-slate-900 shadow-2xl backdrop:bg-indigo-950/40 backdrop:backdrop-blur-xs open:flex open:flex-col sm:mb-auto sm:rounded-[22px]"
    >
      <div className="flex items-center gap-3 border-b border-slate-200 bg-linear-to-r from-[#f6f4ff] to-white px-4 py-3 sm:px-6">
        <span
          className={`rounded-xl p-2 ${icone === 'ia' ? 'bg-violet-100 text-violet-800' : 'bg-accent-light text-accent'}`}
        >
          <Icone nom={icone} />
        </span>
        <h2 id={id} className="flex-1 text-lg font-bold">
          {titre}
        </h2>
        <button
          type="button"
          className="grid place-items-center rounded-xl text-slate-600 hover:bg-slate-100"
          aria-label={t('ia.quitter')}
          onClick={onFermer}
        >
          <Icone nom="fermer" />
        </button>
      </div>
      <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4 text-sm leading-relaxed sm:p-6">
        {children}
      </div>
      <div className="flex max-h-[38dvh] shrink-0 flex-wrap justify-end gap-2 overflow-auto border-t border-slate-200 bg-slate-50 p-4 sm:px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {actions.map((a) => (
          <button
            key={a.libelle}
            type="button"
            className={a.principal ? boutonPrincipal : boutonSecondaire}
            disabled={a.desactive}
            onClick={a.onClick}
          >
            {a.libelle}
          </button>
        ))}
      </div>
    </dialog>,
    document.body,
  );
}
