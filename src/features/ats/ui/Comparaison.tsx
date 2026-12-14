import { useTranslation } from 'react-i18next';
import { Icone } from '../../../app/composants/Icone';
import type { Analyse } from '../analyser';

export interface Repere {
  score: number;
  points: number;
  taux: number | null;
  trouves: string[];
}

interface Props {
  analyse: Analyse;
  attente: boolean;
  avant: Repere | null;
  onChanger: (valeur: Repere | null) => void;
}

export function Comparaison({ analyse, attente, avant, onChanger }: Props) {
  const { t } = useTranslation();
  const c = analyse.correspondance;
  const actuel: Repere = {
    score: analyse.score.global,
    points: analyse.constats.length,
    taux: c && c.trouves.length + c.manquants.length > 0 ? Math.round(c.taux * 100) : null,
    trouves: c?.trouves.map((m) => m.libelle) ?? [],
  };
  if (!avant)
    return (
      <button
        type="button"
        className="secondaire w-full"
        disabled={attente}
        onClick={() => onChanger(actuel)}
      >
        <Icone nom="analyse" taille={18} />
        {t('ats.comparaison.demarrer')}
      </button>
    );

  const gagnes = actuel.trouves.filter((m) => !avant.trouves.includes(m));
  const perdus = avant.trouves.filter((m) => !actuel.trouves.includes(m));
  const lignes = [
    [t('ats.score'), avant.score, actuel.score],
    [t('ats.rapport'), avant.points, actuel.points],
  ] as [string, number | string, number | string][];
  if (avant.taux !== null && actuel.taux !== null) {
    lignes.push([
      t('ats.comparaison.taux'),
      t('ats.comparaison.pourcentage', { n: avant.taux }),
      t('ats.comparaison.pourcentage', { n: actuel.taux }),
    ]);
  }

  return (
    <section className="surface p-4" aria-labelledby="titre-comparaison">
      <h2 id="titre-comparaison" className="titre-bloc">
        <Icone nom="analyse" />
        {t('ats.comparaison.titre')}
      </h2>
      <div aria-live="polite" aria-busy={attente}>
        <table
          className="mt-2 w-full table-fixed text-right text-sm tabular-nums"
          aria-labelledby="titre-comparaison"
        >
          <thead className="text-[13px] text-slate-600">
            <tr>
              <td className="w-1/2" />
              <th scope="col" className="py-2">
                {t('ats.comparaison.avant')}
              </th>
              <th scope="col" className="py-2">
                {t('ats.comparaison.apres')}
              </th>
            </tr>
          </thead>
          <tbody>
            {lignes.map(([nom, ancien, nouveau]) => (
              <tr key={nom} className="border-t border-slate-100">
                <th scope="row" className="py-2 text-left font-medium">
                  {nom}
                </th>
                <td className="text-slate-600">{ancien}</td>
                <td className="font-bold text-accent">{nouveau}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!!gagnes.length && (
          <p className="mt-2 rounded-lg bg-teal-50 p-2 text-sm text-teal-950">
            <strong className="block">{t('ats.comparaison.gagnes')}</strong>
            {gagnes.join(', ')}
          </p>
        )}
        {!!perdus.length && (
          <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-950">
            <strong className="block">{t('ats.comparaison.perdus')}</strong>
            {perdus.join(', ')}
          </p>
        )}
      </div>
      <p className="mt-3 text-[13px] text-slate-600">{t('ats.comparaison.aide')}</p>
      <button
        type="button"
        className="mt-1 text-sm font-semibold text-accent hover:underline"
        onClick={() => onChanger(null)}
      >
        {t('ats.comparaison.fin')}
      </button>
    </section>
  );
}
