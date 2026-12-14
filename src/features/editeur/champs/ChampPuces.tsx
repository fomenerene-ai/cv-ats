import { GuideRealisation } from './GuideRealisation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icone } from '../../../app/composants/Icone';
import { ajouterRealisation } from '../../../db/realisations';
import { InsertionBanque } from '../../realisations/InsertionBanque';
import { deplacer } from '../operations';
import { useIdChamp } from './contexte';
import { boutonIcone, boutonSecondaire, champ, etiquette } from './styles';

interface Props {
  label: string;
  /** Nom du champ dans le CV : fixe l'identifiant stable. */
  nom?: string;
  value: string[];
  onChange: (v: string[]) => void;
  /** Liens avec la banque de réalisations : ajouter une puce, insérer depuis la banque. */
  banque?: boolean;
}

const MAX_PUCES = 30;

export function ChampPuces({ label, nom, value, onChange, banque = false }: Props) {
  const { t } = useTranslation();
  const [guide, ouvrirGuide] = useState(false);
  const [insertion, setInsertion] = useState(false);
  const [annonce, setAnnonce] = useState('');
  const versBanque = async (texte: string) => {
    const { nouvelle } = await ajouterRealisation(texte);
    setAnnonce(nouvelle ? t('banque.ajoutee') : t('banque.dejaLa'));
  };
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
              {banque && (
                <button
                  type="button"
                  className={boutonIcone}
                  disabled={!p.trim()}
                  aria-label={t('banque.ajouterPuce', { n: i + 1 })}
                  title={t('banque.ajouterPuce', { n: i + 1 })}
                  onClick={() => void versBanque(p)}
                >
                  <Icone nom="banque" taille={16} />
                </button>
              )}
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
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          id={id}
          type="button"
          className={boutonSecondaire}
          disabled={value.length >= MAX_PUCES}
          onClick={() => onChange([...value, ''])}
        >
          {t('ed.ajouterPuce')}
        </button>
        {banque && (
          <button
            type="button"
            className={boutonSecondaire}
            disabled={value.length >= MAX_PUCES}
            onClick={() => setInsertion(true)}
          >
            <Icone nom="banque" taille={16} />
            {t('banque.inserer')}
          </button>
        )}
      </div>
      {banque && (
        <>
          <button
            type="button"
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-accent-light px-3 text-sm font-semibold text-accent hover:bg-blue-100 disabled:opacity-50"
            disabled={value.length >= MAX_PUCES}
            onClick={() => ouvrirGuide(true)}
          >
            <Icone nom="contenu" taille={17} />
            {t('guide.titre')}
          </button>
          {guide && (
            <GuideRealisation
              onFermer={() => ouvrirGuide(false)}
              onAjouter={(texte) => {
                onChange([...value, texte]);
                ouvrirGuide(false);
                setAnnonce(t('guide.ajoutee'));
                requestAnimationFrame(() =>
                  document.getElementById(id + '-' + value.length)?.focus(),
                );
              }}
            />
          )}
          <p role="status" className="mt-1 text-sm text-slate-600">
            {annonce}
          </p>
          {insertion && (
            <InsertionBanque
              places={MAX_PUCES - value.filter((p) => p.trim()).length}
              onFermer={() => setInsertion(false)}
              onInserer={(textes) => {
                // Les puces vides restées en fin de liste laissent place aux réalisations.
                onChange([...value.filter((p) => p.trim()), ...textes].slice(0, MAX_PUCES));
                setAnnonce(t('banque.inserees', { count: textes.length }));
                setInsertion(false);
              }}
            />
          )}
        </>
      )}
    </fieldset>
  );
}
