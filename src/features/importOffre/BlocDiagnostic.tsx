import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Diagnostic de capture à copier pour signaler un champ faux ou vide.
 * Il décrit la structure de la page (sources, sélecteurs, longueurs), pas l'offre complète.
 * Rien n'est envoyé : l'utilisateur le colle où il veut.
 */
export function BlocDiagnostic({ rapport, ouvert = false }: { rapport: string; ouvert?: boolean }) {
  const { t } = useTranslation();
  const [copie, setCopie] = useState(false);
  const copier = async () => {
    await navigator.clipboard.writeText(rapport);
    setCopie(true);
  };
  return (
    <details open={ouvert} className="surface p-4 sm:p-6">
      <summary className="cursor-pointer py-2 font-medium">{t('diagnostic.titre')}</summary>
      <div className="space-y-3 pt-2">
        <p className="text-sm text-slate-700">{t('diagnostic.aide')}</p>
        <pre
          className="max-h-64 overflow-auto rounded-md bg-slate-50 p-3 text-xs whitespace-pre-wrap"
          data-testid="diagnostic"
          tabIndex={0}
        >
          {rapport}
        </pre>
        <button type="button" className="secondaire w-full sm:w-auto" onClick={() => void copier()}>
          {t('diagnostic.copier')}
        </button>
        <p role="status" className="text-sm text-slate-700">
          {copie ? t('diagnostic.copie') : ''}
        </p>
      </div>
    </details>
  );
}
