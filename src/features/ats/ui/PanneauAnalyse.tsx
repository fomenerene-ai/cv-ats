import { Comparaison, type Repere } from './Comparaison';
import { DetailMot } from './DetailMot';
import { normaliser } from '../texte';
import type { ResultatMotCle } from '../correspondance';
import { Icone } from '../../../app/composants/Icone';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Cv } from '../../../schema';
import { PropositionConstat } from '../../ia/PropositionConstat';
import { AdaptationOffre } from '../../ia/AdaptationOffre';
import { MotsClesIa } from '../../ia/MotsClesIa';
import type { ChampsOffre } from '../useOffre';
import { boutonSecondaire, champ, etiquette } from '../../editeur/champs/styles';
import type { Analyse } from '../analyser';
import type { Categorie, Cible, Constat } from '../types';
import { idChamp } from '../types';

interface Props {
  cv: Cv;
  exigences: ReactNode;
  analyse: Analyse | null;
  avant: Repere | null;
  onComparer: (avant: Repere | null) => void;
  calcul: boolean;
  erreur: string | null;
  offre: ChampsOffre;
  onOffre: (patch: Partial<Props['offre']>) => void;
  onAller: (cible: Cible) => void;
}

const CATEGORIES: Categorie[] = ['offre', 'structure', 'qualite', 'completude'];

const couleur = (n: number) =>
  n >= 80 ? 'text-emerald-700' : n >= 60 ? 'text-amber-700' : 'text-red-700';
const fond = (n: number) => (n >= 80 ? 'bg-emerald-600' : n >= 60 ? 'bg-amber-700' : 'bg-red-600');
const pastille = {
  critique: 'bg-red-100 text-red-800',
  majeur: 'bg-amber-100 text-amber-900',
  mineur: 'bg-slate-100 text-slate-700',
} as const;

/** Hauteur du bloc score mesurée à 390 px et sur grand écran : réservée pendant le calcul. */
const HAUTEUR_SCORE = 'min-h-[278px] lg:min-h-[238px]';

export function PanneauAnalyse({
  cv,
  exigences,
  analyse,
  avant,
  onComparer,
  calcul,
  erreur,
  offre,
  onOffre,
  onAller,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="space-y-4" data-testid="panneau-analyse">
      <p
        role="status"
        aria-live="polite"
        className={`text-sm empty:hidden ${erreur ? 'rounded-xl bg-red-50 p-4 text-red-800' : analyse ? 'text-slate-600' : 'sr-only'}`}
        data-testid="etat-analyse"
      >
        {erreur ? t('ats.erreur', { message: erreur }) : calcul || !analyse ? t('ats.calcul') : ''}
      </p>
      {analyse ? (
        <Score analyse={analyse} onAller={onAller} attente={calcul || !!erreur} />
      ) : (
        !erreur && (
          // Place du score réservée pendant le calcul : rien ne saute à son arrivée.
          <div aria-hidden className={`surface grid place-items-center p-4 ${HAUTEUR_SCORE}`}>
            <p className="text-sm text-slate-600">{t('ats.calcul')}</p>
          </div>
        )
      )}
      {analyse && (
        <Comparaison
          analyse={analyse}
          attente={calcul || !!erreur}
          avant={avant}
          onChanger={onComparer}
        />
      )}
      <PanneauOffre cv={cv} offre={offre} onOffre={onOffre} />

      {exigences}
      {analyse && <Rapport cv={cv} constats={analyse.constats} onAller={onAller} />}
      {analyse?.correspondance && (
        <MotsCles analyse={analyse} offre={offre.texte} cv={cv} onAller={onAller} />
      )}
      {analyse && <DetailScore analyse={analyse} />}
      {analyse && <Profils analyse={analyse} />}
      {analyse && <LectureAts analyse={analyse} />}
    </div>
  );
}

function afficherBloc(id: string) {
  const titre = document.getElementById(id);
  titre?.focus({ preventScroll: true });
  titre?.scrollIntoView({ block: 'start' });
}

function Score({
  analyse,
  onAller,
  attente,
}: {
  analyse: Analyse;
  onAller: Props['onAller'];
  attente: boolean;
}) {
  const { t } = useTranslation();
  const { global, parCategorie } = analyse.score;
  const premier = analyse.constats[0];
  const offre = analyse.correspondance;
  const mots = offre && offre.manquants.length + offre.trouves.length;
  return (
    <section
      className={`surface bg-linear-to-br from-white via-white to-accent-light p-4 ${HAUTEUR_SCORE}`}
      aria-labelledby="titre-score"
    >
      <div className="flex items-center gap-4">
        <div
          className={`relative grid size-24 shrink-0 place-items-center rounded-full bg-white shadow-sm ring-4 ring-white ${couleur(global)}`}
        >
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 -rotate-90"
            fill="none"
            strokeWidth="8"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="44" stroke="#edf1f8" />
            <circle
              cx="50"
              cy="50"
              r="44"
              stroke="currentColor"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray={`${global} 100`}
            />
          </svg>
          <div className="text-center">
            <span
              className="block text-[32px] tabular-nums leading-none font-bold tracking-tight"
              data-testid="score-global"
            >
              {global}
            </span>
            <span className="text-xs text-slate-600">{t('ats.sur100')}</span>
          </div>
        </div>
        <div className="min-w-0">
          <h2 id="titre-score" className="text-[22px] font-bold">
            {t('ats.score')}
          </h2>
          <button
            type="button"
            className="flex items-center gap-2 text-left text-sm font-semibold text-accent hover:underline"
            onClick={() => afficherBloc('titre-rapport')}
          >
            {t('ats.rapport')}
            <span className="rounded-lg bg-accent-light px-2 py-1">{analyse.constats.length}</span>
            <Icone nom="bas" taille={16} />
          </button>
        </div>
      </div>
      <p className="mt-3 text-[13px] leading-5 text-slate-600">{t('ats.intro')}</p>
      {parCategorie.offre === null && (
        <p className="mt-3 rounded-xl border border-violet-200 bg-white/80 p-3 text-sm text-indigo-950">
          {t('ats.sansOffre')}
        </p>
      )}
      {offre &&
        (mots ? (
          <button
            type="button"
            className="mt-3 flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-accent"
            onClick={() => afficherBloc('titre-mots')}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{t('ats.priorites.objectif')}</span>
              <span className="block text-[13px] text-slate-600">
                {t('ats.priorites.taux', { n: Math.round(offre.taux * 100) })}
              </span>
              <span
                className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100"
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-full bg-accent"
                  style={{ width: offre.taux * 100 + '%' }}
                />
              </span>
            </span>
            <Icone nom="bas" taille={18} className="text-accent" />
          </button>
        ) : (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
            {t('ats.priorites.aucun')}
          </p>
        ))}
      {premier && (
        <button
          type="button"
          disabled={attente}
          onClick={() =>
            premier.categorie === 'offre' ? afficherBloc('titre-mots') : onAller(premier.cible)
          }
          className="mt-3 flex w-full items-center gap-2 rounded-xl bg-accent-light p-3 text-left text-indigo-950 hover:ring-1 hover:ring-accent disabled:opacity-60"
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-xs font-semibold text-accent">
              {t('ats.priorites.debut')}
              <span className={`rounded-md px-2 py-1 ${pastille[premier.gravite]}`}>
                {t(`ats.gravite.${premier.gravite}`)}
              </span>
            </span>
            <span className="mt-1 block text-sm font-semibold">
              {t(`ats.constat.${premier.code}.titre`, {
                ...premier.params,
                libelle: premier.params.champ ? t(`ats.champs.${premier.params.champ}`) : '',
              })}
            </span>
          </span>
          <Icone nom="suite" taille={18} className="text-accent" />
        </button>
      )}
    </section>
  );
}

function DetailScore({ analyse }: { analyse: Analyse }) {
  const { t } = useTranslation();
  const { parCategorie, poids } = analyse.score;
  return (
    <section className="surface p-4" aria-labelledby="titre-detail">
      <h2 id="titre-detail" className="titre-bloc">
        <Icone nom="analyse" />
        {t('ats.detail')}
      </h2>
      <p className="mt-2 text-sm text-slate-600">{t('ats.priorites.rappel')}</p>
      <ul className="mt-3 space-y-2">
        {CATEGORIES.map((c) => {
          const v = parCategorie[c];
          if (v === null) return null;
          return (
            <li key={c} data-testid={`score-${c}`}>
              <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                <span>{t(`ats.categorie.${c}`)}</span>
                <span className="text-slate-600">
                  {v}/100 · {t('ats.poids', { n: Math.round(poids[c] * 100) })}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100" aria-hidden>
                <div className={`h-2 rounded-full ${fond(v)}`} style={{ width: `${v}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PanneauOffre({ cv, offre, onOffre }: Pick<Props, 'cv' | 'offre' | 'onOffre'>) {
  const { t } = useTranslation();
  // Ouvert au départ si aucune offre ; ensuite, l'utilisateur décide (pas de fermeture en cours de saisie).
  const [ouvert, setOuvert] = useState(!offre.texte);
  return (
    <details className="surface" open={ouvert} onToggle={(e) => setOuvert(e.currentTarget.open)}>
      <summary className="cursor-pointer px-4 py-3 font-semibold">{t('ats.offre.titre')}</summary>
      <div className="space-y-3 border-t border-slate-100 p-4">
        <p className="text-sm text-slate-600">{t('ats.offre.aide')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="offre-titre" className={etiquette}>
              {t('ats.offre.intitule')}
            </label>
            <input
              id="offre-titre"
              className={champ}
              maxLength={200}
              value={offre.titre}
              onChange={(e) => onOffre({ titre: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="offre-entreprise" className={etiquette}>
              {t('ats.offre.entreprise')}
            </label>
            <input
              id="offre-entreprise"
              className={champ}
              maxLength={200}
              value={offre.entreprise}
              onChange={(e) => onOffre({ entreprise: e.target.value })}
            />
          </div>
        </div>
        <div>
          <label htmlFor="offre-texte" className={etiquette}>
            {t('ats.offre.texte')}
          </label>
          <textarea
            id="offre-texte"
            className={champ}
            rows={8}
            maxLength={50_000}
            value={offre.texte}
            onChange={(e) => onOffre({ texte: e.target.value })}
          />
        </div>
        {offre.texte && (
          <div className="flex flex-col items-start gap-3 border-t border-slate-100 pt-3">
            <AdaptationOffre cv={cv} offre={offre.texte} intitule={offre.titre} />
            <MotsClesIa offre={offre} onOffre={onOffre} langue={cv.langue} />
          </div>
        )}
        {offre.texte && (
          <button
            type="button"
            className={boutonSecondaire}
            onClick={() =>
              onOffre({
                titre: '',
                entreprise: '',
                texte: '',
                motsClesIa: undefined,
                utiliserIa: false,
              })
            }
          >
            {t('ats.offre.effacer')}
          </button>
        )}
      </div>
    </details>
  );
}

function MotsCles({
  analyse,
  offre,
  cv,
  onAller,
}: {
  analyse: Analyse;
  offre: string;
  cv: Cv;
  onAller: Props['onAller'];
}) {
  const { t } = useTranslation();
  const [recherche, chercher] = useState('');
  const [cle, ouvrir] = useState<string | null>(null);
  const c = analyse.correspondance;
  if (!c) return null;
  const terme = normaliser(recherche.trim());
  const correspond = (m: ResultatMotCle) => normaliser(m.libelle).includes(terme);
  const manquants = c.manquants.filter(correspond);
  const trouves = c.trouves.filter(correspond);
  const selection = [...c.manquants, ...c.trouves].find((m) => m.cles.join(' ') === cle);
  const cible = analyse.constats.find((c) => c.categorie === 'offre')?.cible;
  function pastilles(liste: ResultatMotCle[]) {
    return liste.map((mot, i) => {
      const id = mot.cles.join(' ');
      const style =
        mot.surOptimise || mot.partiel
          ? 'border-amber-200 bg-amber-50 text-amber-950'
          : mot.occurrences
            ? 'border-teal-200 bg-teal-50 text-teal-950'
            : 'border-rose-200 bg-rose-50 text-rose-950';
      return (
        <li key={`${id}:${i}`} className="max-w-full">
          <button
            type="button"
            aria-haspopup="dialog"
            className={`inline-flex max-w-full items-center gap-1.5 rounded-xl border px-3 py-1.5 text-left text-sm font-medium hover:border-accent ${style}`}
            onClick={() => ouvrir(id)}
          >
            <span className="min-w-0">
              {mot.libelle}
              {mot.partiel
                ? ` (${t('ats.offre.partiel')})`
                : mot.surOptimise
                  ? ` (${t('ats.offre.surOptimise', { n: mot.occurrences })})`
                  : ''}
            </span>
            <Icone nom="suite" taille={14} />
          </button>
        </li>
      );
    });
  }
  return (
    <section aria-labelledby="titre-mots" className="surface min-w-0 p-4">
      <h2 id="titre-mots" tabIndex={-1} className="titre-bloc">
        <Icone nom="recherche" />
        {t('ats.offre.motsCles')}
      </h2>
      {c.manquants.length + c.trouves.length > 0 ? (
        <>
          <p className="mt-2 text-sm font-semibold text-accent">
            {t('ats.offre.taux', { n: Math.round(c.taux * 100) })}
          </p>
          <p className="mt-1 text-[13px] leading-5 text-slate-600">
            {t('ats.contexte.explication')}
          </p>
          <p className="my-3 text-sm text-slate-700">{t('ats.contexte.aide')}</p>
          <input
            type="search"
            className={champ}
            aria-label={t('ats.contexte.recherche')}
            placeholder={t('ats.contexte.recherche')}
            value={recherche}
            onChange={(e) => chercher(e.target.value)}
          />
        </>
      ) : (
        <p className="mt-3 text-sm text-amber-900">{t('ats.priorites.aucun')}</p>
      )}
      <p className="mt-2 text-sm empty:hidden" role="status">
        {terme && !manquants.length && !trouves.length && t('ats.contexte.vide')}
      </p>
      <h3 className="mt-4 text-sm font-semibold">
        {t('ats.offre.manquants', { n: manquants.length })}
      </h3>
      <ul className="mt-2 flex flex-wrap gap-2" data-testid="mots-manquants">
        {pastilles(manquants)}
      </ul>
      <h3 className="mt-4 text-sm font-semibold">
        {t('ats.offre.trouves', { n: trouves.length })}
      </h3>
      <ul className="mt-2 flex flex-wrap gap-2" data-testid="mots-trouves">
        {pastilles(trouves)}
      </ul>
      <p className="mt-3 text-sm text-slate-600">{t('ats.offre.rappel')}</p>
      {selection && (
        <DetailMot
          cv={cv}
          mot={selection}
          offre={offre}
          pdf={analyse.texte}
          cible={selection.occurrences && !selection.surOptimise ? undefined : cible}
          onAller={onAller}
          onFermer={() => ouvrir(null)}
        />
      )}
    </section>
  );
}

function lieu(cv: Cv, cible: Cible, t: (k: string) => string): string {
  if (cible.type !== 'section') return t(`ats.lieu.${cible.type}`);
  const s = cv.sections.find((x) => x.id === cible.sectionId);
  return s?.titre ?? '';
}

function Rapport({
  cv,
  constats,
  onAller,
}: {
  cv: Cv;
  constats: Constat[];
  onAller: (c: Cible) => void;
}) {
  const { t } = useTranslation();
  const [filtre, filtrer] = useState<Constat['gravite'] | null>(null);
  const niveaux = (['critique', 'majeur', 'mineur'] as const)
    .map((niveau) => ({ niveau, points: constats.filter((c) => c.gravite === niveau) }))
    .filter((g) => g.points.length);
  const groupe = niveaux.find((g) => g.niveau === filtre);
  const visibles = groupe?.points ?? constats;
  return (
    <section aria-labelledby="titre-rapport" className="surface p-4">
      <h2 id="titre-rapport" tabIndex={-1} className="titre-bloc">
        {t('ats.rapport')}
      </h2>
      {constats.length === 0 ? (
        <p className="mt-2 text-sm">{t('ats.rapportVide')}</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-600">{t('ats.rapportAide')}</p>
          {niveaux.length > 1 && (
            <>
              <div
                role="group"
                aria-label={t('ats.priorites.filtrer')}
                className="mt-3 flex flex-wrap gap-2"
              >
                {[{ niveau: null, points: constats }, ...niveaux].map(({ niveau, points }) => (
                  <button
                    type="button"
                    key={niveau ?? 'tous'}
                    aria-pressed={(groupe?.niveau ?? null) === niveau}
                    onClick={() => filtrer(niveau)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-light aria-pressed:text-accent"
                  >
                    {niveau ? t(`ats.gravite.${niveau}`) : t('ats.priorites.tous')}
                    <span className="tabular-nums">{points.length}</span>
                  </button>
                ))}
              </div>
              <p role="status" className="sr-only">
                {t('ats.priorites.resultat', { count: visibles.length })}
              </p>
            </>
          )}
          <ul className="mt-3 divide-y divide-slate-100" data-testid="rapport">
            {visibles.map((c) => {
              const params = {
                ...c.params,
                libelle: c.params.champ ? t(`ats.champs.${c.params.champ}`) : '',
              };
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    className="group grid w-full grid-cols-[1fr_auto] items-center gap-2 rounded-xl py-4 text-left hover:bg-slate-50"
                    data-testid="constat"
                    data-cible={idChamp(c.cible)}
                    onClick={() => onAller(c.cible)}
                  >
                    <span
                      className={`col-span-full w-fit rounded-md px-2 py-1 text-xs font-semibold ${pastille[c.gravite]}`}
                    >
                      {t(`ats.gravite.${c.gravite}`)}
                    </span>
                    <span className="col-span-full min-w-0">
                      <span className="block font-semibold">
                        {t(`ats.constat.${c.code}.titre`, params)}
                      </span>
                      <span className="block text-sm text-slate-700">
                        {t(`ats.constat.${c.code}.conseil`, params)}
                      </span>
                      <span className="mt-1 block text-[13px] font-medium text-slate-600">
                        {t('ats.dans', { lieu: lieu(cv, c.cible, t) })}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 text-sm font-semibold text-accent group-hover:underline">
                      {t('ats.allerAuChamp')}
                      <Icone nom="suite" taille={16} />
                    </span>
                  </button>
                  <PropositionConstat cv={cv} constat={c} />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function Profils({ analyse }: { analyse: Analyse }) {
  const { t } = useTranslation();
  const etat = { ok: 'text-emerald-700', ko: 'text-red-700', info: 'text-slate-600' } as const;
  const symbole = { ok: '✓', ko: '✕', info: 'ℹ' } as const;
  return (
    <section aria-labelledby="titre-profils" className="surface p-4">
      <h2 id="titre-profils" className="font-semibold">
        {t('ats.profils.titre')}
      </h2>
      <p className="mt-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900" role="note">
        {t('ats.profils.estimation')}
      </p>
      <div className="mt-3 space-y-2">
        {analyse.profils.map((p) => (
          <details
            key={p.id}
            className="rounded-md border border-slate-200"
            data-testid={`profil-${p.id}`}
          >
            <summary className="flex cursor-pointer justify-between gap-2 px-3 py-2">
              <span className="font-medium">{p.nom}</span>
              <span className={`text-sm ${couleur(Math.round(p.conformite * 100))}`}>
                {t('ats.profils.conformite', { n: Math.round(p.conformite * 100) })}
              </span>
            </summary>
            <ul className="space-y-2 border-t border-slate-100 p-3 text-sm">
              {p.regles.map((r) => (
                <li key={r.id} className="flex gap-2">
                  <span aria-hidden className={etat[r.etat]}>
                    {symbole[r.etat]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="sr-only">{t(`ats.profils.${r.etat}`)} : </span>
                    {t(`ats.profils.regles.${r.id}`)}
                    <a
                      href={r.source.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex items-center text-[13px] text-accent underline"
                    >
                      {t(`ats.profils.${r.source.nature}`)} : {r.source.titre}
                      {r.source.date ? ` (${r.source.date})` : ''}
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}

function LectureAts({ analyse }: { analyse: Analyse }) {
  const { t } = useTranslation();
  const [copie, setCopie] = useState(false);
  const mots = analyse.texte.split(/\s+/).filter(Boolean).length;
  const x = analyse.extraction;
  return (
    <details className="surface" data-testid="lecture-ats">
      <summary className="cursor-pointer px-4 py-3 font-semibold">{t('ats.lecture.titre')}</summary>
      <div className="space-y-2 border-t border-slate-100 p-4">
        <p className="text-sm text-slate-600">{t('ats.lecture.aide')}</p>
        <p className="text-xs text-slate-600">
          {[
            t('ats.lecture.pages', { n: x.pages }),
            t('ats.lecture.mots', { n: mots }),
            t('ats.lecture.poids', { n: Math.round(x.octets / 1024) }),
            x.polices.length ? t('ats.lecture.polices', { liste: x.polices.join(', ') }) : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <pre
          className="max-h-96 overflow-auto rounded-md bg-slate-50 p-3 text-xs whitespace-pre-wrap"
          data-testid="texte-ats"
        >
          {analyse.texte}
        </pre>
        <button
          type="button"
          className={boutonSecondaire}
          onClick={() =>
            void navigator.clipboard?.writeText(analyse.texte).then(() => setCopie(true))
          }
        >
          {copie ? t('ats.lecture.copie') : t('ats.lecture.copier')}
        </button>
      </div>
    </details>
  );
}
