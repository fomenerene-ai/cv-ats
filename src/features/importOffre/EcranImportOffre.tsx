import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { db } from '../../db/db';
import { enregistrerOffre } from '../../db/offres';
import { nouvelId } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import { useIaStore } from '../../store/iaStore';
import type { Prerempli } from '../candidatures/NouvelleCandidature';
import { champ, etiquette } from '../editeur/champs/styles';
import { BlocDiagnostic } from './BlocDiagnostic';
import { decoderOffre, texteOffre } from './format';

/**
 * Arrivée d'une offre capturée par l'extension ou le favori.
 * Rien n'est enregistré avant que l'utilisateur choisisse une action.
 */
export function EcranImportOffre() {
  const { donnees = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const offre = useMemo(() => decoderOffre(donnees), [donnees]);
  const cvs = useLiveQuery(() => db.cvs.orderBy('majLe').reverse().toArray(), []);
  const cle = useIaStore((e) => e.cle);
  const [cvChoisi, setCvChoisi] = useState<string | null>(null);
  const cvId = cvChoisi ?? cvs?.[0]?.id ?? '';

  if (!offre)
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-2xl font-bold">{t('importOffre.titre')}</h1>
        <p role="alert" className="surface p-4 text-red-800">
          {t('importOffre.invalide')}
        </p>
        <Link to="/" className="action inline-flex">
          {t('importOffre.accueil')}
        </Link>
      </div>
    );

  const creerCandidature = () => {
    const prerempli: Prerempli = {
      offre: texteOffre(offre),
      poste: offre.titre,
      entreprise: offre.entreprise,
      url: offre.url,
      cvId: cvId || null,
    };
    void navigate('/candidatures/nouvelle', { state: { prerempli } });
  };

  const analyser = async () => {
    if (!cvId) return;
    const id = nouvelId('o');
    await enregistrerOffre({
      id,
      titre: offre.titre,
      entreprise: offre.entreprise,
      url: offre.url,
      texte: texteOffre(offre),
      creeLe: new Date().toISOString(),
    });
    // Écrit d'abord une éventuelle modification en attente, sinon elle écraserait le lien.
    await useCvStore.getState().vider();
    await db.cvs.update(cvId, { offreLiee: id });
    await navigate(`/cv/${cvId}`, { state: { onglet: 'analyse' } });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 sm:py-6">
      <Link to="/" className="inline-flex items-center gap-2 text-slate-700">
        <Icone nom="retour" taille={18} />
        {t('importOffre.accueil')}
      </Link>
      <h1 className="text-2xl font-bold">{t('importOffre.titre')}</h1>
      <p className="text-sm text-slate-600">{t('importOffre.aide')}</p>

      <section aria-labelledby="offre-recue" className="surface space-y-2 p-4 sm:p-6">
        <h2 id="offre-recue" className="text-lg font-semibold break-words">
          {offre.titre || t('importOffre.sansTitre')}
        </h2>
        <p className="text-slate-700">
          {[offre.entreprise, offre.lieu].filter(Boolean).join(' · ')}
        </p>
        {offre.url && (
          <p className="text-sm break-all text-slate-600">
            {t('importOffre.source')}{' '}
            <a href={offre.url} target="_blank" rel="noopener noreferrer" className="underline">
              {new URL(offre.url).hostname}
            </a>
          </p>
        )}
        <details>
          <summary className="cursor-pointer py-2 text-sm font-medium">
            {t('importOffre.description', { n: offre.description.length })}
          </summary>
          <p className="max-h-80 overflow-y-auto text-sm whitespace-pre-line text-slate-800">
            {offre.description}
          </p>
        </details>
      </section>

      <section className="surface grid gap-4 p-4 sm:p-6">
        <div>
          <label htmlFor="import-cv" className={etiquette}>
            {t('importOffre.cv')}
          </label>
          <select
            id="import-cv"
            className={champ}
            value={cvId}
            onChange={(e) => setCvChoisi(e.target.value)}
          >
            <option value="">{t('cand.aucunCv')}</option>
            {cvs?.map((cv) => (
              <option key={cv.id} value={cv.id}>
                {cv.nom}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="action w-full" onClick={creerCandidature}>
          {t('importOffre.creer')}
        </button>
        <button
          type="button"
          className="secondaire w-full"
          disabled={!cvId}
          onClick={() => void analyser()}
        >
          {t('importOffre.analyser')}
        </button>
        <p className="text-sm text-slate-600">
          {!cvId
            ? t('importOffre.sansCv')
            : cle
              ? t('importOffre.adapterAvecCle')
              : t('importOffre.adapterSansCle')}
        </p>
      </section>
      {offre.diagnostic && <BlocDiagnostic rapport={offre.diagnostic} />}
    </div>
  );
}
