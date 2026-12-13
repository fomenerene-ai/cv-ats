import { useTranslation } from 'react-i18next';
import { deplacer } from '../operations';
import { useIdChamp } from './contexte';
import { boutonIcone, boutonSecondaire, champ, etiquette } from './styles';

interface Props {
  label: string;
  /** Nom du champ dans le CV : fixe l'identifiant stable. */
  nom?: string;
  value: string[];
  onChange: (v: string[]) => void;
}

export function ChampPuces({ label, nom, value, onChange }: Props) {
  const { t } = useTranslation();
  const id = useIdChamp(nom);
  const maj = (i: number, texte: string) => onChange(value.map((p, j) => (j === i ? texte : p)));
  return (
    <fieldset>
      <legend className={etiquette}>{label}</legend>
      <ol className="space-y-2">
        {value.map((p, i) => (
          <li key={i} className="flex items-start gap-1">
            <span aria-hidden className="pt-2 text-slate-500">
              •
            </span>
            <label htmlFor={`${id}-${i}`} className="sr-only">
              {t('ed.puceN', { n: i + 1 })}
            </label>
            <textarea
              id={`${id}-${i}`}
              className={`${champ} min-w-0 flex-1`}
              rows={2}
              maxLength={1000}
              value={p}
              onChange={(e) => maj(i, e.target.value)}
            />
            <div className="flex flex-col">
              <button
                type="button"
                className={boutonIcone}
                disabled={i === 0}
                aria-label={t('ed.monterPuce', { n: i + 1 })}
                onClick={() => onChange(deplacer(value, i, i - 1))}
              >
                ↑
              </button>
              <button
                type="button"
                className={boutonIcone}
                disabled={i === value.length - 1}
                aria-label={t('ed.descendrePuce', { n: i + 1 })}
                onClick={() => onChange(deplacer(value, i, i + 1))}
              >
                ↓
              </button>
              <button
                type="button"
                className={boutonIcone}
                aria-label={t('ed.supprimerPuce', { n: i + 1 })}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button
        id={id}
        type="button"
        className={`${boutonSecondaire} mt-2`}
        disabled={value.length >= 30}
        onClick={() => onChange([...value, ''])}
      >
        {t('ed.ajouterPuce')}
      </button>
    </fieldset>
  );
}
