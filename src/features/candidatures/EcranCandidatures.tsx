import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { db } from '../../db/db';
import { TEINTE } from './statuts';

/** Liste des candidatures, de la plus récente à la plus ancienne. */
export function EcranCandidatures() {
  const { t } = useTranslation();
  const liste = useLiveQuery(() => db.candidatures.orderBy('majLe').reverse().toArray(), []);
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:py-6 lg:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('cand.titre')}</h1>
        <Link to="/candidatures/nouvelle" className="action">
          <Icone nom="plus" taille={18} />
          {t('cand.nouvelle')}
        </Link>
      </div>
      {liste?.length === 0 && <p className="text-slate-600">{t('cand.vide')}</p>}
      <ul className="grid gap-2" aria-label={t('cand.titre')}>
        {liste?.map((c) => (
          <li key={c.id}>
            <Link
              to={`/candidatures/${c.id}`}
              className="surface flex items-center justify-between gap-3 p-3"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {c.poste || t('cand.sansTitre')}
                </span>
                <span className="block truncate text-sm text-slate-600">{c.entreprise}</span>
              </span>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${TEINTE[c.statut]}`}
              >
                {t(`cand.statuts.${c.statut}`)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
