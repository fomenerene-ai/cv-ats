import { DatesCandidature } from './Calendrier';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { enregistrerCandidature, supprimerCandidature } from '../../db/candidatures';
import { db } from '../../db/db';
import type { Candidature, StatutCandidature } from '../../schema';
import { ChampTexte } from '../editeur/champs/ChampTexte';
import { champ, etiquette } from '../editeur/champs/styles';
import { telechargerFichier } from '../pdf/exporter';
import { AssistantCandidature } from './AssistantCandidature';
import { PreparationEntretien } from './PreparationEntretien';
import { changerStatut } from './changerStatut';
import { fichierIcs } from './ics';
import { aRelancer } from './rappels';
import { STATUTS } from './statuts';

/** Fiche d'une candidature : chargement puis édition avec enregistrement automatique. */
export function EcranCandidature() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const initiale = useLiveQuery(async () => (await db.candidatures.get(id)) ?? null, [id]);
  if (initiale === undefined) return <p className="p-4 text-slate-600">…</p>;
  if (initiale === null)
    return (
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-6">
        <p>{t('cand.introuvable')}</p>
        <Link to="/candidatures" className="text-accent underline">
          {t('cand.retour')}
        </Link>
      </div>
    );
  return <Fiche key={initiale.id} initiale={initiale} />;
}

function Fiche({ initiale }: { initiale: Candidature }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [c, setC] = useState(initiale);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  const enAttente = useRef<Candidature | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);

  const cvs = useLiveQuery(() => db.cvs.orderBy('majLe').reverse().toArray(), []);
  const offre = useLiveQuery(
    async () => (c.offreId ? ((await db.offres.get(c.offreId)) ?? null) : null),
    [c.offreId],
  );
  const version = useLiveQuery(
    async () => (c.versionId ? ((await db.versions.get(c.versionId)) ?? null) : null),
    [c.versionId],
  );

  const vider = () => {
    clearTimeout(minuteur.current);
    if (enAttente.current) void enregistrerCandidature(enAttente.current);
    enAttente.current = null;
  };
  useEffect(() => vider, []);

  const maj = (patch: Partial<Candidature>) => {
    setC((x) => {
      const suivante = { ...x, ...patch };
      enAttente.current = suivante;
      return suivante;
    });
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(vider, 500);
  };

  const statut = async (s: StatutCandidature) => {
    vider();
    setOccupe(true);
    setErreur('');
    try {
      const r = await changerStatut(c, s, t);
      if (r) setC(r);
    } catch {
      setErreur(t('cand.erreurEnvoi'));
    } finally {
      setOccupe(false);
    }
  };

  const telechargerPiece = async () => {
    const p = c.pieceId ? await db.pieces.get(c.pieceId) : undefined;
    if (p)
      await telechargerFichier(
        new File([new Uint8Array(p.octets)], p.nomFichier, { type: p.type }),
      );
  };

  const analyser = async () => {
    if (!c.cvId || !c.offreId) return;
    vider();
    await db.cvs.update(c.cvId, { offreLiee: c.offreId });
    await navigate(`/cv/${c.cvId}`);
  };

  const supprimer = async () => {
    if (!window.confirm(t('cand.confirmerSuppression'))) return;
    clearTimeout(minuteur.current);
    enAttente.current = null;
    await supprimerCandidature(c);
    await navigate('/candidatures', { replace: true });
  };

  const date = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(iso));

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-4 sm:py-6">
      <Link to="/candidatures" className="inline-flex items-center gap-2 text-slate-700">
        <Icone nom="retour" taille={18} />
        {t('cand.retour')}
      </Link>
      <h1 className="text-2xl font-bold break-words">
        {[c.poste, c.entreprise].filter(Boolean).join(', ') || t('cand.sansTitre')}
      </h1>

      <section className="surface grid gap-4 p-4 sm:p-6" aria-label={t('cand.suivi')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cand-statut" className={etiquette}>
              {t('cand.statut')}
            </label>
            <select
              id="cand-statut"
              className={champ}
              value={c.statut}
              disabled={occupe}
              onChange={(e) => void statut(e.target.value as StatutCandidature)}
            >
              {STATUTS.map((s) => (
                <option key={s} value={s}>
                  {t(`cand.statuts.${s}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cand-relance" className={etiquette}>
              {t('cand.relance')}
            </label>
            <input
              id="cand-relance"
              type="date"
              className={champ}
              value={c.relanceLe ?? ''}
              onChange={(e) => maj({ relanceLe: e.target.value || null })}
            />
          </div>
        </div>
        <DatesCandidature id={c.id} />
        {aRelancer(c) && (
          <button
            type="button"
            className="secondaire"
            onClick={() =>
              void telechargerFichier(
                fichierIcs([c], i18n.language === 'en' ? 'en' : 'fr', 'cv-ats-relance.ics'),
              )
            }
          >
            <Icone nom="telecharger" taille={18} />
            {t('cand.rappel.agenda')}
          </button>
        )}
        {occupe && <p role="status">{t('cand.envoiEnCours')}</p>}
        {erreur && <p className="text-red-700">{erreur}</p>}
        {c.statut === 'a_postuler' && !occupe && (
          <button type="button" className="action" onClick={() => void statut('envoyee')}>
            {t('cand.marquerEnvoyee')}
          </button>
        )}
        {c.envoyeeLe && (
          <p className="text-sm text-slate-700">
            {t('cand.envoyeeLe', { date: date(c.envoyeeLe) })}
          </p>
        )}
        {c.pieceId && (
          <div className="rounded-md bg-slate-50 p-3" data-testid="piece-envoyee">
            <p className="mb-2 text-sm text-slate-700">
              {t('cand.pdfFige', { libelle: version?.cv.nom ?? '' })}
            </p>
            <button type="button" className="secondaire" onClick={() => void telechargerPiece()}>
              <Icone nom="telecharger" taille={18} />
              {t('cand.telechargerPdf')}
            </button>
          </div>
        )}
      </section>

      <section className="surface grid gap-4 p-4 sm:p-6" aria-label={t('cand.fiche')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <ChampTexte
            label={t('cand.poste')}
            value={c.poste}
            onChange={(poste) => maj({ poste })}
          />
          <ChampTexte
            label={t('cand.entreprise')}
            value={c.entreprise}
            onChange={(entreprise) => maj({ entreprise })}
          />
        </div>
        <ChampTexte
          label={t('cand.url')}
          type="url"
          value={c.url}
          maxLength={2000}
          onChange={(url) => maj({ url })}
        />
        <div>
          <label htmlFor="cand-cv-fiche" className={etiquette}>
            {t('cand.cv')}
          </label>
          <select
            id="cand-cv-fiche"
            className={champ}
            value={c.cvId ?? ''}
            disabled={!!c.pieceId}
            aria-describedby={c.pieceId ? 'cand-cv-fige' : undefined}
            onChange={(e) => maj({ cvId: e.target.value || null })}
          >
            <option value="">{t('cand.aucunCv')}</option>
            {cvs?.map((cv) => (
              <option key={cv.id} value={cv.id}>
                {cv.nom}
              </option>
            ))}
          </select>
          {c.pieceId && (
            <p id="cand-cv-fige" className="mt-1 text-sm text-slate-600">
              {t('cand.cvFige')}
            </p>
          )}
        </div>
        {c.cvId && c.offreId && (
          <button type="button" className="secondaire" onClick={() => void analyser()}>
            <Icone nom="analyse" taille={18} />
            {t('cand.analyser')}
          </button>
        )}
        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-1 font-medium">{t('cand.contact')}</legend>
          <ChampTexte
            label={t('cand.contactNom')}
            value={c.contact.nom}
            onChange={(nom) => maj({ contact: { ...c.contact, nom } })}
          />
          <ChampTexte
            label={t('ed.email')}
            type="email"
            value={c.contact.email}
            onChange={(email) => maj({ contact: { ...c.contact, email } })}
          />
          <ChampTexte
            label={t('ed.tel')}
            type="tel"
            maxLength={50}
            value={c.contact.tel}
            onChange={(tel) => maj({ contact: { ...c.contact, tel } })}
          />
        </fieldset>
        <ChampTexte
          label={t('cand.notes')}
          multiligne
          lignes={4}
          maxLength={20_000}
          value={c.notes}
          onChange={(notes) => maj({ notes })}
        />
      </section>

      <section className="surface grid gap-4 p-4 sm:p-6" aria-label={t('cand.documents')}>
        <AssistantCandidature c={c} onMaj={maj} />
        <ChampTexte
          label={t('cand.lettre')}
          multiligne
          lignes={10}
          maxLength={20_000}
          value={c.lettre}
          onChange={(lettre) => maj({ lettre })}
        />
        <ChampTexte
          label={t('cand.message')}
          multiligne
          lignes={6}
          maxLength={10_000}
          value={c.message}
          onChange={(message) => maj({ message })}
        />
      </section>

      <PreparationEntretien c={c} onMaj={maj} />

      {offre && (
        <details className="surface">
          <summary className="cursor-pointer px-4 py-3 font-semibold">{t('cand.offre')}</summary>
          <p className="px-4 pb-4 whitespace-pre-wrap text-slate-700">{offre.texte}</p>
        </details>
      )}

      {c.historique.length > 0 && (
        <section className="surface p-4 sm:p-6" aria-labelledby="cand-historique">
          <h2 id="cand-historique" className="mb-2 font-semibold">
            {t('cand.historique')}
          </h2>
          <ol className="space-y-1 text-sm text-slate-700">
            {c.historique.map((h, i) => (
              <li key={i}>
                {date(h.le)} : {t(`cand.statuts.${h.statut}`)}
              </li>
            ))}
          </ol>
        </section>
      )}

      <button type="button" className="secondaire text-red-700" onClick={() => void supprimer()}>
        {t('cand.supprimer')}
      </button>
    </div>
  );
}
