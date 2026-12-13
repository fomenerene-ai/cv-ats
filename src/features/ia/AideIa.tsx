import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useDisponibiliteIa } from './useIa';

export function AideIa({ id }: { id: string }) {
  const { t } = useTranslation();
  const raison = useDisponibiliteIa();
  if (!raison || raison === 'chargement') return null;
  return (
    <span
      id={id}
      className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-slate-600"
      data-testid="ia-indisponible"
    >
      {t(`ia.indispo.${raison}`)}{' '}
      {raison === 'sansCle' && (
        <Link to="/parametres" className="font-medium text-accent underline underline-offset-2">
          {t('ia.allerParametres')}
        </Link>
      )}
    </span>
  );
}
