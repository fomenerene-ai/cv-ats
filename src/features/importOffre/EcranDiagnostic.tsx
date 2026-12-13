import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { BlocDiagnostic } from './BlocDiagnostic';
import { decoderDiagnostic } from './format';

/** Ouvert par le favori quand aucune offre n'a été trouvée sur la page. */
export function EcranDiagnostic() {
  const { donnees = '' } = useParams();
  const { t } = useTranslation();
  const rapport = useMemo(() => decoderDiagnostic(donnees), [donnees]);
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 sm:py-6">
      <Link to="/" className="inline-flex items-center gap-2 text-slate-700">
        <Icone nom="retour" taille={18} />
        {t('importOffre.accueil')}
      </Link>
      <h1 className="text-2xl font-bold">{t('diagnostic.ecran')}</h1>
      {rapport ? (
        <>
          <p className="text-sm text-slate-700">{t('diagnostic.introuvable')}</p>
          <BlocDiagnostic rapport={rapport} ouvert />
        </>
      ) : (
        <p role="alert" className="surface p-4 text-red-800">
          {t('importOffre.invalide')}
        </p>
      )}
    </div>
  );
}
