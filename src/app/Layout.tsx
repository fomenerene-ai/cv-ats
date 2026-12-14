import { useRegisterSW } from 'virtual:pwa-register/react';
import { useEffect } from 'react';
import { Icone } from './composants/Icone';
import { NavLink, Outlet } from 'react-router';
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
  const maj = useRegisterSW();
  useEffect(() => {
    void useIaStore.getState().charger();
  }, []);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-[#e5e5f0] bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pt-3 sm:pt-0 lg:px-7">
          <p className="flex items-center gap-2 text-xl font-extrabold tracking-[-0.05em] sm:text-[22px]">
            <svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40" fill="none">
              <rect x="1" y="1" width="38" height="38" rx="12" fill="var(--color-accent)" />
              <path
                d="M13 29h-2V11h16v3M16 17h5"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="m18 25 4 4 8-10"
                stroke="#88ffda"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {t('app.nom')}
          </p>
          <nav
            aria-label={t('app.navigation')}
            className="order-last flex w-full justify-between sm:order-none sm:ml-6 sm:mr-auto sm:w-auto sm:gap-6 lg:gap-9"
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
          <p className="flex min-w-0 max-w-[64%] max-[23rem]:max-w-[55%] items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-900 sm:hidden lg:flex lg:text-[13px]">
            <Icone nom="securite" className="text-teal-700" taille={16} />
            {t('app.local')}
          </p>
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
