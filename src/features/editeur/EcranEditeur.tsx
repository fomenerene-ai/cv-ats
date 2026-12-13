import { Icone } from '../../app/composants/Icone';
import type { KeyboardEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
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
import { Coach } from '../ia/Coach';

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
  const [onglet, setOnglet] = useState<Onglet>('contenu');
  const large = useMediaQuery('(min-width: 1024px)');
  const [export_, setExport] = useState<'repos' | 'encours' | 'erreur'>('repos');
  const pdf = usePdf(cv && cv.id === id ? cv : null);
  const offre = useOffre(cv && cv.id === id ? cv : null);
  const { motsClesIa, utiliserIa } = offre.champs;
  const enrichis = useMemo(
    () => (utiliserIa && motsClesIa?.length ? motsClesDepuisIa(motsClesIa) : undefined),
    [utiliserIa, motsClesIa],
  );
  const ats = useAnalyse(pdf.pour, pdf.resultat, offre.champs.texte, enrichis);
  const [volet, setVolet] = useState<Volet>('apercu');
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
      calcul={ats.calcul || pdf.etat === 'calcul'}
      erreur={ats.erreur ?? pdf.erreur}
      offre={offre.champs}
      onOffre={offre.maj}
      onAller={allerAuChamp}
    />
  );
  const classeOnglet =
    'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-center text-xs leading-tight font-semibold text-slate-600 hover:bg-slate-50 aria-selected:bg-accent-light aria-selected:text-accent lg:flex-row lg:gap-2 lg:text-sm';
  const retourVisible = retour && !large && ongletActif !== 'analyse';
  return (
    <div
      data-retour={retourVisible}
      className="editeur mx-auto max-w-7xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:px-7 lg:pb-6"
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link to="/" className="text-sm text-accent underline">
          {t('fiche.retour')}
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{cv.nom}</h1>
        <p role="status" aria-live="polite" className="text-sm text-slate-600" data-testid="etat">
          {t(`fiche.etat.${etat}`, { message: erreur ?? '' })}
        </p>
        <TraductionCv cv={cv} />
        <Coach cv={cv} />
        <button
          type="button"
          className={boutonPrincipal}
          disabled={export_ === 'encours'}
          onClick={() => void exporter()}
        >
          {export_ === 'encours' ? t('ed.exportEnCours') : t('ed.exporter')}
        </button>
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
                <span className="flex min-h-[2.5em] items-center lg:min-h-0">{t(`ed.onglet.${o}`)}</span>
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
              <section
                aria-labelledby="titre-coordonnees"
                className="rounded-lg bg-white p-4 shadow-sm"
              >
                <h2 id="titre-coordonnees" className="mb-3 font-semibold">
                  {t('ed.coordonnees')}
                </h2>
                <FormCoordonnees cv={cv} />
              </section>
              <section aria-labelledby="titre-sections">
                <h2 id="titre-sections" className="mb-1 font-semibold">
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
              <Apercu {...pdf} tailleDemandee={cv.format.taillePolice} />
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
                  <Apercu {...pdf} tailleDemandee={cv.format.taillePolice} />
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
