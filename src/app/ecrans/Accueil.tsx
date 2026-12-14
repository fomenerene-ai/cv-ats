import { IllustrationCv } from '../composants/IllustrationCv';
import { Icone } from '../composants/Icone';
import { SuiviAccueil } from '../composants/SuiviAccueil';
import { aujourdhui } from '../../features/candidatures/rappels';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { creerEtEnregistrerCv, supprimerCv } from '../../db/cvs';
import { MODELES, modele } from '../../data/modeles';
import { dupliquerCv } from '../../features/editeur/operations';
import type { Langue } from '../../schema';

const champ =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-accent';

export function Accueil() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const cvs = useLiveQuery(() => db.cvs.orderBy('majLe').reverse().toArray(), []);
  const [jour, setJour] = useState(() => aujourdhui());
  useEffect(() => {
    const actualiser = () => setJour(aujourdhui());
    const timer = window.setInterval(actualiser, 60_000);
    document.addEventListener('visibilitychange', actualiser);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', actualiser);
    };
  }, []);
  const [nom, setNom] = useState('');
  const [langue, setLangue] = useState<Langue>(i18n.language === 'en' ? 'en' : 'fr');
  const [idModele, setIdModele] = useState('generaliste');
  const langueUi: Langue = i18n.language === 'en' ? 'en' : 'fr';
  const pistes = modele(idModele).pistes[langueUi];

  async function creer(e: FormEvent) {
    e.preventDefault();
    const cv = await creerEtEnregistrerCv(
      nom.trim() || t('accueil.nomParDefaut'),
      langue,
      idModele,
    );
    setNom('');
    await navigate(`/cv/${cv.id}`);
  }

  const dateCourte = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const vide = !cvs?.length;
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-6 sm:px-7 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-7">
        <h1 className="flex items-center gap-3 text-[28px] font-bold tracking-tight sm:text-[34px]">
          {t('app.accueil')}
          {!vide && (
            <span className="rounded-xl border border-slate-200 bg-white px-3 py-1 text-base font-semibold text-slate-600">
              {cvs?.length}
            </span>
          )}
        </h1>
        <div className="flex w-full gap-2 sm:w-auto">
          <Link to="/realisations" className="secondaire max-sm:flex-1 max-sm:gap-1 max-sm:px-2">
            <Icone nom="banque" taille={18} />
            {t('banque.titre')}
          </Link>
          {!vide && (
            <button
              className="action max-sm:gap-1 max-sm:px-2 max-sm:text-sm lg:hidden"
              type="button"
              onClick={() => document.getElementById('nom-cv')?.focus()}
            >
              <Icone nom="plus" taille={18} />
              {t('accueil.nouveau')}
            </button>
          )}
        </div>
      </div>
      {cvs && <SuiviAccueil jour={jour} sansCv={vide} />}
      {/* Tant que la base n'a pas répondu, rien n'est montré : la page ne bascule pas de
          « aucun CV » à la liste sous les yeux de l'utilisateur. */}
      <div
        className={
          cvs === undefined
            ? 'invisible'
            : vide
              ? ''
              : 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_356px]'
        }
      >
        {!vide && (
          <section className="min-w-0" aria-labelledby="titre-liste">
            <h2 id="titre-liste" className="sr-only">
              {t('accueil.liste')}
            </h2>
            <ul className="space-y-3">
              {cvs?.map((cv) => (
                <li
                  key={cv.id}
                  className="surface flex items-center gap-2 p-3 hover:border-blue-300 sm:gap-4 sm:p-5"
                  data-testid="cv-ligne"
                >
                  <Link
                    to={`/cv/${cv.id}`}
                    className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg sm:gap-4"
                  >
                    <span className="grid h-14 w-11 shrink-0 place-items-center rounded-lg border border-blue-100 bg-accent-light text-accent sm:h-16 sm:w-14">
                      <Icone nom="documents" taille={25} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug group-hover:text-accent sm:text-lg">
                        {cv.nom}
                      </span>
                      {cv.id === cvs[0]?.id && (
                        <span className="mt-1 block text-xs font-semibold text-accent">
                          {t('accueil.recent')}
                        </span>
                      )}
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-600">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-bold">
                          {cv.langue.toUpperCase()}
                        </span>
                        {t('accueil.majLe', { date: dateCourte.format(new Date(cv.majLe)) })}
                      </span>
                    </span>
                    <span className="hidden items-center gap-1 text-sm font-semibold text-accent sm:flex">
                      {t('accueil.ouvrirCourt')}
                      <Icone nom="suite" taille={16} />
                    </span>
                  </Link>
                  <details className="relative">
                    <summary
                      className="flex cursor-pointer list-none items-center gap-1 rounded-lg px-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-100 sm:px-3"
                      aria-label={t('accueil.actions', { nom: cv.nom })}
                    >
                      {t('accueil.actionsCourt')}
                      <Icone nom="bas" taille={15} />
                    </summary>
                    <div
                      className="absolute right-0 z-10 mt-1 flex w-44 flex-col rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-slate-200"
                      onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
                    >
                      <button
                        type="button"
                        className="rounded px-3 py-2 text-left text-sm hover:bg-slate-100"
                        onClick={() => {
                          const nom = window.prompt(t('accueil.nouveauNom'), cv.nom)?.trim();
                          if (nom)
                            void db.cvs.update(cv.id, {
                              nom: nom.slice(0, 200),
                              majLe: new Date().toISOString(),
                            });
                        }}
                      >
                        {t('accueil.renommer')}
                      </button>
                      <button
                        type="button"
                        className="rounded px-3 py-2 text-left text-sm hover:bg-slate-100"
                        onClick={() =>
                          void db.cvs.add(
                            dupliquerCv(cv, t('accueil.nomCopie', { nom: cv.nom }).slice(0, 200)),
                          )
                        }
                      >
                        {t('accueil.dupliquer')}
                      </button>
                      <button
                        type="button"
                        className="rounded px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                        onClick={() => {
                          if (window.confirm(t('accueil.confirmerSuppression', { nom: cv.nom })))
                            void supprimerCv(cv.id);
                        }}
                      >
                        {t('accueil.supprimer')}
                      </button>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section
          aria-labelledby="titre-nouveau"
          className={`surface overflow-hidden ${vide ? 'grid md:grid-cols-2' : 'lg:sticky lg:top-5'}`}
        >
          <div className={vide ? 'p-5 sm:p-9 lg:px-14 lg:py-10' : 'p-5 sm:p-6'}>
            <div className="mb-5 flex items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-light text-accent">
                <Icone nom="plus" taille={23} />
              </div>
              <h2 id="titre-nouveau" className="text-xl font-bold sm:text-2xl">
                {t('accueil.nouveau')}
              </h2>
            </div>
            {vide && (
              <p className="mb-6 text-[15px] leading-6 text-slate-600">{t('accueil.vide')}</p>
            )}
            <form onSubmit={(e) => void creer(e)} className="grid gap-4">
              <div>
                <label htmlFor="nom-cv" className="mb-1.5 block text-sm font-medium">
                  {t('accueil.nomCv')}
                </label>
                <input
                  id="nom-cv"
                  className={champ}
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder={t('accueil.nomParDefaut')}
                  maxLength={200}
                />
              </div>
              <div>
                <label htmlFor="langue-cv" className="mb-1.5 block text-sm font-medium">
                  {t('accueil.langueCv')}
                </label>
                <select
                  id="langue-cv"
                  className={champ}
                  value={langue}
                  onChange={(e) => setLangue(e.target.value as Langue)}
                >
                  <option value="fr">{t('langues.fr')}</option>
                  <option value="en">{t('langues.en')}</option>
                </select>
              </div>
              <div>
                <label htmlFor="modele-cv" className="mb-1.5 block text-sm font-medium">
                  {t('accueil.modele')}
                </label>
                <select
                  id="modele-cv"
                  className={champ}
                  value={idModele}
                  aria-describedby="modele-aide"
                  onChange={(e) => setIdModele(e.target.value)}
                >
                  {MODELES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.libelle[langueUi]}
                    </option>
                  ))}
                </select>
                <p id="modele-aide" className="mt-1.5 text-sm text-slate-600">
                  {t('accueil.modeleAide')}
                </p>
              </div>
              {pistes.length > 0 && (
                <div className="rounded-md bg-slate-50 p-3 text-sm" data-testid="pistes-modele">
                  <p className="mb-1 font-medium">{t('accueil.pistes')}</p>
                  <ul className="list-disc space-y-1 pl-5 text-slate-700">
                    {pistes.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
              <button type="submit" className="action w-full">
                {t('accueil.creer')}
                <Icone nom="suite" taille={18} />
              </button>
            </form>
            <Link to="/importer" className="secondaire mt-3 w-full">
              <Icone nom="importer" taille={18} />
              {t('import.lien')}
            </Link>
          </div>
          {vide && (
            <div className="relative hidden place-items-center bg-linear-to-br from-[#eef4ff] to-[#dee8ff] p-5 md:grid">
              <IllustrationCv />
            </div>
          )}
        </section>
      </div>
      {vide && (
        <ol className="mt-6 grid gap-5 sm:mt-9 md:grid-cols-3 md:gap-8">
          {(['contenu', 'analyse', 'telecharger'] as const).map((nom) => (
            <li key={nom} className="flex gap-3">
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-xl ${nom === 'analyse' ? 'bg-violet-100 text-violet-800' : nom === 'contenu' ? 'bg-blue-100 text-accent' : 'bg-teal-100 text-teal-800'}`}
              >
                <Icone nom={nom} />
              </span>
              <div>
                <h3 className="font-semibold">{t(`accueil.${nom}`)}</h3>
                <p className="mt-1 text-sm leading-5 text-slate-600">{t(`accueil.${nom}Aide`)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-7 flex items-center gap-2 text-sm text-slate-600 lg:hidden">
        <Icone nom="securite" className="text-teal-700" taille={18} />
        {t('app.local')}
      </p>
    </div>
  );
}
