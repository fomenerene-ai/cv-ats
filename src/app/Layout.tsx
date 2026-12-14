import { useRegisterSW } from 'virtual:pwa-register/react';
import { useEffect } from 'react';
import { Icone } from './composants/Icone';
import { useInstallation } from './composants/useInstallation';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useIaStore } from '../store/iaStore';
import { useTranslation } from 'react-i18next';
import { BandeauMiseAJour } from './composants/BandeauMiseAJour';
import { BandeauRelances } from '../features/candidatures/BandeauRelances';
import { useEnLigne } from './composants/useEnLigne';

const lien = ({ isActive }: { isActive: boolean }) =>
  `navigation ${isActive ? 'bg-accent-light text-accent' : 'text-slate-700 hover:bg-slate-100'}`;

export function Layout() {
  const { t } = useTranslation();
  const enLigne = useEnLigne();
  const { installee } = useInstallation();
  const { pathname } = useLocation();
  const maj = useRegisterSW();
  useEffect(() => {
    void useIaStore.getState().charger();
  }, []);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:py-3 lg:px-7">
          <p className="flex items-center gap-2 text-lg font-bold tracking-tight sm:text-xl">
            <img
              src={import.meta.env.BASE_URL + 'icons/icon-192.png'}
              width="36"
              height="36"
              alt=""
            />
            {t('app.nom')}
          </p>
          <nav aria-label={t('app.navigation')} className="flex gap-1 sm:ml-5 sm:mr-auto">
            <NavLink to="/" end className={lien}>
              <Icone nom="documents" taille={17} />
              {t('app.accueil')}
            </NavLink>
            <NavLink to="/candidatures" className={lien}>
              <Icone nom="offre" taille={17} />
              {t('app.candidatures')}
            </NavLink>
            <NavLink to="/parametres" className={lien}>
              <Icone nom="reglages" taille={17} />
              {t('app.parametres')}
            </NavLink>
          </nav>
          <p className="hidden items-center gap-2 text-sm font-medium text-slate-600 lg:flex">
            <Icone nom="securite" className="text-teal-700" taille={18} />
            {t('app.local')}
          </p>
          {pathname === '/' && !installee && (
            <Link
              to="/installation"
              className="installer ml-auto gap-1.5 rounded-xl bg-accent-light px-3 text-[13px] font-semibold text-accent hover:underline sm:ml-0"
            >
              <Icone nom="telecharger" taille={17} />
              {t('installation.acces')}
            </Link>
          )}
        </div>
      </header>
      {!enLigne && (
        <p role="status" className="bg-amber-100 px-4 py-2 text-sm text-amber-900">
          {t('app.horsLigne')}
        </p>
      )}
      <BandeauMiseAJour maj={maj} />
      <BandeauRelances />
      <main className="flex-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <Outlet context={maj.needRefresh} />
      </main>
    </div>
  );
}
