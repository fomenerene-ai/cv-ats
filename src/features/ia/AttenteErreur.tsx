import { useTranslation } from 'react-i18next';
import { Dialogue } from './Dialogue';
import type { EtatTache } from './useTache';

/** Dialogue d'attente ou d'erreur commun aux tâches IA globales. */
export function AttenteErreur<T>({
  titre,
  etat,
  onReessayer,
  onFermer,
}: {
  titre: string;
  etat: EtatTache<T>;
  onReessayer: () => void;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  if (etat.etat === 'encours')
    return (
      <Dialogue
        titre={titre}
        onFermer={onFermer}
        actions={[{ libelle: t('ia.annuler'), onClick: onFermer }]}
      >
        <p role="status" data-testid="ia-encours">
          {t('ia.encoursLong')}
        </p>
      </Dialogue>
    );
  if (etat.etat === 'erreur')
    return (
      <Dialogue
        titre={titre}
        onFermer={onFermer}
        actions={[
          { libelle: t('ia.reessayer'), principal: true, onClick: onReessayer },
          { libelle: t('ia.fermer'), onClick: onFermer },
        ]}
      >
        <p role="alert" className="text-red-800" data-testid="ia-erreur">
          {t(`ia.erreur.${etat.code}`)}
        </p>
      </Dialogue>
    );
  return null;
}
