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
  const { t } = useTranslation();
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

  async function creer(e: FormEvent) {
    e.preventDefault();
    const c = await creerCandidature({
      entreprise,
      poste,
      url,
      texteOffre: offre,
      cvId: cvId || null,
    });
    await navigate(`/candidatures/${c.id}`, { replace: true });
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
        <button
          type="submit"
          className="action w-full"
          disabled={!poste.trim() && !entreprise.trim()}
        >
          {t('cand.creer')}
        </button>
      </form>
    </div>
  );
}
