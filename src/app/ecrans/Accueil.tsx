import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { creerEtEnregistrerCv, supprimerCv } from '../../db/cvs';
import { dupliquerCv } from '../../features/editeur/operations';
import type { Langue } from '../../schema';

const champ =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-accent';

export function Accueil() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const cvs = useLiveQuery(() => db.cvs.orderBy('majLe').reverse().toArray(), []);
  const [nom, setNom] = useState('');
  const [langue, setLangue] = useState<Langue>(i18n.language === 'en' ? 'en' : 'fr');

  async function creer(e: FormEvent) {
    e.preventDefault();
    const cv = await creerEtEnregistrerCv(nom.trim() || t('accueil.nomParDefaut'), langue);
    setNom('');
    await navigate(`/cv/${cv.id}`);
  }

  const dateCourte = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6">
      <section aria-labelledby="titre-nouveau" className="rounded-lg bg-white p-4 shadow-sm">
        <h1 id="titre-nouveau" className="mb-4 text-xl font-semibold">
          {t('accueil.nouveau')}
        </h1>
        <form onSubmit={(e) => void creer(e)} className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <div>
            <label htmlFor="nom-cv" className="mb-1 block text-sm font-medium">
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
            <label htmlFor="langue-cv" className="mb-1 block text-sm font-medium">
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
          <button
            type="submit"
            className="self-end rounded-md bg-accent px-4 py-2 font-medium text-white hover:opacity-90"
          >
            {t('accueil.creer')}
          </button>
        </form>
      </section>

      <section aria-labelledby="titre-liste">
        <h2 id="titre-liste" className="mb-3 text-lg font-semibold">
          {t('accueil.liste')}
        </h2>
        {cvs && cvs.length === 0 && <p className="text-slate-600">{t('accueil.vide')}</p>}
        <ul className="space-y-2">
          {cvs?.map((cv) => (
            <li
              key={cv.id}
              className="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm"
              data-testid="cv-ligne"
            >
              <Link
                to={`/cv/${cv.id}`}
                className="min-w-0 flex-1"
                aria-label={t('accueil.ouvrir', { nom: cv.nom })}
              >
                <span className="block truncate font-medium">{cv.nom}</span>
                <span className="block text-sm text-slate-600">
                  {cv.langue.toUpperCase()} ·{' '}
                  {t('accueil.majLe', { date: dateCourte.format(new Date(cv.majLe)) })}
                </span>
              </Link>
              <details className="relative">
                <summary
                  className="cursor-pointer list-none rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  aria-label={t('accueil.actions', { nom: cv.nom })}
                >
                  {t('accueil.actionsCourt')}
                </summary>
                <div
                  className="absolute right-0 z-10 mt-1 flex w-44 flex-col rounded-md bg-white p-1 shadow-lg ring-1 ring-slate-200"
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
    </div>
  );
}
