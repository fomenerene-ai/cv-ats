import type { Repere } from '../ats/ui/Comparaison';
import { Exigences, type Revue } from '../ats/ui/Exigences';
import { Relecture } from './Relecture';
import { CadreApercu } from './CadreApercu';
import { AideIa } from '../ia/AideIa';
import { Icone } from '../../app/composants/Icone';
import type { KeyboardEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useCvStore } from '../../store/cvStore';
import { useNavigationStore } from '../../store/navigationStore';
import type { Cible } from '../ats/types';
import { PanneauAnalyse } from '../ats/ui/PanneauAnalyse';
import { useAllerAuChamp } from '../ats/useAllerAuChamp';
import { useAnalyse } from '../ats/useAnalyse';
import { useOffre } from '../ats/useOffre';
import { motsClesDepuisIa } from '../ats/offre';
import { useMediaQuery } from '../../app/composants/useMediaQuery';
import { Apercu } from '../apercu/Apercu';
import { usePdf } from '../apercu/usePdf';
import { genererPdfCv } from '../pdf/client';
import { telechargerPdf } from '../pdf/exporter';
import { boutonPrincipal } from './champs/styles';
import { FormCoordonnees } from './formulaires/FormCoordonnees';
import { PanneauFormat } from './PanneauFormat';
import { PanneauSections } from './PanneauSections';
import { TraductionCv } from '../ia/TraductionCv';
import { ProfilLinkedin } from '../ia/ProfilLinkedin';
import { Coach } from '../ia/Coach';
import { AutresExports } from '../export/AutresExports';
import { PartageCv } from '../partage/PartageCv';

type Onglet = 'contenu' | 'format' | 'apercu' | 'analyse';
type Volet = 'apercu' | 'analyse';

function naviguer(e: KeyboardEvent<HTMLDivElement>) {
  const boutons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const index = boutons.indexOf(e.target as HTMLButtonElement);
  if (index < 0) return;
  const n = boutons.length;
  const destination: Record<string, number> = {
    ArrowRight: (index + 1) % n,
    ArrowLeft: (index + n - 1) % n,
    Home: 0,
    End: n - 1,
  };
  const prochain = boutons[destination[e.key] ?? -1];
  if (!prochain) return;
  e.preventDefault();
  prochain.focus();
  prochain.click();
}

export function EcranEditeur() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const { cv, etat, erreur, charger, fermer } = useCvStore();
  const [trouve, setTrouve] = useState<boolean | null>(null);
  // Une offre capturée ouvre directement l'analyse.
  // Onglet demandé par l'écran précédent (offre capturée) ou par l'adresse (?onglet=analyse).
  const [parametres] = useSearchParams();
  const ongletDemande =
    (useLocation().state as { onglet?: Onglet } | null)?.onglet ??
    (parametres.get('onglet') === 'analyse' ? 'analyse' : undefined);
  const [onglet, setOnglet] = useState<Onglet>(ongletDemande ?? 'contenu');
  const large = useMediaQuery('(min-width: 1024px)');
  const [export_, setExport] = useState<'repos' | 'encours' | 'erreur'>('repos');
  const pdf = usePdf(cv && cv.id === id ? cv : null);
  const offre = useOffre(cv && cv.id === id ? cv : null);
  // Conservée entre les onglets, uniquement tant que ce CV et cette offre restent ouverts.
  const [revue, setRevue] = useState<Revue>(() => new Map());
  const [source, setSource] = useState({ id, texte: offre.champs.texte });
  if (source.id !== id || source.texte !== offre.champs.texte) {
    setSource({ id, texte: offre.champs.texte });
    if (revue.size) setRevue(new Map());
  }
  const { motsClesIa, utiliserIa } = offre.champs;
  const enrichis = useMemo(
    () => (utiliserIa && motsClesIa?.length ? motsClesDepuisIa(motsClesIa) : undefined),
    [utiliserIa, motsClesIa],
  );
  const ats = useAnalyse(pdf.pour, pdf.resultat, offre.champs.texte, enrichis);
  // Suivi temporaire, conservé en changeant d’onglet sans enregistrer le contenu du CV.
  const [suivi, setSuivi] = useState<{
    id: string;
    texte: string;
    enrichis: typeof enrichis;
    avant: Repere;
  } | null>(null);
  if (
    suivi &&
    (suivi.id !== id || suivi.texte !== offre.champs.texte || suivi.enrichis !== enrichis)
  )
    setSuivi(null);
  const [volet, setVolet] = useState<Volet>(ongletDemande === 'analyse' ? 'analyse' : 'apercu');
  // Mobile : après un clic dans le rapport, un bouton ramène à l'analyse.
  const [retour, setRetour] = useState(false);
  const aller = useNavigationStore((e) => e.aller);
  useAllerAuChamp(onglet);

  useEffect(() => {
    let actif = true;
    void charger(id).then((ok) => actif && setTrouve(ok));
    return () => {
      actif = false;
      void fermer();
    };
  }, [id, charger, fermer]);

  if (trouve === false) {
    return (
      <div className="space-y-4 px-4 py-6">
        <p>{t('fiche.introuvable')}</p>
        <Link to="/" className="text-accent underline">
          {t('fiche.retour')}
        </Link>
      </div>
    );
  }
  if (!cv || cv.id !== id) return null;

  const exporter = async () => {
    setExport('encours');
    try {
      await useCvStore.getState().vider();
      const actuel = useCvStore.getState().cv ?? cv;
      const r = await genererPdfCv(actuel);
      await telechargerPdf(actuel, r.octets);
      setExport('repos');
    } catch {
      setExport('erreur');
    }
  };

  // Sur grand écran, aperçu et analyse sont à droite en permanence : pas d'onglet dédié.
  const ONGLETS: Onglet[] = large
    ? ['contenu', 'format']
    : ['contenu', 'format', 'apercu', 'analyse'];
  const ongletActif: Onglet =
    large && (onglet === 'apercu' || onglet === 'analyse') ? 'contenu' : onglet;

  const allerAuChamp = (c: Cible) => {
    setOnglet(c.type === 'format' ? 'format' : 'contenu');
    if (!large) setRetour(true);
    aller(c);
  };
  const analyse = (
    <PanneauAnalyse
      cv={cv}
      analyse={ats.analyse}
      avant={suivi?.avant ?? null}
      onComparer={(avant) =>
        setSuivi(avant ? { id, texte: offre.champs.texte, enrichis, avant } : null)
      }
      calcul={ats.calcul || pdf.etat === 'calcul'}
      erreur={ats.erreur ?? pdf.erreur}
      exigences={
        offre.champs.texte.trim() && (
          <Exigences
            cv={cv}
            key={offre.champs.texte}
            texte={offre.champs.texte}
            revue={revue}
            onChanger={setRevue}
          />
        )
      }
      offre={offre.champs}
      onOffre={offre.maj}
      onAller={allerAuChamp}
    />
  );
  const classeOnglet =
    'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-center text-xs leading-tight font-semibold text-slate-600 hover:bg-accent-light aria-selected:bg-accent aria-selected:text-white aria-selected:shadow-sm lg:flex-row lg:gap-2 lg:text-sm';
  const retourVisible = retour && !large && ongletActif !== 'analyse';
  return (
    <div
      data-retour={retourVisible}
      className="editeur mx-auto max-w-7xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:px-7 lg:pb-6"
    >
      <div className="mb-4 pt-1 lg:mb-5 lg:pt-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <Link to="/" className="gap-2 text-sm font-medium text-slate-600 hover:text-accent">
            <Icone nom="retour" taille={16} />
            {t('fiche.retour')}
          </Link>
          <p
            role="status"
            aria-live="polite"
            className={`flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold ${etat === 'erreur' ? 'text-red-700' : etat === 'enregistre' ? 'text-teal-800' : 'text-accent'}`}
            data-testid="etat"
          >
            {etat === 'enregistre' ? (
              <Icone nom="valider" taille={16} />
            ) : (
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-current" />
            )}
            {t(`fiche.etat.${etat}`, { message: erreur ?? '' })}
          </p>
        </div>
        <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <h1 className="min-w-0 text-2xl leading-tight font-bold lg:text-[30px]">{cv.nom}</h1>
          <div className="exports-cv">
            <button
              type="button"
              className={boutonPrincipal}
              disabled={export_ === 'encours'}
              onClick={() => void exporter()}
            >
              <Icone nom="telecharger" taille={18} />
              {export_ === 'encours' ? t('ed.exportEnCours') : t('ed.exporter')}
            </button>
            <PartageCv cv={cv} />
            <AutresExports cv={cv} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 lg:justify-between">
          <div className="outils-ia">
            <TraductionCv cv={cv} />
            <ProfilLinkedin cv={cv} />
            <Coach cv={cv} />
          </div>
          <AideIa id="aide-ia-editeur" />
        </div>
        <Relecture
          cv={cv}
          onAller={(cible) => {
            setRetour(false);
            setOnglet('contenu');
            aller(cible);
          }}
        />
        {export_ === 'erreur' && (
          <p className="w-full text-sm text-red-700">{t('ed.exportErreur')}</p>
        )}
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6">
        <div className="min-w-0">
          <div
            role="tablist"
            aria-label={t('ed.onglets')}
            onKeyDown={naviguer}
            className="onglets fixed inset-x-0 bottom-0 z-30 flex items-stretch gap-1 border-t border-slate-200 bg-white px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] lg:sticky lg:top-2 lg:mb-4 lg:rounded-2xl lg:border lg:p-1"
          >
            {ONGLETS.map((o) => (
              <button
                key={o}
                type="button"
                role="tab"
                id={`onglet-${o}`}
                aria-selected={ongletActif === o}
                aria-controls={`panneau-${o}`}
                tabIndex={ongletActif === o ? 0 : -1}
                className={classeOnglet}
                onClick={() => {
                  setOnglet(o);
                  if (!large && o !== ongletActif) window.scrollTo(0, 0);
                  setRetour(false);
                }}
              >
                <Icone nom={o} />
                <span className="flex min-h-[2.5em] items-center lg:min-h-0">
                  {t(`ed.onglet.${o}`)}
                </span>
              </button>
            ))}
          </div>
          {ongletActif === 'contenu' && (
            <div
              role="tabpanel"
              id="panneau-contenu"
              aria-labelledby="onglet-contenu"
              className="space-y-4"
            >
              <section aria-labelledby="titre-coordonnees" className="surface p-4 lg:p-6">
                <h2
                  id="titre-coordonnees"
                  className="titre-bloc mb-5 border-b border-slate-100 pb-4"
                >
                  <Icone nom="profil" />
                  {t('ed.coordonnees')}
                </h2>
                <FormCoordonnees cv={cv} />
              </section>
              <section aria-labelledby="titre-sections">
                <h2 id="titre-sections" className="titre-bloc mt-6 mb-1">
                  <Icone nom="sections" />
                  {t('ed.sections')}
                </h2>
                <p className="mb-3 text-sm text-slate-600">{t('ed.sectionsAide')}</p>
                <PanneauSections cv={cv} />
              </section>
            </div>
          )}
          {ongletActif === 'format' && (
            <div role="tabpanel" id="panneau-format" aria-labelledby="onglet-format">
              <PanneauFormat cv={cv} />
            </div>
          )}
          {!large && onglet === 'apercu' && (
            <div
              role="tabpanel"
              id="panneau-apercu"
              aria-labelledby="onglet-apercu"
              className="lg:hidden"
            >
              <CadreApercu>
                <Apercu {...pdf} tailleDemandee={cv.format.taillePolice} />
              </CadreApercu>
            </div>
          )}
          {onglet === 'analyse' && !large && (
            <div role="tabpanel" id="panneau-analyse" aria-labelledby="onglet-analyse">
              {analyse}
            </div>
          )}
          {retourVisible && (
            <button
              type="button"
              className={`${boutonPrincipal} fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 rounded-none shadow-lg`}
              onClick={() => {
                setOnglet('analyse');
                window.scrollTo(0, 0);
                setRetour(false);
              }}
            >
              {t('ats.retourRapport')}
            </button>
          )}
        </div>
        {large && (
          <aside aria-label={t(`ed.onglet.${volet}`)}>
            <div className="sticky top-2 max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-2xl [scroll-padding-top:4rem]">
              <div
                role="tablist"
                aria-label={t('ed.onglets')}
                onKeyDown={naviguer}
                className="onglets sticky top-0 z-10 mb-4 flex gap-1 rounded-2xl border border-slate-200 bg-white p-1"
              >
                {(['apercu', 'analyse'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    id={`onglet-${v}`}
                    aria-selected={volet === v}
                    aria-controls={`panneau-${v}`}
                    tabIndex={volet === v ? 0 : -1}
                    className={classeOnglet}
                    onClick={(e) => {
                      setVolet(v);
                      e.currentTarget.closest('aside')?.firstElementChild?.scrollTo(0, 0);
                    }}
                  >
                    <Icone nom={v} />
                    {t(`ed.onglet.${v}`)}
                  </button>
                ))}
              </div>
              <div role="tabpanel" id={`panneau-${volet}`} aria-labelledby={`onglet-${volet}`}>
                {volet === 'apercu' ? (
                  <CadreApercu>
                    <Apercu {...pdf} tailleDemandee={cv.format.taillePolice} />
                  </CadreApercu>
                ) : (
                  analyse
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
