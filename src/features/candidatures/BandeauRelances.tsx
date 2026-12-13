import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { db } from '../../db/db';
import { relancesDues } from './rappels';

const CLE = 'cv-ats.relances.masque';

/** Rappel à l'ouverture de l'app : relances arrivées à échéance. Masquable pour la session. */
export function BandeauRelances() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [masque, setMasque] = useState(() => sessionStorage.getItem(CLE) === '1');
  const dues = useLiveQuery(async () => relancesDues(await db.candidatures.toArray()), []);
  if (masque || !dues?.length || pathname.startsWith('/candidatures')) return null;
  return (
    <div
      role="status"
      data-testid="bandeau-relances"
      className="mx-auto my-2 flex w-[calc(100%-2rem)] max-w-2xl flex-wrap items-center gap-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-950"
    >
      <span className="flex-1">{t('cand.rappel.bandeau', { count: dues.length })}</span>
      <Link to="/candidatures" className="font-medium underline">
        {t('cand.rappel.voir')}
      </Link>
      <button
        type="button"
        className="rounded-md px-2 py-1 underline"
        onClick={() => {
          sessionStorage.setItem(CLE, '1');
          setMasque(true);
        }}
      >
        {t('cand.rappel.masquer')}
      </button>
    </div>
  );
}
