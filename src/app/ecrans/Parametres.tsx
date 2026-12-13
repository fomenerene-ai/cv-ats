import { Icone } from '../composants/Icone';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { changerLangue } from '../../i18n';
import { importerTout, telechargerSauvegarde } from '../../db/sauvegarde';
import { demanderStockagePersistant } from '../../db/persistance';
import type { Langue } from '../../schema';
import { SectionIa } from '../../features/ia/SectionIa';
import { SectionFavori } from '../../features/importOffre/SectionFavori';
import { useIaStore } from '../../store/iaStore';

export function Parametres() {
  const { t, i18n } = useTranslation();
  const fichier = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [persistant, setPersistant] = useState<boolean | null>(null);

  useEffect(() => {
    void demanderStockagePersistant().then(setPersistant);
  }, []);

  async function importer(f: File) {
    if (!window.confirm(t('parametres.confirmerImport'))) return;
    try {
      const s = await importerTout(await f.text());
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
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-bold">{t('app.parametres')}</h1>

      <section className="surface p-4 sm:p-6">
        <label htmlFor="langue-ui" className="titre-bloc mb-3">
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
        <p className="text-sm text-slate-500">
          {t('parametres.version', { version: __APP_VERSION__ })}
        </p>
      </section>
    </div>
  );
}
