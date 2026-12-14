import { Icone } from './Icone';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { useRegisterSW } from 'virtual:pwa-register/react';

/** Propose la nouvelle version sans l'imposer : l'ancienne reste active hors ligne. */
export function BandeauMiseAJour({ maj }: { maj: ReturnType<typeof useRegisterSW> }) {
  const { t } = useTranslation();
  const {
    needRefresh: [majDispo, setMajDispo],
    offlineReady: [pretHorsLigne, setPretHorsLigne],
    updateServiceWorker,
  } = maj;

  // Simple information : disparaît seule après quelques secondes.
  useEffect(() => {
    if (!pretHorsLigne || majDispo) return;
    const m = setTimeout(() => setPretHorsLigne(false), 6000);
    return () => clearTimeout(m);
  }, [pretHorsLigne, majDispo, setPretHorsLigne]);

  if (!majDispo && !pretHorsLigne) return null;

  return (
    <div
      id="bandeau-maj"
      tabIndex={-1}
      role="status"
      className="pointer-events-none relative mx-auto my-2 w-[calc(100%-2rem)] max-w-2xl flex flex-wrap items-center gap-2 rounded-xl border border-accent/20 bg-accent-light px-3 py-1 text-[13px] text-indigo-950 sm:text-sm [&_button]:pointer-events-auto"
    >
      <Icone nom={majDispo ? 'actualiser' : 'valider'} className="text-accent" taille={18} />
      <span className="flex-1">{majDispo ? t('maj.disponible') : t('maj.horsLignePret')}</span>
      {majDispo && (
        <button
          type="button"
          className="rounded-md bg-accent px-3 py-1.5 font-medium text-white"
          onClick={() => void updateServiceWorker(true)}
        >
          {t('maj.installer')}
        </button>
      )}
      <button
        type="button"
        className="rounded-md px-1.5 py-1.5 font-semibold text-accent hover:underline"
        onClick={() => {
          setMajDispo(false);
          setPretHorsLigne(false);
        }}
      >
        {majDispo ? t('maj.plusTard') : t('maj.fermer')}
      </button>
    </div>
  );
}
