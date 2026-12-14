import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router';
import { Installation } from './ecrans/Installation';
import { Layout } from './Layout';
import { Accueil } from './ecrans/Accueil';
import { Parametres } from './ecrans/Parametres';
import { installerSauvegardeSortie } from '../store/cvStore';

// L'éditeur embarque le moteur PDF : chargé seulement à l'ouverture d'un CV.
const EcranEditeur = lazy(() =>
  import('../features/editeur/EcranEditeur').then((m) => ({ default: m.EcranEditeur })),
);

// Import : pdfjs et mammoth chargés seulement sur cet écran.
const EcranImport = lazy(() =>
  import('../features/import/EcranImport').then((m) => ({ default: m.EcranImport })),
);

// Page publique d'un CV partagé : hors de la mise en page de l'application.
const EcranPartage = lazy(() =>
  import('../features/partage/EcranPartage').then((m) => ({ default: m.EcranPartage })),
);

// Candidatures : écrans chargés à la demande (la fiche embarque le moteur PDF pour l'envoi).
const EcranCandidatures = lazy(() =>
  import('../features/candidatures/EcranCandidatures').then((m) => ({
    default: m.EcranCandidatures,
  })),
);
const NouvelleCandidature = lazy(() =>
  import('../features/candidatures/NouvelleCandidature').then((m) => ({
    default: m.NouvelleCandidature,
  })),
);
const EcranCandidature = lazy(() =>
  import('../features/candidatures/EcranCandidature').then((m) => ({
    default: m.EcranCandidature,
  })),
);

const EcranStatistiques = lazy(() =>
  import('../features/candidatures/EcranStatistiques').then((m) => ({
    default: m.EcranStatistiques,
  })),
);

// Arrivée d'une offre capturée par l'extension ou le favori.
const EcranImportOffre = lazy(() =>
  import('../features/importOffre/EcranImportOffre').then((m) => ({
    default: m.EcranImportOffre,
  })),
);
const EcranDiagnostic = lazy(() =>
  import('../features/importOffre/EcranDiagnostic').then((m) => ({
    default: m.EcranDiagnostic,
  })),
);

// Banque de réalisations.
const EcranRealisations = lazy(() =>
  import('../features/realisations/EcranRealisations').then((m) => ({
    default: m.EcranRealisations,
  })),
);

const attente = <p className="p-4 text-slate-600">…</p>;

export function App() {
  useEffect(() => installerSauvegardeSortie(), []);
  return (
    <HashRouter>
      <Routes>
        <Route
          path="view/:donnees"
          element={
            <Suspense fallback={<p className="p-4 text-slate-600">…</p>}>
              <EcranPartage />
            </Suspense>
          }
        />
        <Route element={<Layout />}>
          <Route index element={<Accueil />} />
          <Route path="installation" element={<Installation />} />
          <Route
            path="cv/:id"
            element={
              <Suspense fallback={<p className="p-4 text-slate-600">…</p>}>
                <EcranEditeur />
              </Suspense>
            }
          />
          <Route
            path="importer"
            element={
              <Suspense fallback={<p className="p-4 text-slate-600">…</p>}>
                <EcranImport />
              </Suspense>
            }
          />
          <Route
            path="candidatures"
            element={
              <Suspense fallback={attente}>
                <EcranCandidatures />
              </Suspense>
            }
          />
          <Route
            path="candidatures/nouvelle"
            element={
              <Suspense fallback={attente}>
                <NouvelleCandidature />
              </Suspense>
            }
          />
          <Route
            path="candidatures/statistiques"
            element={
              <Suspense fallback={attente}>
                <EcranStatistiques />
              </Suspense>
            }
          />
          <Route
            path="candidatures/:id"
            element={
              <Suspense fallback={attente}>
                <EcranCandidature />
              </Suspense>
            }
          />
          <Route
            path="import-offre/:donnees"
            element={
              <Suspense fallback={attente}>
                <EcranImportOffre />
              </Suspense>
            }
          />
          <Route
            path="diagnostic-capture/:donnees"
            element={
              <Suspense fallback={attente}>
                <EcranDiagnostic />
              </Suspense>
            }
          />
          <Route
            path="realisations"
            element={
              <Suspense fallback={attente}>
                <EcranRealisations />
              </Suspense>
            }
          />
          <Route path="parametres" element={<Parametres />} />
          <Route path="*" element={<Accueil />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
