import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useIdChamp } from './contexte';
import { boutonSecondaire, champ, etiquette } from './styles';

interface Props {
  label: string;
  /** Nom du champ dans le CV : fixe l'identifiant stable. */
  nom?: string;
  value: string[];
  onChange: (v: string[]) => void;
}

/** Liste de mots-clés : saisie puis Entrée (ou virgule) pour ajouter. */
export function ChampMots({ label, nom, value, onChange }: Props) {
  const { t } = useTranslation();
  const id = useIdChamp(nom);
  const [saisie, setSaisie] = useState('');
  const ajouter = (brut: string) => {
    const nouveaux = brut
      .split(/[,;\n]/)
      .map((m) => m.trim())
      .filter((m) => m && !value.some((v) => v.toLowerCase() === m.toLowerCase()));
    if (nouveaux.length) onChange([...value, ...nouveaux].slice(0, 50));
    setSaisie('');
  };
  return (
    <div>
      <label htmlFor={id} className={etiquette}>
        {label}
      </label>
      {value.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5" aria-label={label}>
          {value.map((m) => (
            <li
              key={m}
              className="flex items-center gap-1 rounded-full bg-accent-light py-1 pr-1 pl-3 text-sm"
            >
              {m}
              <button
                type="button"
                className="rounded-full px-1.5 text-slate-600 hover:bg-white"
                aria-label={t('ed.retirerMot', { mot: m })}
                onClick={() => onChange(value.filter((v) => v !== m))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          className={champ}
          value={saisie}
          maxLength={100}
          placeholder={t('ed.motPlaceholder')}
          enterKeyHint="done"
          onChange={(e) => {
            if (/[,;]/.test(e.target.value)) ajouter(e.target.value);
            else setSaisie(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              ajouter(saisie);
            }
          }}
        />
        <button type="button" className={boutonSecondaire} onClick={() => ajouter(saisie)}>
          {t('ed.ajouter')}
        </button>
      </div>
    </div>
  );
}
