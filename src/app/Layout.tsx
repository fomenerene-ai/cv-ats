import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useIaStore } from '../store/iaStore';
import { useTranslation } from 'react-i18next';
import { BandeauMiseAJour } from './composants/BandeauMiseAJour';
import { useEnLigne } from './composants/useEnLigne';

const lien = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-accent text-white' : 'text-slate-700 hover:bg-slate-200'}`;

export function Layout() {
  const { t } = useTranslation();
  const enLigne = useEnLigne();
  useEffect(() => {
    void useIaStore.getState().charger();
  }, []);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <p className="text-lg font-semibold text-accent">{t('app.nom')}</p>
          <nav aria-label={t('app.navigation')} className="flex gap-1">
            <NavLink to="/" end className={lien}>
              {t('app.accueil')}
            </NavLink>
            <NavLink to="/parametres" className={lien}>
              {t('app.parametres')}
            </NavLink>
          </nav>
        </div>
      </header>
      {!enLigne && (
        <p role="status" className="bg-amber-100 px-4 py-2 text-sm text-amber-900">
          {t('app.horsLigne')}
        </p>
      )}
      <main className="flex-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BandeauMiseAJour />
    </div>
  );
}
