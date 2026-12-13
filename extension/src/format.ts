import { compressToEncodedURIComponent } from 'lz-string';
import type { OffreCapturee } from './extraire';

/** Adresse de l'application. Seule destination des données capturées. */
export const APP = 'https://fomenerene-ai.github.io/cv-ats/';
export const VERSION_FORMAT = 1;

/** Format compact : [version, titre, entreprise, lieu, description, url], compressé dans l'URL. */
export function encoderOffre(
  o: Pick<OffreCapturee, 'titre' | 'entreprise' | 'lieu' | 'description' | 'url'>,
) {
  return compressToEncodedURIComponent(
    JSON.stringify([VERSION_FORMAT, o.titre, o.entreprise, o.lieu, o.description, o.url]),
  );
}

export function lienApp(
  o: Pick<OffreCapturee, 'titre' | 'entreprise' | 'lieu' | 'description' | 'url'>,
  base = APP,
) {
  return `${base}#/import-offre/${encoderOffre(o)}`;
}
