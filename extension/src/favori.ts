import { extraireOffre } from './extraire';
import { APP, lienApp } from './format';

/**
 * Favori « Envoyer à CV ATS » (bookmarklet) : même capture que l'extension, pour le téléphone.
 * Ouvre l'application avec l'offre dans le lien ; rien d'autre ne quitte la page.
 */
(() => {
  const en = !navigator.language.toLowerCase().startsWith('fr');
  const o = extraireOffre(document, location.href, window.getSelection()?.toString() ?? '');
  if (!o.description) {
    alert(
      en
        ? 'CV ATS: no job ad found on this page. Select the ad text, then tap the bookmark again.'
        : "CV ATS : aucune offre trouvée sur cette page. Sélectionnez le texte de l'offre, puis touchez à nouveau le favori.",
    );
    return;
  }
  const lien = lienApp(o, APP);
  const fenetre = window.open(lien, '_blank');
  if (!fenetre) location.href = lien;
})();
