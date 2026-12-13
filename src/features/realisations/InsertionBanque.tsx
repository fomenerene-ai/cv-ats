import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { db } from '../../db/db';
import { filtrerRealisations, toutesEtiquettes } from '../../db/realisations';
import { champ } from '../editeur/champs/styles';
import { Dialogue } from '../ia/Dialogue';

/** Choix de réalisations de la banque à ajouter comme puces. Texte inséré tel quel. */
export function InsertionBanque({
  places,
  onInserer,
  onFermer,
}: {
  /** Nombre de puces encore possibles dans l'élément. */
  places: number;
  onInserer: (textes: string[]) => void;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  const toutes = useLiveQuery(() => db.realisations.orderBy('creeLe').reverse().toArray(), []);
  const [recherche, setRecherche] = useState('');
  const [etiquette, setEtiquette] = useState<string | null>(null);
  const [choix, setChoix] = useState<string[]>([]);
  const liste = filtrerRealisations(toutes ?? [], recherche, etiquette);
  const etiquettes = toutesEtiquettes(toutes ?? []);
  const plein = choix.length >= places;

  const basculer = (id: string) =>
    setChoix((c) => (c.includes(id) ? c.filter((x) => x !== id) : plein ? c : [...c, id]));

  return (
    <Dialogue
      icone="banque"
      titre={t('banque.inserer')}
      onFermer={onFermer}
      actions={[
        { libelle: t('banque.annuler'), onClick: onFermer },
        {
          libelle: choix.length
            ? t('banque.insererN', { count: choix.length })
            : t('banque.insererVide'),
          principal: true,
          desactive: choix.length === 0,
          onClick: () => {
            const parId = new Map((toutes ?? []).map((r) => [r.id, r.texte]));
            onInserer(choix.map((id) => parId.get(id) ?? '').filter(Boolean));
          },
        },
      ]}
    >
      {toutes?.length === 0 ? (
        <p>
          {t('banque.videInsertion')}{' '}
          <Link to="/realisations" className="underline" onClick={onFermer}>
            {t('banque.gerer')}
          </Link>
        </p>
      ) : (
        <>
          <label htmlFor="banque-recherche" className="sr-only">
            {t('banque.rechercher')}
          </label>
          <input
            id="banque-recherche"
            type="search"
            className={champ}
            placeholder={t('banque.rechercher')}
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
          {etiquettes.length > 0 && (
            <Filtres etiquettes={etiquettes} active={etiquette} onChoisir={setEtiquette} />
          )}
          {plein && places > 0 && <p role="status">{t('banque.limite', { n: places })}</p>}
          {places === 0 && <p role="status">{t('banque.complet')}</p>}
          <ul className="space-y-2" aria-label={t('banque.resultats', { n: liste.length })}>
            {liste.map((r) => (
              <li key={r.id}>
                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 has-[:checked]:border-accent has-[:checked]:bg-accent-light">
                  <input
                    type="checkbox"
                    checked={choix.includes(r.id)}
                    disabled={!choix.includes(r.id) && plein}
                    onChange={() => basculer(r.id)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words">{r.texte}</span>
                    {r.etiquettes.length > 0 && (
                      <span className="mt-1 block text-xs text-slate-600">
                        {r.etiquettes.join(' · ')}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {liste.length === 0 && <p>{t('banque.aucun')}</p>}
        </>
      )}
    </Dialogue>
  );
}

/** Filtres par étiquette : boutons bascule, « Toutes » pour retirer le filtre. */
export function Filtres({
  etiquettes,
  active,
  onChoisir,
}: {
  etiquettes: string[];
  active: string | null;
  onChoisir: (e: string | null) => void;
}) {
  const { t } = useTranslation();
  const puce =
    'rounded-full border border-slate-300 px-3 py-1 text-sm aria-pressed:border-accent aria-pressed:bg-accent-light aria-pressed:text-accent';
  return (
    <div role="group" aria-label={t('banque.filtrer')} className="flex flex-wrap gap-2">
      <button
        type="button"
        className={puce}
        aria-pressed={active === null}
        onClick={() => onChoisir(null)}
      >
        {t('banque.toutes')}
      </button>
      {etiquettes.map((e) => (
        <button
          key={e}
          type="button"
          className={puce}
          aria-pressed={active === e}
          onClick={() => onChoisir(active === e ? null : e)}
        >
          {e}
        </button>
      ))}
    </div>
  );
}
