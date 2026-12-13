import { diagnostiquer } from './diagnostic';

/**
 * Injecté dans l'onglet actif après un clic sur l'icône (permission activeTab).
 * Dépose le résultat dans le monde isolé de l'extension ; le popup le relit ensuite.
 */
(window as unknown as { __cvAtsOffre: unknown }).__cvAtsOffre = diagnostiquer(
  document,
  location.href,
  window.getSelection()?.toString() ?? '',
);
