import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router';
import { Layout } from './Layout';
import { Accueil } from './ecrans/Accueil';
import { Parametres } from './ecrans/Parametres';
import { installerSauvegardeSortie } from '../store/cvStore';

// L'éditeur embarque le moteur PDF : chargé seulement à l'ouverture d'un CV.
const EcranEditeur = lazy(() =>
  import('../features/editeur/EcranEditeur').then((m) => ({ default: m.EcranEditeur })),
);

export function App() {
  useEffect(() => installerSauvegardeSortie(), []);
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Accueil />} />
          <Route
            path="cv/:id"
            element={
              <Suspense fallback={<p className="p-4 text-slate-600">…</p>}>
                <EcranEditeur />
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
