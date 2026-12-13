import { useEffect, useId, useRef, type ReactNode } from 'react';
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
}: {
  titre: string;
  children: ReactNode;
  actions: Action[];
  onFermer: () => void;
}) {
  const id = useId();
  const boite = useRef<HTMLDivElement>(null);
  const fermer = useRef(onFermer);
  useEffect(() => {
    fermer.current = onFermer;
  });
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null;
    boite.current?.focus();
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && fermer.current();
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('keydown', echap);
      avant?.focus?.();
    };
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center">
      <div
        ref={boite}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-xl bg-white p-4 shadow-xl outline-none sm:rounded-xl"
      >
        <h2 id={id} className="mb-3 text-lg font-semibold">
          {titre}
        </h2>
        <div className="space-y-3 text-sm">{children}</div>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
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
      </div>
    </div>,
    document.body,
  );
}
