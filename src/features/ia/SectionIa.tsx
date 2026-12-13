import { Icone } from '../../app/composants/Icone';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { testerConnexion, ErreurIa } from '../../ai/client';
import { MODELES, type IdModele, type Niveau } from '../../ai/modeles';
import { useIaStore } from '../../store/iaStore';
import { boutonPrincipal, boutonSecondaire, champ, etiquette } from '../editeur/champs/styles';

const NIVEAUX: Niveau[] = ['rapide', 'puissant'];

/** Réglages IA : clé, modèles, test de connexion, compteur de tokens. */
export function SectionIa() {
  const { t, i18n } = useTranslation();
  const tarif = new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'USD' });
  const { cle, modeles, usage, definirCle, definirModele, remettreUsage } = useIaStore();
  const [saisie, setSaisie] = useState('');
  const [test, setTest] = useState<
    { etat: 'repos' | 'encours' | 'ok' } | { etat: 'erreur'; code: string }
  >({
    etat: 'repos',
  });
  const lignes = Object.entries(usage).sort(([a], [b]) => a.localeCompare(b));
  const total = lignes.reduce((s, [, l]) => s + l.cout, 0);
  const masque = cle ? `${cle.slice(0, 10)}…${cle.slice(-4)}` : '';

  const tester = async () => {
    setTest({ etat: 'encours' });
    try {
      await testerConnexion(cle, modeles.rapide);
      setTest({ etat: 'ok' });
    } catch (e) {
      setTest({ etat: 'erreur', code: e instanceof ErreurIa ? e.code : 'inconnu' });
    }
  };

  return (
    <section aria-labelledby="titre-ia" className="surface space-y-4 p-4 sm:p-6">
      <h2 id="titre-ia" className="titre-bloc">
        <Icone nom="ia" className="text-violet-700" />
        {t('ia.reglages.titre')}
      </h2>
      <p className="text-sm text-slate-600">{t('ia.reglages.aide')}</p>

      {cle ? (
        <div className="space-y-2">
          <p className="text-sm">
            {t('ia.reglages.cleEnregistree')} <code data-testid="cle-masquee">{masque}</code>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={boutonPrincipal}
              disabled={test.etat === 'encours'}
              onClick={() => void tester()}
            >
              {test.etat === 'encours' ? t('ia.reglages.testEnCours') : t('ia.reglages.tester')}
            </button>
            <button
              type="button"
              className={boutonSecondaire}
              onClick={() => {
                setTest({ etat: 'repos' });
                void definirCle('');
              }}
            >
              {t('ia.reglages.oublier')}
            </button>
          </div>
          <p role="status" className="text-sm" data-testid="etat-test">
            {test.etat === 'ok' && (
              <span className="text-green-800">{t('ia.reglages.testOk')}</span>
            )}
            {test.etat === 'erreur' && (
              <span className="text-red-700">{t(`ia.erreur.${test.code}`)}</span>
            )}
          </p>
        </div>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (saisie.trim()) void definirCle(saisie).then(() => setSaisie(''));
          }}
        >
          <label htmlFor="cle-api" className={etiquette}>
            {t('ia.reglages.cle')}
          </label>
          <input
            id="cle-api"
            type="password"
            className={champ}
            autoComplete="off"
            spellCheck={false}
            placeholder={t('ia.reglages.exemple')}
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
          />
          <p className="text-[13px] leading-5 text-slate-600">{t('ia.reglages.cleAide')}</p>
          <button type="submit" className={boutonPrincipal} disabled={!saisie.trim()}>
            {t('ia.reglages.enregistrer')}
          </button>
        </form>
      )}

      <div className="grid gap-4 border-y border-slate-200 py-5 sm:grid-cols-2">
        {NIVEAUX.map((n) => (
          <div className="min-w-0" key={n}>
            <label htmlFor={`modele-${n}`} className={etiquette}>
              {t(`ia.reglages.modele.${n}`)}
            </label>
            <select
              id={`modele-${n}`}
              className={champ}
              value={modeles[n]}
              aria-describedby={`prix-${n}`}
              onChange={(e) => void definirModele(n, e.target.value as IdModele)}
            >
              {(Object.keys(MODELES) as IdModele[]).map((m) => (
                <option key={m} value={m}>
                  {MODELES[m].nom}
                </option>
              ))}
            </select>
            <p
              id={`prix-${n}`}
              className="my-2 rounded-lg bg-slate-50 p-3 text-[13px] leading-5 text-slate-700"
            >
              {t('ia.reglages.tarif', {
                entree: tarif.format(MODELES[modeles[n]].entree),
                sortie: tarif.format(MODELES[modeles[n]].sortie),
              })}
            </p>
            <p className="mt-1 text-[13px] leading-5 text-slate-600">
              {t(`ia.reglages.usage.${n}`)}
            </p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">{t('ia.reglages.compteur')}</h3>
        {lignes.length === 0 ? (
          <p className="text-sm text-slate-600">{t('ia.reglages.aucunAppel')}</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 text-sm" data-testid="compteur-ia">
              {lignes.map(([f, l]) => (
                <li key={f} className="flex flex-wrap justify-between gap-x-3 py-1.5">
                  <span>{t(`ia.fonction.${f}`, { defaultValue: f })}</span>
                  <span className="text-slate-600">
                    {t('ia.reglages.ligneUsage', {
                      appels: l.appels,
                      entree: l.entree.toLocaleString(),
                      sortie: l.sortie.toLocaleString(),
                      cout: l.cout.toFixed(4),
                    })}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 rounded-xl bg-accent-light p-3 text-sm font-semibold text-accent">
              {t('ia.reglages.total', { cout: total.toFixed(4) })}
            </p>
            <button
              type="button"
              className={`${boutonSecondaire} mt-2`}
              onClick={() => void remettreUsage()}
            >
              {t('ia.reglages.remettre')}
            </button>
          </>
        )}
        <p className="mt-2 text-[13px] leading-5 text-slate-600">{t('ia.reglages.coutAide')}</p>
      </div>
    </section>
  );
}
