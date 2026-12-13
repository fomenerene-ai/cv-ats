import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Propose la nouvelle version sans l'imposer : l'ancienne reste active hors ligne. */
export function BandeauMiseAJour() {
  const { t } = useTranslation();
  const {
    needRefresh: [majDispo, setMajDispo],
    offlineReady: [pretHorsLigne, setPretHorsLigne],
    updateServiceWorker,
  } = useRegisterSW();

  if (!majDispo && !pretHorsLigne) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-10 m-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-900 p-3 text-sm text-white shadow-lg"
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
        className="rounded-md px-3 py-1.5 underline"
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
