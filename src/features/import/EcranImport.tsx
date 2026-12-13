import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { promptImport } from '../../ai/prompts/import';
import { Icone } from '../../app/composants/Icone';
import { enregistrerCv } from '../../db/cvs';
import { AttenteErreur } from '../ia/AttenteErreur';
import { BoutonIa } from '../ia/BoutonIa';
import { executer } from '../ia/useIa';
import { useTache } from '../ia/useTache';
import { versCv, type CvBrut, type ElementBrut, type SectionBrute } from './brut';
import { ErreurImport, lireFichier, type ErreurLecture } from './lecture';
import { structurerLocal } from './local';
import { verifierPresence, type Signalement } from './verifier';

const champ =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-accent';

const ETIQUETTES = {
  nom: 'ed.nomComplet',
  titre: 'ed.titrePoste',
  email: 'ed.email',
  tel: 'ed.tel',
  ville: 'ed.ville',
  linkedin: 'ed.linkedin',
  site: 'ed.site',
} as const;

interface Resultat {
  brut: CvBrut;
  methode: 'local' | 'ia' | 'linkedin';
  signales: Signalement[];
}

const periode = (e: ElementBrut) => [e.debut, e.enCours ? '…' : e.fin].filter(Boolean).join(' – ');

/** Aperçu lisible d'un élément importé : ce qui ira dans chaque champ. */
function Element({ e, type }: { e: ElementBrut; type: SectionBrute['type'] }) {
  const ligne = [e.titre, e.sousTitre, e.lieu, periode(e)].filter(Boolean).join(' · ');
  return (
    <li className="space-y-1 border-l-2 border-slate-200 pl-3">
      {ligne && <p className="font-medium">{ligne}</p>}
      {e.texte && <p className="whitespace-pre-wrap text-slate-700">{e.texte}</p>}
      {type === 'competences' && <p className="text-slate-700">{e.elements.join(', ')}</p>}
      {e.puces.length > 0 && (
        <ul className="list-disc pl-5 text-slate-700">
          {e.puces.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Import d'un CV PDF ou Word : lecture locale, découpage sans IA, structuration facultative
 * par l'IA, vérification section par section, puis création d'un NOUVEAU CV.
 */
export function EcranImport() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const idFichier = useId();
  const idNom = useId();
  const [lecture, setLecture] = useState<'repos' | 'encours'>('repos');
  const [erreur, setErreur] = useState<ErreurLecture | null>(null);
  const [lignes, setLignes] = useState<string[] | null>(null);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [exclues, setExclues] = useState<Set<number>>(new Set());
  const [nom, setNom] = useState('');
  const ia = useTache<Resultat>();

  const choisir = async (f: File | undefined) => {
    if (!f) return;
    setErreur(null);
    setLecture('encours');
    try {
      if (f.name.toLowerCase().endsWith('.zip')) {
        // Chargé à la demande : la lecture du ZIP ne pèse pas sur le premier affichage.
        const { lireArchiveLinkedIn } = await import('./linkedin');
        const r = await lireArchiveLinkedIn(f);
        setLignes(r.lus);
        setResultat({ brut: r.brut, methode: 'linkedin', signales: [] });
        setExclues(new Set());
        setNom(t('import.nomLinkedIn'));
        return;
      }
      const l = await lireFichier(f);
      setLignes(l);
      setResultat({ brut: structurerLocal(l), methode: 'local', signales: [] });
      setExclues(new Set());
      setNom(f.name.replace(/\.(pdf|docx)$/i, '').slice(0, 200));
    } catch (e) {
      setErreur(e instanceof ErreurImport ? e.code : 'illisible');
      setLignes(null);
      setResultat(null);
    } finally {
      setLecture('repos');
    }
  };

  const structurerIa = () => {
    if (!lignes) return;
    const texte = lignes.join('\n');
    void ia.lancer(async (signal) => {
      const r = await executer(promptImport, { texte }, signal);
      const v = verifierPresence(r, texte);
      return { brut: v.brut, methode: 'ia', signales: v.signales };
    });
  };
  if (ia.etat.etat === 'pret') {
    setResultat(ia.etat.resultat);
    setExclues(new Set());
    ia.fermer();
  }

  const creer = async () => {
    if (!resultat) return;
    const brut = {
      ...resultat.brut,
      sections: resultat.brut.sections.filter((_, i) => !exclues.has(i)),
    };
    const cv = versCv(brut, nom || t('import.nomParDefaut'));
    await enregistrerCv(cv);
    await navigate(`/cv/${cv.id}`);
  };

  const k = resultat?.brut.coordonnees;
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-5">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-600">
        <Icone nom="retour" taille={18} />
        {t('fiche.retour')}
      </Link>
      <h1 className="text-2xl font-bold">{t('import.titre')}</h1>

      <section className="surface space-y-3 p-5">
        <p className="text-sm text-slate-600">{t('import.aide')}</p>
        <p className="text-sm text-slate-600">{t('import.aideLinkedIn')}</p>
        <label htmlFor={idFichier} className="action w-full cursor-pointer sm:w-auto">
          <Icone nom="importer" taille={18} />
          {lecture === 'encours' ? t('import.lecture') : t('import.choisir')}
        </label>
        <input
          id={idFichier}
          type="file"
          accept=".pdf,.docx,.zip,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip"
          className="sr-only"
          data-testid="fichier-import"
          onChange={(e) => void choisir(e.target.files?.[0])}
        />
        {erreur && (
          <p role="alert" className="text-sm text-red-700" data-testid="erreur-import">
            {t(`import.erreur.${erreur}`)}
          </p>
        )}
      </section>

      {resultat && lignes && (
        <>
          <section className="surface space-y-3 p-5">
            <p role="status" data-testid="methode-import">
              {t(`import.methode.${resultat.methode}`)}
            </p>
            {resultat.methode === 'local' && (
              <BoutonIa
                libelle={t('import.structurerIa')}
                encours={ia.etat.etat === 'encours'}
                onLancer={structurerIa}
              />
            )}
            {resultat.signales.length > 0 && (
              <div
                role="alert"
                className="rounded-md bg-amber-50 p-3 text-sm text-amber-900"
                data-testid="alerte-import"
              >
                <p>{t('import.signales')}</p>
                <ul className="mt-1 list-disc pl-5">
                  {resultat.signales.map((s, i) => (
                    <li key={i}>
                      {s.lieu} : « {s.valeur} »
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <details>
              <summary className="cursor-pointer text-sm font-medium">
                {t(resultat.methode === 'linkedin' ? 'import.fichiersLus' : 'import.texteLu')}
              </summary>
              <pre
                className="mt-2 max-h-64 overflow-auto rounded-md bg-slate-50 p-3 text-xs whitespace-pre-wrap"
                data-testid="texte-lu"
              >
                {lignes.join('\n')}
              </pre>
            </details>
          </section>

          <section className="surface space-y-2 p-5" data-testid="import-coordonnees">
            <h2 className="titre-bloc">{t('ed.coordonnees')}</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {k &&
                (['nom', 'titre', 'email', 'tel', 'ville', 'linkedin', 'site'] as const)
                  .filter((c) => k[c])
                  .map((c) => (
                    <div key={c} className="contents">
                      <dt className="text-slate-600">{t(ETIQUETTES[c])}</dt>
                      <dd className="min-w-0 break-words">{k[c]}</dd>
                    </div>
                  ))}
            </dl>
          </section>

          {resultat.brut.sections.map((s, i) => (
            <section key={i} className="surface space-y-3 p-5" data-testid="import-section">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={!exclues.has(i)}
                  onChange={(e) => {
                    const n = new Set(exclues);
                    if (e.target.checked) n.delete(i);
                    else n.add(i);
                    setExclues(n);
                  }}
                />
                <span className="titre-bloc">{s.titre}</span>
                <span className="text-sm text-slate-500">
                  {t('import.elements', { n: s.elements.length })}
                </span>
              </label>
              {!exclues.has(i) && (
                <ul className="space-y-3 text-sm">
                  {s.elements.map((e, j) => (
                    <Element key={j} e={e} type={s.type} />
                  ))}
                </ul>
              )}
            </section>
          ))}
          {resultat.brut.sections.length === 0 && (
            <p className="text-sm text-amber-900">{t('import.aucuneSection')}</p>
          )}

          <section className="surface space-y-3 p-5">
            <div>
              <label htmlFor={idNom} className="mb-1.5 block text-sm font-medium">
                {t('accueil.nomCv')}
              </label>
              <input
                id={idNom}
                className={champ}
                value={nom}
                maxLength={200}
                onChange={(e) => setNom(e.target.value)}
              />
            </div>
            <p className="text-sm text-slate-600">
              {t('import.langueDetectee', { langue: t(`langues.${resultat.brut.langue}`) })}
            </p>
            <button type="button" className="action w-full" onClick={() => void creer()}>
              {t('import.creer')}
              <Icone nom="suite" taille={18} />
            </button>
          </section>
        </>
      )}
      <AttenteErreur
        titre={t('import.structurerIa')}
        etat={ia.etat}
        onReessayer={ia.reessayer}
        onFermer={ia.fermer}
      />
    </div>
  );
}
