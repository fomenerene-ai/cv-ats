import { classementCv, classerCv } from '../../db/classement';
import { IllustrationCv, VignetteCv } from '../composants/IllustrationCv';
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

const normaliser = (texte: string) => texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function Accueil() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const collection = useLiveQuery(
    async () => ({
      cvs: await db.cvs.orderBy('majLe').reverse().toArray(),
      ...(await classementCv()),
    }),
    [],
  );
  const cvs = collection?.cvs;
  const [vue, setVue] = useState<'actifs' | 'favoris' | 'archives'>('actifs');
  const [info, setInfo] = useState('');
  const archives = collection?.archives ?? new Set<string>();
  const favoris = collection?.favoris ?? new Set<string>();
  const actifs = cvs?.filter((cv) => !archives.has(cv.id)) ?? [];
  const comptes = {
    actifs: actifs.length,
    favoris: actifs.filter((cv) => favoris.has(cv.id)).length,
    archives: (cvs?.length ?? 0) - actifs.length,
  };
  async function classer(id: string, marque: 'favori' | 'archive', actif: boolean) {
    try {
      await classerCv(id, marque, actif);
      setInfo(
        t(
          marque === 'archive'
            ? actif
              ? 'classement.archiveOk'
              : 'classement.restaureOk'
            : actif
              ? 'classement.epingleOk'
              : 'classement.retireOk',
        ),
      );
    } catch {
      setInfo(t('classement.erreur'));
    }
  }
  const [maintenant, setMaintenant] = useState(() => new Date());
  const jour = aujourdhui(maintenant);
  useEffect(() => {
    const actualiser = () => setMaintenant(new Date());
    const timer = window.setInterval(actualiser, 60_000);
    document.addEventListener('visibilitychange', actualiser);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', actualiser);
    };
  }, []);
  const [recherche, setRecherche] = useState('');
  const [langueFiltre, setLangueFiltre] = useState('');
  const [periode, setPeriode] = useState('');
  const [filtresOuverts, setFiltresOuverts] = useState(false);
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
  const termes = normaliser(recherche.trim()).split(/\s+/).filter(Boolean);
  const nbFiltres = Number(!!langueFiltre) + Number(!!periode);
  const filtreActif = nbFiltres > 0 || termes.length > 0;
  // Jours calendaires locaux, y compris lors des changements d’heure.
  const debut = new Date(jour + 'T00:00:00');
  debut.setDate(debut.getDate() - Number(periode) + 1);
  const liste = cvs
    ?.filter((cv) => {
      if (
        archives.has(cv.id) !== (vue === 'archives') ||
        (vue === 'favoris' && !favoris.has(cv.id))
      )
        return false;
      if (langueFiltre && cv.langue !== langueFiltre) return false;
      if (periode && (new Date(cv.majLe) < debut || aujourdhui(new Date(cv.majLe)) > jour))
        return false;
      if (!termes.length) return true;
      const texte = normaliser(`${cv.nom} ${cv.coordonnees.titre}`);
      return termes.every((mot) => texte.includes(mot));
    })
    .sort((a, b) => Number(favoris.has(b.id)) - Number(favoris.has(a.id)));
  // Ne monter les champs qu’une fois visibles pour que le focus ne se perde pas au chargement.
  if (cvs === undefined) {
    return (
      <div aria-busy="true" className="mx-auto max-w-[1120px] px-4 py-4 sm:px-7 sm:py-8">
        <h1 className="mb-4 text-[28px] font-bold tracking-tight sm:mb-6 sm:text-[34px]">
          {t('app.accueil')}
        </h1>
        <div aria-hidden="true" className="surface space-y-5 p-5 motion-safe:animate-pulse">
          <div className="h-6 w-1/3 rounded-lg bg-accent-light" />
          <div className="h-12 rounded-lg bg-slate-100" />
          <div className="h-12 rounded-lg bg-slate-100" />
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-4 sm:px-7 sm:py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
        <h1 className="flex items-center gap-3 text-[28px] font-bold tracking-tight sm:text-[34px]">
          {t('app.accueil')}
          {!vide && (
            <span className="rounded-full bg-accent-light px-3 py-1 text-base font-semibold text-accent">
              {cvs?.length}
            </span>
          )}
        </h1>
        <div className={`flex gap-2 ${vide ? '' : 'w-full sm:w-auto'}`}>
          <Link
            to="/realisations"
            className="secondaire max-sm:flex-1 max-sm:gap-1 max-sm:px-2 max-sm:text-[13px]"
          >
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
      <SuiviAccueil heure={maintenant.toTimeString().slice(0, 5)} jour={jour} sansCv={vide} />
      <div className={vide ? '' : 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_356px]'}>
        {!vide && (
          <section className="min-w-0" aria-labelledby="titre-liste">
            <h2 id="titre-liste" className="sr-only">
              {t('accueil.liste')}
            </h2>
            <div
              className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-[#e9e9f4] p-1"
              role="group"
              aria-label={t('classement.titre')}
            >
              {(['actifs', 'favoris', 'archives'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={vue === v}
                  onClick={() => {
                    setVue(v);
                    setInfo('');
                  }}
                  className="flex items-center justify-center gap-1 rounded-lg text-[13px] font-semibold text-slate-700 hover:bg-slate-50 aria-pressed:bg-white aria-pressed:text-accent aria-pressed:shadow-sm sm:gap-2 sm:text-sm"
                >
                  {t('classement.' + v)} <span className="tabular-nums">{comptes[v]}</span>
                </button>
              ))}
            </div>
            <p role="status" className="mb-2 text-sm text-slate-700 empty:hidden">
              {info}
            </p>
            <div className="mb-3" role="search" aria-label={t('accueil.liste')}>
              <div className="flex items-center gap-2">
                <label className="relative min-w-0 flex-1">
                  <Icone
                    nom="recherche"
                    taille={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
                  />
                  <input
                    id="recherche-cv"
                    type="search"
                    className={`${champ} pl-10`}
                    aria-label={t('accueil.recherche')}
                    placeholder={t('accueil.indiceRecherche')}
                    value={recherche}
                    onChange={(e) => setRecherche(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className={`secondaire min-h-12 ${filtresOuverts || nbFiltres ? 'border-accent text-accent' : ''}`}
                  aria-expanded={filtresOuverts}
                  aria-controls="filtres-cv"
                  onClick={() => setFiltresOuverts(!filtresOuverts)}
                >
                  <Icone nom="reglages" taille={18} />
                  {t('accueil.filtres')}
                  {nbFiltres > 0 && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-white">
                      {nbFiltres}
                    </span>
                  )}
                </button>
              </div>
              <div hidden={!filtresOuverts} id="filtres-cv" className="mt-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className="mb-1 block text-sm font-medium">
                      {t('accueil.langueFiltre')}
                    </span>
                    <select
                      className={champ}
                      value={langueFiltre}
                      onChange={(e) => setLangueFiltre(e.target.value)}
                    >
                      <option value="">{t('accueil.toutesLangues')}</option>
                      <option value="fr">{t('langues.fr')}</option>
                      <option value="en">{t('langues.en')}</option>
                    </select>
                  </label>
                  <label>
                    <span className="mb-1 block text-sm font-medium">{t('accueil.periode')}</span>
                    <select
                      className={champ}
                      value={periode}
                      onChange={(e) => setPeriode(e.target.value)}
                    >
                      <option value="">{t('accueil.toujours')}</option>
                      <option value="1">{t('accueil.jour')}</option>
                      <option value="7">{t('accueil.semaine')}</option>
                      <option value="30">{t('accueil.mois')}</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <p role="status" className="text-slate-700">
                  {filtreActif &&
                    (liste?.length
                      ? t('accueil.resultats', { count: liste.length })
                      : t('accueil.sansResultat'))}
                </p>
                {filtreActif && (
                  <button
                    type="button"
                    className="font-semibold text-accent hover:underline"
                    onClick={() => {
                      setRecherche('');
                      setPeriode('');
                      setLangueFiltre('');
                      document.getElementById('recherche-cv')?.focus();
                    }}
                  >
                    {t('accueil.effacer')}
                  </button>
                )}
              </div>
            </div>
            {!filtreActif && !liste?.length && (
              <p className="surface p-5 text-sm text-slate-600">{t('classement.vide.' + vue)}</p>
            )}
            <ul className="space-y-3">
              {liste?.map((cv) => (
                <li
                  key={cv.id}
                  className="surface flex items-center gap-2 p-3 hover:border-accent/50 hover:shadow-md focus-within:border-accent sm:gap-4 sm:p-4"
                  data-testid="cv-ligne"
                >
                  <Link
                    to={`/cv/${cv.id}`}
                    className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg sm:gap-4"
                  >
                    <span className="grid shrink-0 place-items-center rounded-xl bg-accent-light p-2 text-accent sm:p-3">
                      <VignetteCv />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug group-hover:text-accent sm:text-lg">
                        {cv.nom}
                      </span>
                      {cv.coordonnees.titre && cv.coordonnees.titre !== cv.nom && (
                        <span className="block text-sm text-slate-700">{cv.coordonnees.titre}</span>
                      )}
                      {favoris.has(cv.id) && (
                        <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-900">
                          <Icone nom="etoile" taille={15} className="fill-amber-200" />
                          {t('classement.favori')}
                        </span>
                      )}
                      {cv.id === actifs[0]?.id && (
                        <span className="mt-1 block w-fit rounded-md bg-accent-light px-1.5 py-0.5 text-xs font-semibold text-accent">
                          {t('accueil.recent')}
                        </span>
                      )}
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 sm:text-[13px]">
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
                      className="absolute right-0 z-10 mt-1 flex w-52 flex-col rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-slate-200"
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
                      {(['favori', 'archive'] as const).map((marque) => {
                        const actif = (marque === 'favori' ? favoris : archives).has(cv.id);
                        return (
                          <button
                            type="button"
                            key={marque}
                            className="flex items-center gap-2 rounded px-3 py-2 text-left text-sm hover:bg-slate-100"
                            onClick={() => void classer(cv.id, marque, !actif)}
                          >
                            <Icone nom={marque === 'favori' ? 'etoile' : 'archive'} taille={16} />
                            {t(
                              marque === 'favori'
                                ? actif
                                  ? 'classement.retirer'
                                  : 'classement.epingler'
                                : actif
                                  ? 'classement.restaurer'
                                  : 'classement.archiver',
                            )}
                          </button>
                        );
                      })}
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
          className={`surface overflow-hidden ${vide ? 'premier-cv' : 'p-5 sm:p-6 lg:sticky lg:top-5'}`}
        >
          <div className={vide ? 'intro-cv' : 'mb-5'}>
            <div className="flex items-center gap-3">
              {!vide && (
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-light text-accent">
                  <Icone nom="plus" taille={23} />
                </span>
              )}
              <h2
                id="titre-nouveau"
                className={vide ? 'text-2xl font-bold md:text-[28px]' : 'text-xl font-bold'}
              >
                {t('accueil.nouveau')}
              </h2>
            </div>
            {vide && (
              <p className="mt-1.5 text-sm leading-5 text-slate-600 md:text-base md:leading-6">
                {t('accueil.vide')}
              </p>
            )}
          </div>
          <div className={vide ? 'creation-cv' : undefined}>
            <form onSubmit={(e) => void creer(e)} className="grid gap-4">
              <div>
                <label htmlFor="nom-cv" className="mb-1.5 block text-sm font-semibold">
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
                <label htmlFor="langue-cv" className="mb-1.5 block text-sm font-semibold">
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
                <label htmlFor="modele-cv" className="mb-1.5 block text-sm font-semibold">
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
                <p id="modele-aide" className="mt-2 text-[13px] leading-5 text-slate-600">
                  {t('accueil.modeleAide')}
                </p>
              </div>
              {pistes.length > 0 && (
                <div className="rounded-xl bg-accent-light p-4 text-sm" data-testid="pistes-modele">
                  <p className="mb-1 font-semibold text-indigo-950">{t('accueil.pistes')}</p>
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
            <Link to="/importer" className="secondaire mt-3 min-h-12 w-full max-sm:text-[13px]">
              <Icone nom="importer" taille={18} />
              {t('import.lien')}
            </Link>
          </div>
          {vide && (
            <div className="contents md:flex md:flex-col md:justify-center md:col-start-2 md:row-span-2 md:row-start-1">
              <div className="illustration-cv">
                <IllustrationCv />
              </div>
              <ol className="conseils-cv grid gap-5">
                {(['contenu', 'analyse', 'telecharger'] as const).map((nom) => (
                  <li key={nom} className="flex gap-3">
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-sm ${nom === 'analyse' ? 'text-orange-800' : nom === 'contenu' ? 'text-accent' : 'text-teal-800'}`}
                    >
                      <Icone nom={nom} />
                    </span>
                    <div>
                      <h3 className="font-semibold">{t(`accueil.${nom}`)}</h3>
                      <p className="mt-1 text-sm leading-5 text-slate-600">
                        {t(`accueil.${nom}Aide`)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>
      <p className="mt-7 hidden items-center gap-2 text-sm text-slate-600 sm:flex lg:hidden">
        <Icone nom="securite" className="text-teal-700" taille={18} />
        {t('app.local')}
      </p>
    </div>
  );
}
