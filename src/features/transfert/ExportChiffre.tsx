import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LONGUEUR_MIN } from '../../db/chiffrement';
import { fichierChiffre } from '../../db/sauvegarde';
import { champ, etiquette } from '../editeur/champs/styles';
import { telechargerFichier } from '../pdf/exporter';

/** Crée le fichier de transfert chiffré ; sur téléphone, ouvre le menu de partage. */
export function ExportChiffre() {
  const { t } = useTranslation();
  const [mdp, setMdp] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [etat, setEtat] = useState<'repos' | 'encours' | 'fait' | 'erreur'>('repos');
  const tropCourt = mdp.length < LONGUEUR_MIN;
  const different = confirmation !== '' && confirmation !== mdp;

  async function creer(e: FormEvent) {
    e.preventDefault();
    if (tropCourt || mdp !== confirmation) return;
    setEtat('encours');
    try {
      await telechargerFichier(await fichierChiffre(mdp));
      setEtat('fait');
      setMdp('');
      setConfirmation('');
    } catch {
      setEtat('erreur');
    }
  }

  return (
    <form
      onSubmit={(e) => void creer(e)}
      aria-labelledby="titre-transfert"
      className="space-y-3 border-t border-slate-200 pt-4"
    >
      <h3 id="titre-transfert" className="font-semibold">
        {t('transfert.titre')}
      </h3>
      <p className="text-sm text-slate-600">{t('transfert.aide')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="transfert-mdp" className={etiquette}>
            {t('transfert.motDePasse')}
          </label>
          <input
            id="transfert-mdp"
            type="password"
            autoComplete="new-password"
            className={champ}
            value={mdp}
            minLength={LONGUEUR_MIN}
            onChange={(e) => setMdp(e.target.value)}
            aria-describedby="transfert-regle"
          />
        </div>
        <div>
          <label htmlFor="transfert-confirmation" className={etiquette}>
            {t('transfert.confirmation')}
          </label>
          <input
            id="transfert-confirmation"
            type="password"
            autoComplete="new-password"
            className={champ}
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            aria-invalid={different}
          />
        </div>
      </div>
      <p id="transfert-regle" className="text-sm text-slate-600">
        {different ? t('transfert.different') : t('transfert.regle', { n: LONGUEUR_MIN })}
      </p>
      <button
        type="submit"
        className="action max-sm:w-full"
        disabled={tropCourt || mdp !== confirmation || etat === 'encours'}
      >
        {etat === 'encours' ? t('transfert.encours') : t('transfert.creer')}
      </button>
      {etat === 'fait' && (
        <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">
          {t('transfert.fait')}
        </p>
      )}
      {etat === 'erreur' && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">
          {t('transfert.erreur')}
        </p>
      )}
    </form>
  );
}
