import { diagnostiquer } from './diagnostic';
import { APP, lienApp, lienDiagnostic } from './format';

/**
 * Favori « Envoyer à CV ATS » (bookmarklet) : même capture que l'extension, pour le téléphone.
 * Ouvre l'application avec l'offre et son diagnostic dans le lien ; rien d'autre ne quitte la page.
 */
(() => {
  const en = !navigator.language.toLowerCase().startsWith('fr');
  const { offre: o, rapport } = diagnostiquer(
    document,
    location.href,
    window.getSelection()?.toString() ?? '',
  );
  let lien: string;
  if (o.description) lien = lienApp(o, APP, rapport);
  else {
    const voir = confirm(
      en
        ? 'CV ATS: no job ad found on this page. Select the ad text, then tap the bookmark again.\n\nOK: open the capture diagnostic in CV ATS.'
        : "CV ATS : aucune offre trouvée sur cette page. Sélectionnez le texte de l'offre, puis touchez à nouveau le favori.\n\nOK : ouvrir le diagnostic de capture dans CV ATS.",
    );
    if (!voir) return;
    lien = lienDiagnostic(rapport, APP);
  }
  const fenetre = window.open(lien, '_blank');
  if (!fenetre) location.href = lien;
})();
