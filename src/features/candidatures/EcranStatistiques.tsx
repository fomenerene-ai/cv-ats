import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { db } from '../../db/db';
import { calculer } from './statistiques';

/** Statistiques calculées sur l'appareil : tuiles, volume hebdomadaire, taux d'entretien par CV. */
export function EcranStatistiques() {
  const { t, i18n } = useTranslation();
  const donnees = useLiveQuery(async () => {
    const [cands, cvs, versions] = await Promise.all([
      db.candidatures.toArray(),
      db.cvs.toArray(),
      db.versions.toArray(),
    ]);
    // Nom du CV : actuel, sinon celui de la copie figée (CV supprimé depuis).
    const noms = new Map<string, string>();
    for (const v of versions) noms.set(v.cvId, v.cv.nom);
    for (const cv of cvs) noms.set(cv.id, cv.nom);
    return { s: calculer(cands), noms };
  }, []);
  if (!donnees) return <p className="p-4 text-slate-600">…</p>;
  const { s, noms } = donnees;
  const pct = new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 0 });
  const nb = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 });
  const jour = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
  const jourCourt = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'numeric' });
  const semaine = (iso: string) => jour.format(new Date(`${iso}T12:00:00Z`));
  const max = Math.max(1, ...s.parSemaine.map((x) => x.n));
  const pic = s.parSemaine.reduce(
    (a, b) => (b.n > a.n ? b : a),
    s.parSemaine[0] ?? { semaine: '', n: 0 },
  );

  const tuiles = [
    { cle: 'envoyees', valeur: String(s.envoyees) },
    { cle: 'tauxReponse', valeur: s.tauxReponse === null ? '—' : pct.format(s.tauxReponse) },
    {
      cle: 'delaiMoyen',
      valeur: s.delaiMoyen === null ? '—' : t('cand.stats.jours', { n: nb.format(s.delaiMoyen) }),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-4 sm:py-6">
      <Link to="/candidatures" className="inline-flex items-center gap-2 text-slate-700">
        <Icone nom="retour" taille={18} />
        {t('cand.retour')}
      </Link>
      <h1 className="text-2xl font-bold">{t('cand.stats.titre')}</h1>
      <p className="text-sm text-slate-600">{t('cand.stats.aide')}</p>

      <dl className="grid gap-3 sm:grid-cols-3">
        {tuiles.map((x) => (
          <div key={x.cle} className="surface p-4" data-testid={`stat-${x.cle}`}>
            <dt className="text-sm text-slate-600">{t(`cand.stats.${x.cle}`)}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums">{x.valeur}</dd>
          </div>
        ))}
      </dl>

      <section className="surface p-4 sm:p-6" aria-labelledby="stat-semaines">
        <h2 id="stat-semaines" className="mb-4 font-semibold">
          {t('cand.stats.parSemaine')}
        </h2>
        <figure aria-hidden="true" className="relative">
          <div className="flex h-40 items-end gap-1 border-b border-slate-300">
            {s.parSemaine.map((x) => (
              <div
                key={x.semaine}
                className="group relative flex h-full flex-1 items-end justify-center"
              >
                <div
                  className="w-full max-w-6 rounded-t bg-[#2552ce]"
                  style={{ height: `${(x.n / max) * 100}%`, minHeight: x.n ? 2 : 0 }}
                />
                <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded bg-slate-900 px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block">
                  {semaine(x.semaine)} : {x.n}
                </span>
                {x === pic && x.n > 0 && (
                  <span
                    className="absolute text-xs font-medium text-slate-800 tabular-nums"
                    style={{ bottom: `calc(${(x.n / max) * 100}% + 2px)` }}
                  >
                    {x.n}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-1 text-[11px] text-slate-600">
            {s.parSemaine.map((x, i) => (
              <span key={x.semaine} className="flex-1 text-center whitespace-nowrap tabular-nums">
                {(s.parSemaine.length - 1 - i) % 2 === 0
                  ? jourCourt.format(new Date(`${x.semaine}T12:00:00Z`))
                  : ''}
              </span>
            ))}
          </div>
        </figure>
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-slate-700">
            {t('cand.stats.tableau')}
          </summary>
          <table className="mt-2 w-full text-sm" data-testid="table-semaines">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="py-1 font-medium">{t('cand.stats.semaineDu')}</th>
                <th className="py-1 text-right font-medium">{t('cand.stats.envoyees')}</th>
              </tr>
            </thead>
            <tbody>
              {s.parSemaine.map((x) => (
                <tr key={x.semaine} className="border-t border-slate-100">
                  <td className="py-1">{semaine(x.semaine)}</td>
                  <td className="py-1 text-right tabular-nums">{x.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section className="surface p-4 sm:p-6" aria-labelledby="stat-cv">
        <h2 id="stat-cv" className="mb-3 font-semibold">
          {t('cand.stats.parCv')}
        </h2>
        {s.parCv.length === 0 ? (
          <p className="text-sm text-slate-600">{t('cand.stats.aucunEnvoi')}</p>
        ) : (
          <table className="w-full text-sm" data-testid="table-cv">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="py-1 font-medium">{t('cand.cv')}</th>
                <th className="py-1 text-right font-medium">{t('cand.stats.envoyees')}</th>
                <th className="py-1 text-right font-medium">{t('cand.stats.entretiens')}</th>
                <th className="py-1 text-right font-medium">{t('cand.stats.taux')}</th>
              </tr>
            </thead>
            <tbody>
              {s.parCv.map((x) => (
                <tr key={x.cvId} className="border-t border-slate-100">
                  <td className="py-1.5 break-words">{noms.get(x.cvId) ?? t('cand.aucunCv')}</td>
                  <td className="py-1.5 text-right tabular-nums">{x.envoyees}</td>
                  <td className="py-1.5 text-right tabular-nums">{x.entretiens}</td>
                  <td className="py-1.5 text-right font-medium tabular-nums">
                    {pct.format(x.taux)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
