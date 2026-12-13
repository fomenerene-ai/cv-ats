import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useIdChamp } from './contexte';
import { etiquette } from './styles';

const base = 'rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-accent';

interface Props {
  label: string;
  /** Nom du champ dans le CV : fixe l'identifiant stable. */
  nom?: string;
  value: string;
  onChange: (v: string) => void;
  desactive?: boolean;
}

/**
 * Mois et année via deux champs simples : fonctionne partout,
 * contrairement à <input type="month"> absent de Safari et Firefox sur ordinateur.
 * Valeur : « AAAA-MM », « AAAA » ou vide.
 */
export function ChampMois({ label, nom, value, onChange, desactive }: Props) {
  const { t } = useTranslation();
  const id = useIdChamp(nom);
  const [annee = '', mois = ''] = value.split('-');
  // Mois choisi avant l'année : gardé ici jusqu'à ce que l'année soit saisie.
  const [moisEnAttente, setMoisEnAttente] = useState('');
  const emettre = (a: string, m: string) =>
    onChange(/^\d{4}$/.test(a) ? (m ? `${a}-${m}` : a) : '');
  return (
    <fieldset disabled={desactive} className="min-w-0 disabled:opacity-50">
      <legend className={etiquette}>{label}</legend>
      <div className="flex gap-2">
        <label htmlFor={`${id}-m`} className="sr-only">
          {t('ed.mois')}
        </label>
        <select
          id={`${id}-m`}
          className={`${base} min-w-0 flex-1`}
          value={annee ? mois : moisEnAttente}
          onChange={(e) => {
            if (annee) emettre(annee, e.target.value);
            else setMoisEnAttente(e.target.value);
          }}
        >
          <option value="">{t('ed.moisVide')}</option>
          {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <label htmlFor={id} className="sr-only">
          {t('ed.annee')}
        </label>
        <input
          id={id}
          className={`${base} w-24 shrink-0`}
          inputMode="numeric"
          placeholder={t('ed.anneeExemple')}
          maxLength={4}
          defaultValue={annee}
          key={annee}
          onChange={(e) => {
            const a = e.target.value.replace(/\D/g, '');
            if (a.length === 4) {
              emettre(a, mois || moisEnAttente);
              setMoisEnAttente('');
            } else if (a.length === 0) emettre('', '');
          }}
        />
      </div>
    </fieldset>
  );
}
