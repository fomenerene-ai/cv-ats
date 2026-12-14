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
      className="pointer-events-none relative mx-auto my-2 w-[calc(100%-2rem)] max-w-2xl flex flex-wrap items-center gap-3 rounded-lg bg-slate-900/95 p-3 text-sm text-white shadow-lg [&_button]:pointer-events-auto"
    >
      <span className="flex-1">{majDispo ? t('maj.disponible') : t('maj.horsLignePret')}</span>
      {majDispo && (
        <button
          type="button"
          className="rounded-md bg-white px-3 py-1.5 font-medium text-slate-900"
          onClick={() => void updateServiceWorker(true)}
        >
          {t('maj.installer')}
        </button>
      )}
      <button
        type="button"
        className="rounded-md px-3 py-1.5 underline focus-visible:outline-white"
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
