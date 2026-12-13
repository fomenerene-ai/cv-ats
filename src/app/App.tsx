import { useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router';
import { Layout } from './Layout';
import { Accueil } from './ecrans/Accueil';
import { FicheCv } from './ecrans/FicheCv';
import { Parametres } from './ecrans/Parametres';
import { installerSauvegardeSortie } from '../store/cvStore';

export function App() {
  useEffect(() => installerSauvegardeSortie(), []);
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Accueil />} />
          <Route path="cv/:id" element={<FicheCv />} />
          <Route path="parametres" element={<Parametres />} />
          <Route path="*" element={<Accueil />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
