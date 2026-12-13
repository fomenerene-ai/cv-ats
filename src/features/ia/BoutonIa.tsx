import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AideIa } from './AideIa';
import { Icone } from '../../app/composants/Icone';
import { useIaStore } from '../../store/iaStore';
import { Dialogue } from './Dialogue';
import { useDisponibiliteIa } from './useIa';

interface Props {
  libelle: string;
  onLancer: () => void;
  encours?: boolean;
  /** Texte d'aide affiché sous le bouton grisé : une seule fois par groupe de boutons. */
  expliquer?: boolean;
  aideCommune?: string;
}

const classe =
  'inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-900 hover:bg-violet-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-600';

/** Bouton d'une fonction IA : grisé avec explication sans clé ou hors ligne. */
export function BoutonIa({ libelle, onLancer, encours, expliquer = true, aideCommune }: Props) {
  const { t } = useTranslation();
  const raison = useDisponibiliteIa();
  const consentement = useIaStore((e) => e.consentement);
  const [demande, setDemande] = useState(false);
  const idAide = useId();
  const indispo = raison !== null && raison !== 'chargement';
  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1">
      <button
        type="button"
        className={classe}
        disabled={raison !== null || encours}
        aria-describedby={indispo ? (expliquer ? idAide : aideCommune) : undefined}
        title={indispo ? t(`ia.indispo.${raison}`) : undefined}
        data-testid="bouton-ia"
        onClick={() => (consentement ? onLancer() : setDemande(true))}
      >
        <Icone nom="ia" taille={17} />
        {encours ? t('ia.encours') : libelle}
      </button>
      {indispo && expliquer && <AideIa id={idAide} />}
      {demande && (
        <Dialogue
          titre={t('ia.consentement.titre')}
          onFermer={() => setDemande(false)}
          actions={[
            {
              libelle: t('ia.consentement.accepter'),
              principal: true,
              onClick: () => {
                setDemande(false);
                void useIaStore.getState().accepter().then(onLancer);
              },
            },
            { libelle: t('ia.annuler'), onClick: () => setDemande(false) },
          ]}
        >
          <p>{t('ia.consentement.texte')}</p>
        </Dialogue>
      )}
    </span>
  );
}
