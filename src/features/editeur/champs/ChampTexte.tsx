import { useIdChamp } from './contexte';
import { champ, etiquette } from './styles';

interface Props {
  label: string;
  /** Nom du champ dans le CV : fixe l'identifiant stable. */
  nom?: string;
  value: string;
  onChange: (v: string) => void;
  multiligne?: boolean;
  lignes?: number;
  placeholder?: string;
  aide?: string;
  type?: 'text' | 'email' | 'tel' | 'url';
  autoComplete?: string;
  maxLength?: number;
}

export function ChampTexte({
  label,
  nom,
  value,
  onChange,
  multiligne,
  lignes = 3,
  placeholder,
  aide,
  type = 'text',
  autoComplete,
  maxLength = 200,
}: Props) {
  const id = useIdChamp(nom);
  const idAide = aide ? `${id}-aide` : undefined;
  return (
    <div>
      <label htmlFor={id} className={etiquette}>
        {label}
      </label>
      {multiligne ? (
        <textarea
          id={id}
          className={champ}
          rows={lignes}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          aria-describedby={idAide}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type={type}
          className={champ}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          aria-describedby={idAide}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {aide ? (
        <p id={idAide} className="mt-1 text-sm text-slate-600">
          {aide}
        </p>
      ) : null}
    </div>
  );
}
