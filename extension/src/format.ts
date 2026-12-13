import { compressToEncodedURIComponent } from 'lz-string';
import type { OffreCapturee } from './extraire';

/** Adresse de l'application. Seule destination des données capturées. */
export const APP = 'https://fomenerene-ai.github.io/cv-ats/';
export const VERSION_FORMAT = 1;

/** Taille maximale du diagnostic joint au lien. */
export const MAX_DIAGNOSTIC = 8000;

type Offre = Pick<OffreCapturee, 'titre' | 'entreprise' | 'lieu' | 'description' | 'url'>;

/**
 * Format compact : [version, titre, entreprise, lieu, description, url, diagnostic?],
 * compressé dans l'URL. Le diagnostic, facultatif, aide à signaler un champ mal capturé.
 */
export function encoderOffre(o: Offre, diagnostic = '') {
  const ligne = [VERSION_FORMAT, o.titre, o.entreprise, o.lieu, o.description, o.url];
  if (diagnostic) ligne.push(diagnostic.slice(0, MAX_DIAGNOSTIC));
  return compressToEncodedURIComponent(JSON.stringify(ligne));
}

export function lienApp(o: Offre, base = APP, diagnostic = '') {
  return `${base}#/import-offre/${encoderOffre(o, diagnostic)}`;
}

/** Diagnostic seul, quand aucune offre n'a été trouvée : [version, diagnostic]. */
export function lienDiagnostic(diagnostic: string, base = APP) {
  const donnees = compressToEncodedURIComponent(
    JSON.stringify([VERSION_FORMAT, diagnostic.slice(0, MAX_DIAGNOSTIC)]),
  );
  return `${base}#/diagnostic-capture/${donnees}`;
}
