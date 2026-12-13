import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icone } from '../../app/composants/Icone';
import { db } from '../../db/db';
import {
  ajouterRealisation,
  filtrerRealisations,
  lireEtiquettes,
  modifierRealisation,
  supprimerRealisation,
  toutesEtiquettes,
} from '../../db/realisations';
import type { Realisation } from '../../schema';
import { champ, etiquette as classeEtiquette } from '../editeur/champs/styles';
import { Filtres } from './InsertionBanque';

/** Banque de réalisations : puces réutilisables, saisies et gardées telles quelles. */
export function EcranRealisations() {
  const { t } = useTranslation();
  const toutes = useLiveQuery(() => db.realisations.orderBy('creeLe').reverse().toArray(), []);
  const [texte, setTexte] = useState('');
  const [etiquettes, setEtiquettes] = useState('');
  const [message, setMessage] = useState('');
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<string | null>(null);
  const liste = filtrerRealisations(toutes ?? [], recherche, filtre);

  async function ajouter(e: FormEvent) {
    e.preventDefault();
    const { nouvelle } = await ajouterRealisation(texte, lireEtiquettes(etiquettes));
    setMessage(nouvelle ? t('banque.ajoutee') : t('banque.dejaLa'));
    if (nouvelle) {
      setTexte('');
      setEtiquettes('');
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:py-10">
      <Link to="/" className="inline-flex items-center gap-2 text-slate-700">
        <Icone nom="retour" taille={18} />
        {t('importOffre.accueil')}
      </Link>
      <h1 className="text-2xl font-bold">{t('banque.titre')}</h1>
      <p className="text-sm text-slate-600">{t('banque.aide')}</p>

      <form onSubmit={(e) => void ajouter(e)} className="surface grid gap-3 p-4 sm:p-6">
        <h2 className="titre-bloc">{t('banque.nouvelle')}</h2>
        <div>
          <label htmlFor="banque-texte" className={classeEtiquette}>
            {t('banque.texte')}
          </label>
          <textarea
            id="banque-texte"
            className={champ}
            rows={3}
            maxLength={1000}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="banque-etiquettes" className={classeEtiquette}>
            {t('banque.etiquettes')}
          </label>
          <input
            id="banque-etiquettes"
            className={champ}
            value={etiquettes}
            onChange={(e) => setEtiquettes(e.target.value)}
            aria-describedby="banque-etiquettes-aide"
          />
          <p id="banque-etiquettes-aide" className="mt-1 text-sm text-slate-600">
            {t('banque.etiquettesAide')}
          </p>
        </div>
        <button type="submit" className="action max-sm:w-full" disabled={!texte.trim()}>
          {t('banque.ajouter')}
        </button>
        <p role="status" className="text-sm text-slate-700">
          {message}
        </p>
      </form>

      <section aria-labelledby="banque-liste" className="space-y-3">
        <h2 id="banque-liste" className="titre-bloc">
          {t('banque.liste', { n: toutes?.length ?? 0 })}
        </h2>
        {toutes && toutes.length > 0 ? (
          <>
            <label htmlFor="banque-filtre-texte" className="sr-only">
              {t('banque.rechercher')}
            </label>
            <input
              id="banque-filtre-texte"
              type="search"
              className={champ}
              placeholder={t('banque.rechercher')}
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
            {toutesEtiquettes(toutes).length > 0 && (
              <Filtres
                etiquettes={toutesEtiquettes(toutes)}
                active={filtre}
                onChoisir={setFiltre}
              />
            )}
            <ul className="space-y-2">
              {liste.map((r) => (
                <Ligne key={r.id} r={r} />
              ))}
            </ul>
            {liste.length === 0 && <p>{t('banque.aucun')}</p>}
          </>
        ) : (
          <p className="text-slate-600">{t('banque.vide')}</p>
        )}
      </section>
    </div>
  );
}

function Ligne({ r }: { r: Realisation }) {
  const { t } = useTranslation();
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState(r.texte);
  const [etiquettes, setEtiquettes] = useState(r.etiquettes.join(', '));

  if (edition)
    return (
      <li className="surface space-y-2 p-3">
        <label htmlFor={`${r.id}-texte`} className={classeEtiquette}>
          {t('banque.texte')}
        </label>
        <textarea
          id={`${r.id}-texte`}
          className={champ}
          rows={3}
          maxLength={1000}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
        />
        <label htmlFor={`${r.id}-etiquettes`} className={classeEtiquette}>
          {t('banque.etiquettes')}
        </label>
        <input
          id={`${r.id}-etiquettes`}
          className={champ}
          value={etiquettes}
          onChange={(e) => setEtiquettes(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="action"
            disabled={!texte.trim()}
            onClick={() =>
              void modifierRealisation({
                ...r,
                texte,
                etiquettes: lireEtiquettes(etiquettes),
              }).then(() => setEdition(false))
            }
          >
            {t('banque.enregistrer')}
          </button>
          <button type="button" className="secondaire" onClick={() => setEdition(false)}>
            {t('banque.annuler')}
          </button>
        </div>
      </li>
    );

  return (
    <li className="surface flex items-start gap-2 p-3" data-testid="realisation">
      <div className="min-w-0 flex-1">
        <p className="break-words">{r.texte}</p>
        {r.etiquettes.length > 0 && (
          <p className="mt-1 text-xs text-slate-600">{r.etiquettes.join(' · ')}</p>
        )}
      </div>
      <button
        type="button"
        className="secondaire"
        aria-label={t('banque.modifierN', { texte: r.texte.slice(0, 40) })}
        onClick={() => setEdition(true)}
      >
        <Icone nom="contenu" taille={16} />
      </button>
      <button
        type="button"
        className="secondaire"
        aria-label={t('banque.supprimerN', { texte: r.texte.slice(0, 40) })}
        onClick={() => {
          if (window.confirm(t('banque.confirmerSuppression'))) void supprimerRealisation(r.id);
        }}
      >
        <Icone nom="fermer" taille={16} />
      </button>
    </li>
  );
}
