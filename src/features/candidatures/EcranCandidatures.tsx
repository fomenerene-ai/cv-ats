import { Calendrier } from './Calendrier';
import { useSearchParams } from 'react-router';
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { useMediaQuery } from '../../app/composants/useMediaQuery';
import { db } from '../../db/db';
import type { Candidature, StatutCandidature } from '../../schema';
import { champ } from '../editeur/champs/styles';
import { changerStatut } from './changerStatut';
import { STATUTS, TEINTE } from './statuts';
import { fichierIcs } from './ics';
import { aRelancer, relancesDues } from './rappels';
import { filtrer, parStatut } from './tableau';
import { telechargerFichier } from '../pdf/exporter';

/**
 * Tableau de suivi. Grand écran : six colonnes, glisser-déposer (souris ou clavier).
 * Téléphone : un onglet par statut. Partout, chaque carte a un menu de statut.
 */
export function EcranCandidatures() {
  const { t } = useTranslation();
  const large = useMediaQuery('(min-width: 1024px)');
  const toutes = useLiveQuery(() => db.candidatures.toArray(), []);
  const [params, changerVue] = useSearchParams();
  const agenda = params.get('vue') === 'calendrier';
  const [recherche, setRecherche] = useState('');
  const [onglet, setOnglet] = useState<StatutCandidature>('a_postuler');
  const [erreur, setErreur] = useState('');
  const idRecherche = useId();
  const colonnes = parStatut(filtrer(toutes ?? [], recherche));

  const deplacer = async (c: Candidature, s: StatutCandidature) => {
    setErreur('');
    try {
      await changerStatut(c, s, t);
    } catch {
      setErreur(t('cand.erreurEnvoi'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:py-6 lg:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('cand.titre')}</h1>
        <div className="flex flex-wrap gap-2">
          <Link to="/candidatures/statistiques" className="secondaire">
            <Icone nom="analyse" taille={18} />
            {t('cand.stats.titre')}
          </Link>
          <Link to="/candidatures/nouvelle" className="action">
            <Icone nom="plus" taille={18} />
            {t('cand.nouvelle')}
          </Link>
        </div>
      </div>
      {toutes && <Relances toutes={toutes} />}
      {toutes?.length === 0 ? (
        <p className="text-slate-600">{t('cand.vide')}</p>
      ) : (
        <div>
          <label htmlFor={idRecherche} className="sr-only">
            {t('cand.rechercher')}
          </label>
          <input
            id={idRecherche}
            type="search"
            className={champ}
            placeholder={t('cand.rechercher')}
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
      )}
      {toutes && toutes.length > 0 && (
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:max-w-sm">
          {(['tableau', 'calendrier'] as const).map((v) => (
            <button
              type="button"
              key={v}
              aria-pressed={agenda === (v === 'calendrier')}
              onClick={() => changerVue(v === 'tableau' ? {} : { vue: v }, { replace: true })}
              className="flex items-center justify-center gap-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 aria-pressed:bg-accent-light aria-pressed:text-accent"
            >
              <Icone nom={v === 'tableau' ? 'sections' : 'calendrier'} taille={17} />
              {t(v === 'tableau' ? 'agenda.tableau' : 'agenda.titre')}
            </button>
          ))}
        </div>
      )}
      {agenda && toutes && toutes.length > 0 && <Calendrier liste={filtrer(toutes, recherche)} />}
      {erreur && <p className="text-red-700">{erreur}</p>}
      {toutes && toutes.length > 0 && !agenda && large && (
        <Colonnes colonnes={colonnes} onDeplacer={(c, s) => void deplacer(c, s)} />
      )}
      {toutes && toutes.length > 0 && !agenda && !large && (
        <div>
          <div
            role="tablist"
            aria-label={t('cand.statut')}
            className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2"
          >
            {STATUTS.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                id={`onglet-cand-${s}`}
                aria-selected={onglet === s}
                aria-controls="panneau-cand"
                className={`min-h-11 shrink-0 rounded-full border px-3 text-sm font-medium ${
                  onglet === s
                    ? 'border-accent bg-accent-light text-accent'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
                onClick={() => setOnglet(s)}
              >
                {t(`cand.statuts.${s}`)} ({colonnes[s].length})
              </button>
            ))}
          </div>
          <div id="panneau-cand" role="tabpanel" aria-labelledby={`onglet-cand-${onglet}`}>
            <ListeCartes liste={colonnes[onglet]} onDeplacer={(c, s) => void deplacer(c, s)} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Au clavier, une flèche gauche ou droite fait passer la carte à la colonne voisine. */
const versColonne: KeyboardCoordinateGetter = (event, { currentCoordinates }) => {
  const sens = event.code === 'ArrowRight' ? 1 : event.code === 'ArrowLeft' ? -1 : 0;
  if (!sens) return undefined;
  event.preventDefault();
  const cols = [...document.querySelectorAll<HTMLElement>('[data-colonne]')].map((e) =>
    e.getBoundingClientRect(),
  );
  const i = cols.findIndex((r) => currentCoordinates.x >= r.left && currentCoordinates.x < r.right);
  const actuelle = cols[i];
  const cible = cols[i + sens];
  if (!actuelle || !cible) return currentCoordinates;
  return { x: currentCoordinates.x + cible.left - actuelle.left, y: currentCoordinates.y };
};

type Deplacer = (c: Candidature, s: StatutCandidature) => void;

function Colonnes({
  colonnes,
  onDeplacer,
}: {
  colonnes: Record<StatutCandidature, Candidature[]>;
  onDeplacer: Deplacer;
}) {
  const { t } = useTranslation();
  const capteurs = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: versColonne }),
  );
  const toutes = Object.values(colonnes).flat();
  const fin = (e: DragEndEvent) => {
    const c = toutes.find((x) => x.id === e.active.id);
    const s = e.over?.id as StatutCandidature | undefined;
    if (c && s && s !== c.statut) onDeplacer(c, s);
  };
  return (
    <DndContext
      sensors={capteurs}
      onDragEnd={fin}
      accessibility={{
        screenReaderInstructions: { draggable: t('cand.dnd.instructions') },
        announcements: {
          onDragStart: () => t('cand.dnd.debut'),
          onDragOver: ({ over }) =>
            over ? t('cand.dnd.survol', { statut: t(`cand.statuts.${String(over.id)}`) }) : '',
          onDragEnd: ({ over }) =>
            over ? t('cand.dnd.depose', { statut: t(`cand.statuts.${String(over.id)}`) }) : '',
          onDragCancel: () => t('cand.dnd.annule'),
        },
      }}
    >
      <div className="grid grid-cols-6 gap-3">
        {STATUTS.map((s) => (
          <Colonne key={s} statut={s} liste={colonnes[s]} onDeplacer={onDeplacer} />
        ))}
      </div>
    </DndContext>
  );
}

function Colonne({
  statut,
  liste,
  onDeplacer,
}: {
  statut: StatutCandidature;
  liste: Candidature[];
  onDeplacer: Deplacer;
}) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({ id: statut });
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={`col-${statut}`}
      data-testid={`colonne-${statut}`}
      data-colonne
      className={`min-h-40 rounded-xl border p-2 ${isOver ? 'border-accent bg-accent-light' : 'border-slate-200 bg-slate-50'}`}
    >
      <h2 id={`col-${statut}`} className="mb-2 px-1 text-sm font-semibold">
        {t(`cand.statuts.${statut}`)} ({liste.length})
      </h2>
      <ListeCartes liste={liste} onDeplacer={onDeplacer} deplacable />
    </section>
  );
}

function ListeCartes({
  liste,
  onDeplacer,
  deplacable,
}: {
  liste: Candidature[];
  onDeplacer: Deplacer;
  deplacable?: boolean;
}) {
  const { t } = useTranslation();
  if (!liste.length) return <p className="px-1 py-2 text-sm text-slate-500">{t('cand.aucune')}</p>;
  return (
    <ul className="grid gap-2">
      {liste.map((c) => (
        <Carte key={c.id} c={c} onDeplacer={onDeplacer} deplacable={deplacable} />
      ))}
    </ul>
  );
}

function Carte({
  c,
  onDeplacer,
  deplacable,
}: {
  c: Candidature;
  onDeplacer: Deplacer;
  deplacable?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: c.id,
    disabled: !deplacable,
  });
  const titre = c.poste || t('cand.sansTitre');
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;
  return (
    <li
      ref={setNodeRef}
      style={style}
      data-testid="carte-candidature"
      className={`surface space-y-2 p-3 ${isDragging ? 'relative z-10 shadow-lg' : ''}`}
    >
      <div className="flex items-start gap-1">
        <Link
          to={`/candidatures/${c.id}`}
          className="flex min-w-0 flex-1 flex-col items-start text-left"
        >
          <span className="block font-semibold break-words">{titre}</span>
          <span className="block text-sm break-words text-slate-600">{c.entreprise}</span>
        </Link>
        {deplacable && (
          <button
            type="button"
            className="min-h-11 min-w-8 cursor-grab touch-none rounded text-slate-500 hover:bg-slate-100"
            aria-label={t('cand.deplacer', { nom: titre })}
            {...attributes}
            {...listeners}
          >
            ⠿
          </button>
        )}
      </div>
      {c.relanceLe && c.statut !== 'refus' && c.statut !== 'offre' && (
        <p className="text-xs text-slate-600">
          {t('cand.relanceCourt', {
            date: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
              new Date(`${c.relanceLe}T12:00:00`),
            ),
          })}
        </p>
      )}
      <select
        aria-label={t('cand.changerStatut', { nom: titre })}
        className={`w-full rounded-md border-0 px-2 py-1.5 text-sm font-medium ${TEINTE[c.statut]}`}
        value={c.statut}
        onChange={(e) => onDeplacer(c, e.target.value as StatutCandidature)}
      >
        {STATUTS.map((s) => (
          <option key={s} value={s}>
            {t(`cand.statuts.${s}`)}
          </option>
        ))}
      </select>
    </li>
  );
}

/** Relances arrivées à échéance et export de toutes les relances vers l'agenda. */
function Relances({ toutes }: { toutes: Candidature[] }) {
  const { t, i18n } = useTranslation();
  const dues = relancesDues(toutes);
  const prevues = toutes.filter(aRelancer);
  if (!prevues.length) return null;
  const exporter = () =>
    void telechargerFichier(
      fichierIcs(prevues, i18n.language === 'en' ? 'en' : 'fr', 'cv-ats-relances.ics'),
    );
  return (
    <section
      className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3"
      aria-labelledby="titre-relances"
      data-testid="relances-dues"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="titre-relances" className="font-semibold text-amber-950">
          {t('cand.rappel.bandeau', { count: dues.length })}
        </h2>
        <button type="button" className="secondaire" onClick={exporter}>
          <Icone nom="telecharger" taille={18} />
          {t('cand.rappel.exporterTout', { count: prevues.length })}
        </button>
      </div>
      {dues.length > 0 && (
        <ul className="grid gap-1">
          {dues.map((c) => (
            <li key={c.id}>
              <Link to={`/candidatures/${c.id}`} className="text-amber-950 underline">
                {[c.poste, c.entreprise].filter(Boolean).join(', ') || t('cand.sansTitre')}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
