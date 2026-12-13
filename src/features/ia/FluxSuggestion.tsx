import { useTranslation } from 'react-i18next';
import { Dialogue } from './Dialogue';
import { PanneauSuggestion } from './PanneauSuggestion';
import type { EtatSuggestion } from './useSuggestion';

/** Affiche l'attente, l'erreur ou la suggestion avant/après d'un appel IA. */
export function FluxSuggestion({
  etat,
  onAppliquer,
  onReessayer,
  onFermer,
}: {
  etat: EtatSuggestion;
  onAppliquer: (v: string | string[]) => void;
  onReessayer: () => void;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  if (etat.etat === 'repos') return null;
  const titre = t(`ia.fonction.${etat.demande.fonction}`);
  if (etat.etat === 'encours')
    return (
      <Dialogue
        titre={titre}
        onFermer={onFermer}
        actions={[{ libelle: t('ia.annuler'), onClick: onFermer }]}
      >
        <p role="status" data-testid="ia-encours">
          {t('ia.encours')}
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
  return (
    <PanneauSuggestion
      titre={titre}
      suggestion={etat.suggestion}
      onAppliquer={(v) => {
        onAppliquer(v);
        onFermer();
      }}
      onFermer={onFermer}
    />
  );
}
