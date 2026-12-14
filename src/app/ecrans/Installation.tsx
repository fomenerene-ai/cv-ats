import { EtatHorsLigne } from '../composants/EtatHorsLigne';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icone } from '../composants/Icone';
import { useInstallation } from '../composants/useInstallation';

const appareils = ['android', 'apple', 'ordinateur'] as const;
type Appareil = (typeof appareils)[number];

// Cette indication choisit seulement le guide initial, jamais la disponibilité de l’installation.
function appareilInitial(): Appareil {
  if (/android/i.test(navigator.userAgent)) return 'android';
  if (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
    return 'apple';
  return 'ordinateur';
}

export function Installation() {
  const { t } = useTranslation();
  const [appareil, choisir] = useState(appareilInitial);
  const { statut, installee, proposer, installer } = useInstallation();
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 sm:py-8">
      <Link to="/" className="gap-2 text-sm font-semibold text-slate-700 hover:text-accent">
        <Icone nom="retour" taille={17} />
        {t('installation.retour')}
      </Link>
      <section className="surface overflow-hidden" aria-labelledby="titre-installation">
        <div className="bg-linear-to-br from-accent-light to-white p-5 sm:p-7">
          <div className="flex items-center gap-4">
            <img
              src={import.meta.env.BASE_URL + 'icons/icon-192.png'}
              width="60"
              height="60"
              className="size-15 shrink-0 rounded-2xl shadow-sm"
              alt=""
            />
            <h1 id="titre-installation" className="text-2xl font-bold sm:text-3xl">
              {t('installation.titre')}
            </h1>
          </div>
          <p className="mt-4 text-[15px] leading-6 text-slate-700">{t('installation.intro')}</p>
          <EtatHorsLigne />
          <p role="status" className="mt-3 text-sm font-semibold text-slate-800 empty:hidden">
            {statut !== 'disponible' && statut !== 'manuel' && t(`installation.${statut}`)}
          </p>
          {proposer && (
            <button
              className="action mt-4 w-full"
              type="button"
              disabled={statut === 'attente'}
              onClick={() => void installer()}
            >
              <Icone nom="telecharger" taille={18} />
              {t('installation.action')}
            </button>
          )}
        </div>
        {!installee && (
          <div className="border-t border-slate-100 p-5 sm:p-7">
            <h2 className="text-lg font-bold">{t('installation.manuel')}</h2>
            <div
              className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
              role="group"
              aria-label={t('installation.choix')}
            >
              {appareils.map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => choisir(a)}
                  aria-pressed={a === appareil}
                  className="min-w-0 rounded-lg px-1 py-1 text-[13px] font-semibold text-slate-700 hover:bg-white aria-pressed:bg-white aria-pressed:text-accent aria-pressed:shadow-sm sm:text-sm"
                >
                  {t(`installation.${a}`)}
                </button>
              ))}
            </div>
            <ol className="my-5 space-y-4" aria-live="polite">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-6 text-slate-800">
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-light text-sm font-bold text-accent"
                  >
                    {i + 1}
                  </span>
                  <span>{t(`installation.etapes.${appareil}.${i}`)}</span>
                </li>
              ))}
            </ol>
            <p className="text-[13px] leading-5 text-slate-600">{t('installation.aide')}</p>
          </div>
        )}
      </section>
      <section className="surface p-5 sm:p-7">
        <h2 className="titre-bloc">
          <Icone nom="securite" />
          {t('installation.donnees')}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-700">{t('installation.sauvegarde')}</p>
        <Link
          className="mt-1 gap-2 text-sm font-semibold text-accent hover:underline"
          to="/parametres"
        >
          {t('installation.reglages')}
          <Icone nom="suite" taille={16} />
        </Link>
      </section>
    </div>
  );
}
