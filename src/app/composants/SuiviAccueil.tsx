import { lireAgenda } from '../../db/agenda';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { relancesDues } from '../../features/candidatures/rappels';
import { Icone } from './Icone';

export function SuiviAccueil({
  jour,
  heure,
  sansCv,
}: {
  jour: string;
  heure: string;
  sansCv: boolean;
}) {
  const { t, i18n } = useTranslation();
  const dates = useLiveQuery(lireAgenda, []);
  const candidatures = useLiveQuery(() => db.candidatures.orderBy('majLe').reverse().toArray(), []);
  const [detail, setDetail] = useState<'a_postuler' | 'relances' | 'entretien' | null>(null);
  if (!candidatures || (sansCv && !candidatures.length)) return null;

  const prochain = candidatures
    .flatMap((c) => {
      const d = dates?.get(c.id);
      if (!d?.entretien || c.statut === 'refus' || c.statut === 'offre' || d.entretien < jour)
        return [];
      if (d.heure && d.entretien === jour && d.heure < heure) return [];
      return [{ c, jour: d.entretien, heure: d.heure }];
    })
    .sort((a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure))[0];
  const groupes = {
    a_postuler: candidatures.filter((c) => c.statut === 'a_postuler'),
    relances: relancesDues(candidatures, jour),
    entretien: candidatures.filter((c) => c.statut === 'entretien'),
  };
  const indicateurs = [
    {
      cle: 'a_postuler',
      titre: t('cand.statuts.a_postuler'),
      icone: 'offre',
      couleur: 'text-accent bg-accent-light',
    },
    {
      cle: 'relances',
      titre: t('accueil.relances'),
      icone: 'horloge',
      couleur: 'text-amber-900 bg-[#fff3de]',
    },
    {
      cle: 'entretien',
      titre: t('accueil.entretiens'),
      icone: 'dialogue',
      couleur: 'text-teal-900 bg-[#dff8f2]',
    },
  ] as const;
  const format = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });
  return (
    <section className="mb-5" aria-labelledby="titre-suivi">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 id="titre-suivi" className="text-lg font-bold">
          {t('accueil.suivi')}
        </h2>
        <Link
          to="/candidatures/statistiques"
          className="gap-1.5 text-sm font-semibold text-accent hover:underline"
        >
          <Icone nom="analyse" taille={17} />
          {t('cand.stats.titre')}
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {indicateurs.map(({ cle, titre, icone, couleur }) => (
          <button
            key={cle}
            type="button"
            aria-expanded={detail === cle}
            aria-controls="detail-suivi"
            onClick={() => setDetail(detail === cle ? null : cle)}
            className={`surface min-w-0 p-2.5 text-left hover:border-accent/60 sm:p-4 text-slate-900 ${detail === cle ? 'ring-2 ring-current' : ''}`}
          >
            <span className="flex items-center justify-between gap-1">
              <span className="text-2xl font-bold tabular-nums sm:text-3xl">
                {groupes[cle].length}
              </span>
              <span
                className={`grid size-7 place-items-center rounded-lg sm:size-10 sm:rounded-xl ${couleur}`}
              >
                <Icone nom={icone} taille={17} className="sm:size-5" />
              </span>
            </span>
            <span className="mt-1 flex items-center justify-between gap-1 text-[13px] leading-5 font-medium text-slate-700 sm:text-sm">
              {titre}
              <Icone
                nom="bas"
                taille={15}
                className={`hidden sm:block ${detail === cle ? 'rotate-180' : ''}`}
              />
            </span>
          </button>
        ))}
      </div>
      {prochain && (
        <Link
          to={'/candidatures/' + prochain.c.id}
          className="mt-2 w-full gap-3 rounded-xl bg-white px-3 py-2 text-sm hover:bg-slate-50"
        >
          <Icone nom="calendrier" className="text-teal-800" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-teal-900">
              {t('agenda.prochain')} · {format.format(new Date(prochain.jour + 'T12:00:00'))}{' '}
              {prochain.heure}
            </span>
            {[prochain.c.poste, prochain.c.entreprise].filter(Boolean).join(' · ') ||
              t('cand.sansTitre')}
          </span>
          <Icone nom="suite" taille={16} />
        </Link>
      )}
      <div id="detail-suivi" hidden={!detail} className="surface mt-3 px-3 py-1">
        {detail &&
          (groupes[detail].length ? (
            <ul className="max-h-64 divide-y divide-slate-200 overflow-y-auto p-1">
              {groupes[detail].map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/candidatures/${c.id}`}
                    className="w-full justify-between gap-2 rounded-lg p-2 hover:bg-slate-50"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold">
                        {c.poste || c.entreprise || t('cand.sansTitre')}
                      </span>
                      {c.poste && c.entreprise && (
                        <span className="block text-sm text-slate-600">{c.entreprise}</span>
                      )}
                      {detail === 'relances' && c.relanceLe && (
                        <span className="block text-sm text-amber-900">
                          {t('accueil.dateRelance', {
                            date: Number.isNaN(Date.parse(c.relanceLe))
                              ? c.relanceLe
                              : format.format(new Date(c.relanceLe + 'T12:00:00')),
                          })}
                        </span>
                      )}
                    </span>
                    <Icone nom="suite" taille={18} className="text-accent" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
              <p>{t('accueil.aucunDossier')}</p>
              <Link to="/candidatures" className="font-semibold text-accent hover:underline">
                {t('accueil.ouvrirSuivi')}
              </Link>
            </div>
          ))}
      </div>
    </section>
  );
}
