import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { METIERS } from '../../data/competences';
import { useCvStore } from '../../store/cvStore';
import { champ, etiquette } from '../editeur/champs/styles';
import { metierDuGroupe } from '../../data/modeles';
import { suggestions } from './suggestions';

interface Props {
  presentes: string[];
  /** Intitulé du groupe : préselectionne le métier si le groupe vient d'un modèle. */
  categorie?: string;
  onAjouter: (c: string) => void;
}

/** Suggestions de compétences par métier, ajoutées d'un appui. */
export function SuggestionsCompetences({ presentes, categorie = '', onAjouter }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const langue = useCvStore((s) => s.cv?.langue ?? 'fr');
  const [metier, setMetier] = useState(() => metierDuGroupe(categorie, langue));
  const liste = suggestions(metier, langue, presentes);
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <label htmlFor={id} className={etiquette}>
        {t('ed.suggestions')}
      </label>
      <select id={id} className={champ} value={metier} onChange={(e) => setMetier(e.target.value)}>
        <option value="">{t('ed.choisirMetier')}</option>
        {METIERS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.libelle[langue]}
          </option>
        ))}
      </select>
      {metier && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={t('ed.suggestions')}>
          {liste.map((c) => (
            <li key={c}>
              <button
                type="button"
                className="rounded-full border border-slate-300 bg-white px-3 py-1 text-sm hover:border-accent"
                aria-label={t('ed.ajouterMot', { mot: c })}
                onClick={() => onAjouter(c)}
              >
                + {c}
              </button>
            </li>
          ))}
          {liste.length === 0 && <li className="text-sm text-slate-600">{t('ed.toutAjoute')}</li>}
        </ul>
      )}
    </div>
  );
}
