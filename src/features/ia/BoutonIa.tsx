import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useIaStore } from '../../store/iaStore';
import { Dialogue } from './Dialogue';
import { useDisponibiliteIa } from './useIa';

interface Props {
  libelle: string;
  onLancer: () => void;
  encours?: boolean;
  /** Texte d'aide affiché sous le bouton grisé : une seule fois par groupe de boutons. */
  expliquer?: boolean;
}

const classe =
  'inline-flex items-center gap-1 rounded-md border border-violet-300 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-900 hover:bg-violet-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500';

/** Bouton d'une fonction IA : grisé avec explication sans clé ou hors ligne. */
export function BoutonIa({ libelle, onLancer, encours, expliquer = true }: Props) {
  const { t } = useTranslation();
  const raison = useDisponibiliteIa();
  const consentement = useIaStore((e) => e.consentement);
  const [demande, setDemande] = useState(false);
  const idAide = useId();
  const indispo = raison !== null && raison !== 'chargement';
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        className={classe}
        disabled={raison !== null || encours}
        aria-describedby={indispo && expliquer ? idAide : undefined}
        title={indispo ? t(`ia.indispo.${raison}`) : undefined}
        data-testid="bouton-ia"
        onClick={() => (consentement ? onLancer() : setDemande(true))}
      >
        <span aria-hidden>✦</span>
        {encours ? t('ia.encours') : libelle}
      </button>
      {indispo && expliquer && (
        <span id={idAide} className="text-xs text-slate-600" data-testid="ia-indisponible">
          {t(`ia.indispo.${raison}`)}{' '}
          {raison === 'sansCle' && (
            <Link to="/parametres" className="text-accent underline">
              {t('ia.allerParametres')}
            </Link>
          )}
        </span>
      )}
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
