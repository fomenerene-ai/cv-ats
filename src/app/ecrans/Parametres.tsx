import { Link } from 'react-router';
import { EtatHorsLigne } from '../composants/EtatHorsLigne';
import { useInstallation } from '../composants/useInstallation';
import { ProfilReference } from '../composants/ProfilReference';
import { VersionApplication } from '../composants/VersionApplication';
import { Icone } from '../composants/Icone';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { changerLangue } from '../../i18n';
import { importerTout, telechargerSauvegarde } from '../../db/sauvegarde';
import { demanderStockagePersistant } from '../../db/persistance';
import type { Langue } from '../../schema';
import { SectionIa } from '../../features/ia/SectionIa';
import { SectionFavori } from '../../features/importOffre/SectionFavori';
import { ExportChiffre } from '../../features/transfert/ExportChiffre';
import { champ, etiquette } from '../../features/editeur/champs/styles';
import { dechiffrer, ErreurMotDePasse, lireEnveloppe, type Enveloppe } from '../../db/chiffrement';
import { useIaStore } from '../../store/iaStore';

export function Parametres() {
  const { installee, statut } = useInstallation();
  const { t, i18n } = useTranslation();
  const fichier = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [persistant, setPersistant] = useState<boolean | null>(null);

  useEffect(() => {
    void demanderStockagePersistant().then(setPersistant);
  }, []);

  // Fichier de transfert chiffré : mot de passe demandé avant toute validation.
  const [verrouille, setVerrouille] = useState<Enveloppe | null>(null);
  const [mdp, setMdp] = useState('');

  async function importer(f: File) {
    const texte = await f.text();
    let brut: unknown = null;
    try {
      brut = JSON.parse(texte);
    } catch {
      // Laissé à importerTout, qui signale un JSON illisible.
    }
    const enveloppe = lireEnveloppe(brut);
    if (enveloppe) {
      setMessage(null);
      setMdp('');
      setVerrouille(enveloppe);
      return;
    }
    await restaurer(texte);
  }

  async function deverrouiller(e: FormEvent) {
    e.preventDefault();
    if (!verrouille) return;
    try {
      const texte = await dechiffrer(verrouille, mdp);
      setVerrouille(null);
      setMdp('');
      await restaurer(texte);
    } catch (err) {
      if (!(err instanceof ErreurMotDePasse)) throw err;
      setMessage({ ok: false, texte: t('transfert.mauvais') });
    }
  }

  async function restaurer(texte: string) {
    if (!window.confirm(t('parametres.confirmerImport'))) return;
    try {
      const s = await importerTout(texte);
      await useIaStore.getState().charger();
      setMessage({ ok: true, texte: t('parametres.importOk', { cvs: s.tables.cvs.length }) });
    } catch (e) {
      setMessage({
        ok: false,
        texte: t('parametres.importErreur', { message: e instanceof Error ? e.message : '' }),
      });
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:space-y-5 sm:py-8">
      <h1 className="text-3xl font-bold">{t('app.parametres')}</h1>

      <section className="surface grid items-center gap-3 p-4 sm:grid-cols-[1fr_14rem] sm:p-6">
        <label htmlFor="langue-ui" className="titre-bloc">
          <Icone nom="langue" />
          {t('parametres.langueInterface')}
        </label>
        <select
          id="langue-ui"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base"
          value={i18n.language}
          onChange={(e) => void changerLangue(e.target.value as Langue)}
        >
          <option value="fr">{t('langues.fr')}</option>
          <option value="en">{t('langues.en')}</option>
        </select>
      </section>

      <section className="surface p-4 sm:p-6" aria-labelledby="titre-app">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="titre-bloc" id="titre-app">
            <Icone nom="telecharger" />
            {t('modeLocal.titre')}
          </h2>
          {!installee && (
            <Link to="/installation" className="secondaire max-sm:w-full">
              {t('installation.acces')}
              <Icone nom="suite" taille={16} />
            </Link>
          )}
        </div>
        {installee && <p className="mt-2 text-sm text-slate-700">{t(`installation.${statut}`)}</p>}
        <EtatHorsLigne />
      </section>

      <VersionApplication />
      <ProfilReference />

      <SectionIa />

      <section aria-labelledby="titre-sauvegarde" className="space-y-3 surface p-4 sm:p-6">
        <h2 id="titre-sauvegarde" className="titre-bloc">
          <Icone nom="securite" />
          {t('parametres.sauvegarde')}
        </h2>
        <p className="text-sm text-slate-600">{t('parametres.sauvegardeAide')}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="action max-sm:w-full"
            onClick={() => void telechargerSauvegarde()}
          >
            <Icone nom="telecharger" taille={18} />
            {t('parametres.exporter')}
          </button>
          <label className="secondaire cursor-pointer focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 max-sm:w-full">
            <Icone nom="importer" taille={18} />
            {t('parametres.importer')}
            <input
              ref={fichier}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importer(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        {verrouille && (
          <form
            onSubmit={(e) => void deverrouiller(e)}
            className="space-y-3 rounded-xl bg-slate-50 p-3"
          >
            <p className="text-sm text-slate-700">{t('transfert.verrouille')}</p>
            <label htmlFor="import-mdp" className={etiquette}>
              {t('transfert.motDePasse')}
            </label>
            <input
              id="import-mdp"
              type="password"
              autoComplete="current-password"
              className={champ}
              value={mdp}
              onChange={(e) => setMdp(e.target.value)}
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="action" disabled={!mdp}>
                {t('transfert.ouvrir')}
              </button>
              <button type="button" className="secondaire" onClick={() => setVerrouille(null)}>
                {t('transfert.annuler')}
              </button>
            </div>
          </form>
        )}
        {message && (
          <p
            role="status"
            className={
              message.ok
                ? 'rounded-xl bg-green-50 p-3 text-green-800'
                : 'rounded-xl bg-red-50 p-3 text-red-700'
            }
          >
            {message.texte}
          </p>
        )}
        <ExportChiffre />
      </section>

      <SectionFavori />

      <section className="space-y-2 surface p-4 sm:p-6">
        <h2 className="titre-bloc">
          <Icone nom="stockage" />
          {t('parametres.stockage')}
        </h2>
        {persistant !== null && (
          <p className="text-sm text-slate-700">
            {persistant ? t('parametres.persistant') : t('parametres.nonPersistant')}
          </p>
        )}
      </section>
    </div>
  );
}
