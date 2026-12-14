import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOutletContext } from 'react-router';
import type { useRegisterSW } from 'virtual:pwa-register/react';
import { Icone } from './Icone';
import { useEnLigne } from './useEnLigne';

// Le numéro du paquet peut rester identique entre deux publications.
const edition = new URL(import.meta.url).pathname.match(/\/index-([\w-]+)\.js$/)?.[1];
type Etat = 'controle' | 'installation' | 'actuelle' | 'indisponible' | 'erreur';

function attendreInstallation(worker: ServiceWorker) {
  return new Promise<void>((resolve, reject) => {
    function terminer() {
      worker.removeEventListener('statechange', verifier);
      clearTimeout(delai);
    }
    function verifier() {
      if (worker.state === 'installing') return;
      terminer();
      if (worker.state === 'redundant') reject(new Error());
      else resolve();
    }
    const delai = window.setTimeout(() => {
      terminer();
      reject(new Error());
    }, 60_000);
    worker.addEventListener('statechange', verifier);
    verifier();
  });
}

export function VersionApplication() {
  const { t } = useTranslation();
  const enLigne = useEnLigne();
  const [disponible, proposer] =
    useOutletContext<ReturnType<typeof useRegisterSW>['needRefresh']>();
  const [etat, setEtat] = useState<Etat | null>(null);
  const occupe = etat === 'controle' || etat === 'installation';

  async function verifier() {
    setEtat('controle');
    try {
      const inscription = await navigator.serviceWorker?.getRegistration();
      if (!inscription?.active) {
        setEtat('indisponible');
        return;
      }
      if (!inscription.waiting && !inscription.installing) await inscription.update();
      if (inscription.installing) {
        setEtat('installation');
        await attendreInstallation(inscription.installing);
      }
      if (inscription.waiting) {
        // Réafficher aussi une mise à jour précédemment reportée. Seul le bandeau l'applique.
        proposer(true);
        setEtat(null);
        requestAnimationFrame(() => document.getElementById('bandeau-maj')?.focus());
      } else {
        setEtat('actuelle');
      }
    } catch {
      setEtat('erreur');
    }
  }

  return (
    <section className="surface p-4 sm:p-6" aria-labelledby="titre-maj">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="titre-bloc" id="titre-maj">
            <Icone nom="actualiser" className={occupe ? 'motion-safe:animate-spin' : ''} />
            {t('maj.titre')}
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            {t('parametres.version', { version: __APP_VERSION__ })}
            {edition && (
              <span className="rounded-md bg-slate-100 px-2 py-1 text-xs">
                {t('maj.build', { id: edition })}
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          className="secondaire max-sm:w-full"
          disabled={!enLigne || occupe}
          onClick={() => void verifier()}
        >
          {t('maj.verifier')}
        </button>
      </div>
      <p
        role="status"
        className={`mt-3 text-sm empty:hidden ${etat === 'erreur' ? 'text-red-700' : 'text-slate-700'}`}
      >
        {!enLigne
          ? t('maj.deconnecte')
          : disponible
            ? t('maj.disponible')
            : etat
              ? t(`maj.${etat}`)
              : ''}
      </p>
    </section>
  );
}
