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
  `navigation ${isActive ? 'text-accent' : 'text-slate-700 hover:text-accent'}`;

export function Layout() {
  const { t } = useTranslation();
  const enLigne = useEnLigne();
  const { installee } = useInstallation();
  const { pathname } = useLocation();
  const proposerInstallation = pathname === '/' && !installee;
  const maj = useRegisterSW();
  useEffect(() => {
    void useIaStore.getState().charger();
  }, []);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-[#e5e5f0] bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pt-3 md:pt-0 lg:px-7">
          <p className="flex items-center gap-2 text-xl font-extrabold tracking-[-0.05em] sm:text-[22px]">
            <img
              src={import.meta.env.BASE_URL + 'icons/icon-192.png'}
              width="36"
              height="36"
              alt=""
            />
            {t('app.nom')}
          </p>
          <nav
            aria-label={t('app.navigation')}
            className="order-last flex w-full justify-between md:order-none md:ml-6 md:mr-auto md:w-auto md:gap-6 lg:gap-9"
          >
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
          <p
            className={`${proposerInstallation ? 'hidden xl:flex' : 'flex md:hidden lg:flex'} min-w-0 max-w-[64%] max-[23rem]:max-w-[55%] items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-900 lg:text-[13px]`}
          >
            <Icone nom="securite" className="text-teal-700" taille={16} />
            {t('app.local')}
          </p>
          {proposerInstallation && (
            <Link
              to="/installation"
              className="installer ml-auto gap-1.5 rounded-xl bg-accent-light px-3 text-[13px] font-semibold text-accent hover:underline md:ml-0"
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
