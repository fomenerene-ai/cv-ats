import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { lireAgenda, modifierAgenda, sansDates, type Dates } from '../../db/agenda';
import type { Candidature } from '../../schema';
import { champ, etiquette } from '../editeur/champs/styles';
import { aRelancer, aujourdhui } from './rappels';

export function DatesCandidature({ id }: { id: string }) {
  const { t } = useTranslation();
  const dates = useLiveQuery(async () => (await lireAgenda()).get(id) ?? sansDates, [id]);
  const [erreur, signaler] = useState(false);
  const modifier = (patch: Partial<Dates>) => {
    signaler(false);
    void modifierAgenda(id, patch).catch(() => signaler(true));
  };
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 flex items-center gap-2 font-semibold">
        <Icone nom="calendrier" taille={18} className="text-accent" />
        {t('agenda.titre')}
      </legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {(['limite', 'entretien', 'heure'] as const).map((k) => (
          <div key={k} className="min-w-0">
            <label className={etiquette} htmlFor={'agenda-' + k}>
              {t('agenda.champ.' + k)}
            </label>
            <input
              type={k === 'heure' ? 'time' : 'date'}
              className={champ}
              id={'agenda-' + k}
              disabled={!dates || (k === 'heure' && !dates.entretien)}
              value={dates?.[k] ?? ''}
              onChange={(e) => modifier({ [k]: e.target.value })}
            />
          </div>
        ))}
      </div>
      {erreur && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t('agenda.erreur')}
        </p>
      )}
    </fieldset>
  );
}

type Type = 'entretien' | 'limite' | 'relance';
type Evenement = { c: Candidature; type: Type; jour: string; heure: string };
const couleurs = { entretien: 'bg-teal-700', limite: 'bg-rose-700', relance: 'bg-amber-700' };

export function Calendrier({ liste }: { liste: Candidature[] }) {
  const { t, i18n } = useTranslation();
  const calendrier = useLiveQuery(lireAgenda, []);
  const [mois, changer] = useState(() => new Date());
  const [choix, choisir] = useState('');
  const aujourdHui = aujourdhui();
  const locale = i18n.language;
  const an = mois.getFullYear(),
    m = mois.getMonth();
  const jourDuMois = (j: number) => new Date(an, m, j, 12);
  const debut = (jourDuMois(1).getDay() + 6) % 7;
  const nbJours = new Date(an, m + 1, 0).getDate();
  const prefixe = aujourdhui(jourDuMois(1)).slice(0, 7);
  const evenements: Evenement[] = [];
  for (const c of liste) {
    const dates = calendrier?.get(c.id);
    if (dates?.entretien)
      evenements.push({ c, type: 'entretien', jour: dates.entretien, heure: dates.heure });
    if (dates?.limite) evenements.push({ c, type: 'limite', jour: dates.limite, heure: '' });
    if (c.relanceLe && aRelancer(c))
      evenements.push({ c, type: 'relance', jour: c.relanceLe, heure: '' });
  }
  const duMois = evenements
    .filter((e) => e.jour.startsWith(prefixe))
    .sort((a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure));
  const visibles = choix ? duMois.filter((e) => e.jour === choix) : duMois;
  const naviguer = (mois: Date) => {
    changer(mois);
    choisir('');
  };
  const dateLongue = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
  const dateCourte = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const titre = mois.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  return (
    <section
      className="surface grid min-w-0 items-start gap-5 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
      aria-label={t('agenda.titre')}
    >
      <div className="min-w-0">
        <div className="mb-2 flex items-center justify-between gap-1">
          <button
            className="secondaire px-2"
            type="button"
            aria-label={t('agenda.precedent')}
            onClick={() => naviguer(new Date(an, m - 1, 1))}
          >
            <Icone nom="retour" taille={17} />
          </button>
          <h2 aria-live="polite" className="text-lg font-bold capitalize">
            {titre}
          </h2>
          <button
            className="secondaire px-2"
            type="button"
            aria-label={t('agenda.suivant')}
            onClick={() => naviguer(new Date(an, m + 1, 1))}
          >
            <Icone nom="suite" taille={17} />
          </button>
        </div>
        <div className="grid grid-cols-7 text-center">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} aria-hidden="true" className="py-2 text-xs font-medium text-slate-600">
              {new Date(2024, 0, i + 1).toLocaleDateString(locale, { weekday: 'short' })}
            </span>
          ))}
          {Array.from({ length: debut }, (_, i) => (
            <span key={'vide' + i} />
          ))}
          {Array.from({ length: nbJours }, (_, i) => {
            const d = jourDuMois(i + 1),
              jour = aujourdhui(d);
            const duJour = duMois.filter((e) => e.jour === jour);
            return (
              <button
                key={jour}
                type="button"
                aria-pressed={choix === jour}
                aria-current={aujourdHui === jour ? 'date' : undefined}
                aria-label={t('agenda.jour', { date: dateLongue.format(d), count: duJour.length })}
                onClick={() => choisir(choix === jour ? '' : jour)}
                className={`relative flex min-h-11 items-center justify-center rounded-xl pb-1 text-sm hover:bg-blue-50 aria-pressed:bg-accent aria-pressed:text-white ${jour === aujourdHui ? 'ring-1 ring-inset ring-accent' : ''} ${duJour.length ? 'bg-slate-50 font-bold' : 'text-slate-700'}`}
              >
                {i + 1}
                <span aria-hidden className="absolute bottom-1 flex gap-1">
                  {[...new Set(duJour.map((e) => e.type))].map((type) => (
                    <span
                      key={type}
                      className={`size-1.5 rounded-full ${choix === jour ? 'bg-white' : couleurs[type]}`}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-700">
          {(['entretien', 'limite', 'relance'] as const).map((k) => (
            <span className="flex items-center gap-1" key={k}>
              <span className={'size-2 rounded-full ' + couleurs[k]} />
              {t('agenda.' + k)}
            </span>
          ))}
        </div>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <p role="status" className="font-semibold">
            {choix ? dateCourte.format(new Date(choix + 'T12:00:00')) : t('agenda.mois')} (
            {visibles.length})
          </p>
          <button
            type="button"
            className="px-2 text-sm font-semibold text-accent hover:underline"
            onClick={() => (choix ? choisir('') : naviguer(new Date()))}
          >
            {t(choix ? 'agenda.voirMois' : 'agenda.ceMois')}
          </button>
        </div>
        {!visibles.length && (
          <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            {t(choix ? 'agenda.videJour' : 'agenda.vide')}
          </p>
        )}
        <ul className="divide-y divide-slate-200">
          {visibles.map(({ c, type, jour, heure }) => (
            <li key={JSON.stringify([type, c.id])}>
              <Link
                to={'/candidatures/' + c.id}
                className="w-full justify-between gap-2 rounded-lg px-1 py-3 hover:bg-slate-50"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-700">
                    <span className={'size-2 rounded-full ' + couleurs[type]} />
                    {t('agenda.' + type)} · {dateCourte.format(new Date(jour + 'T12:00:00'))}{' '}
                    {heure}
                  </span>
                  <span className="mt-1 block font-semibold">
                    {[c.poste, c.entreprise].filter(Boolean).join(' · ') || t('cand.sansTitre')}
                  </span>
                </span>
                <Icone nom="suite" taille={17} className="text-accent" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
