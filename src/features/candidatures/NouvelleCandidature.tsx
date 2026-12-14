import { doublons } from './doublons';
import { classementCv } from '../../db/classement';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { creerCandidature } from '../../db/candidatures';
import { db } from '../../db/db';
import { ChampTexte } from '../editeur/champs/ChampTexte';
import { champ, etiquette } from '../editeur/champs/styles';
import { devinerOffre } from './devinerOffre';

/** Valeurs transmises par l'écran d'arrivée d'une offre capturée. */
export interface Prerempli {
  offre: string;
  poste: string;
  entreprise: string;
  url: string;
  cvId: string | null;
}

/** Création rapide : coller l'offre, vérifier poste et entreprise, choisir le CV. */
export function NouvelleCandidature() {
  const { t, i18n } = useTranslation();
  const candidatures = useLiveQuery(() => db.candidatures.orderBy('majLe').reverse().toArray(), []);
  const [accord, confirmer] = useState('');
  const [creation, enCours] = useState(false);
  const [erreur, signaler] = useState(false);
  const navigate = useNavigate();
  const p = (useLocation().state as { prerempli?: Prerempli } | null)?.prerempli;
  const cvs = useLiveQuery(async () => {
    const { archives } = await classementCv();
    const liste = await db.cvs.orderBy('majLe').reverse().toArray();
    return liste.filter((cv) => !archives.has(cv.id) || cv.id === p?.cvId);
  }, [p?.cvId]);
  const [offre, setOffre] = useState(p?.offre ?? '');
  const [poste, setPoste] = useState(p?.poste ?? '');
  const [entreprise, setEntreprise] = useState(p?.entreprise ?? '');
  const [url, setUrl] = useState(p?.url ?? '');
  const [cvChoisi, setCvChoisi] = useState<string | null>(p?.cvId ?? null);
  // Tant que l'utilisateur n'a pas retouché un champ, il suit le texte de l'offre.
  // Une offre capturée arrive avec poste et entreprise lus sur la page : on les garde.
  const [touches, setTouches] = useState({
    poste: Boolean(p?.poste),
    entreprise: Boolean(p?.entreprise),
  });
  const cvId = cvChoisi ?? cvs?.[0]?.id ?? '';

  const majOffre = (texte: string) => {
    setOffre(texte);
    const d = devinerOffre(texte);
    if (!touches.poste) setPoste(d.poste);
    if (!touches.entreprise) setEntreprise(d.entreprise);
    if (!url) {
      const lien = /https?:\/\/\S+/.exec(texte)?.[0];
      if (lien) setUrl(lien.slice(0, 2000));
    }
  };

  const proches = doublons(candidatures ?? [], { poste, entreprise, url });
  const signature = JSON.stringify([poste, entreprise, url, proches.map((x) => x.c.id)]);
  const bloque =
    creation ||
    !candidatures ||
    !cvs ||
    (!poste.trim() && !entreprise.trim()) ||
    (proches.length > 0 && accord !== signature);
  async function creer(e: FormEvent) {
    e.preventDefault();
    if (bloque) return;
    signaler(false);
    enCours(true);
    try {
      const c = await creerCandidature({
        entreprise,
        poste,
        url,
        texteOffre: offre,
        cvId: cvId || null,
      });
      await navigate(`/candidatures/${c.id}`, { replace: true });
    } catch {
      signaler(true);
      enCours(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 sm:py-6">
      <Link to="/candidatures" className="inline-flex items-center gap-2 text-slate-700">
        <Icone nom="retour" taille={18} />
        {t('cand.retour')}
      </Link>
      <h1 className="text-2xl font-bold">{t('cand.nouvelle')}</h1>
      <form onSubmit={(e) => void creer(e)} className="surface grid gap-4 p-4 sm:p-6">
        <ChampTexte
          label={t('cand.offre')}
          aide={t('cand.offreAide')}
          value={offre}
          onChange={majOffre}
          multiligne
          lignes={6}
          maxLength={50_000}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <ChampTexte
            label={t('cand.poste')}
            value={poste}
            onChange={(v) => {
              setPoste(v);
              setTouches((x) => ({ ...x, poste: true }));
            }}
          />
          <ChampTexte
            label={t('cand.entreprise')}
            value={entreprise}
            onChange={(v) => {
              setEntreprise(v);
              setTouches((x) => ({ ...x, entreprise: true }));
            }}
          />
        </div>
        <ChampTexte
          label={t('cand.url')}
          type="url"
          value={url}
          onChange={setUrl}
          maxLength={2000}
        />
        <div>
          <label htmlFor="cand-cv" className={etiquette}>
            {t('cand.cv')}
          </label>
          <select
            id="cand-cv"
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
        {proches.length > 0 && (
          <section
            aria-labelledby="titre-doublons"
            className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950"
          >
            <p role="status" id="titre-doublons" className="font-semibold">
              {t('doublons.nombre', { count: proches.length })}
            </p>
            <ul className="max-h-56 divide-y divide-amber-200 overflow-auto p-1">
              {proches.map(({ c, lien }) => (
                <li key={c.id}>
                  <Link
                    to={'/candidatures/' + c.id}
                    className="w-full justify-between gap-2 rounded-lg py-2 hover:underline"
                  >
                    <span className="min-w-0">
                      <strong className="block text-accent">
                        {[c.poste, c.entreprise].filter(Boolean).join(' · ') || t('cand.sansTitre')}
                      </strong>
                      {t(lien ? 'doublons.lien' : 'doublons.poste')} ·{' '}
                      {t('cand.statuts.' + c.statut)} ·{' '}
                      {new Date(c.creeLe).toLocaleDateString(i18n.language)}
                    </span>
                    <Icone nom="suite" taille={17} />
                  </Link>
                </li>
              ))}
            </ul>
            <label className="flex cursor-pointer items-center gap-3 font-medium">
              <input
                type="checkbox"
                className="size-5 accent-accent"
                checked={accord === signature}
                onChange={(e) => confirmer(e.target.checked ? signature : '')}
              />
              {t('doublons.confirmer')}
            </label>
          </section>
        )}
        {erreur && (
          <p role="alert" className="text-sm text-red-700">
            {t('doublons.erreur')}
          </p>
        )}
        <button type="submit" className="action w-full" disabled={bloque}>
          {t('cand.creer')}
        </button>
      </form>
    </div>
  );
}
