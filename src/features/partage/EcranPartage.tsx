import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { genererPdfCv } from '../pdf/client';
import { preparerContenu, SEPARATEUR } from '../pdf/contenu';
import { telechargerPdf } from '../pdf/exporter';
import { decoder } from './lien';

/**
 * Page publique en lecture seule d'un CV partagé. Rien n'est enregistré sur l'appareil
 * qui l'ouvre ; les données viennent du lien et sont revalidées par le schéma.
 */
export function EcranPartage() {
  const { donnees = '' } = useParams();
  const { t } = useTranslation();
  const cv = useMemo(() => decoder(donnees), [donnees]);
  const [pdf, setPdf] = useState<'repos' | 'encours' | 'erreur'>('repos');

  if (!cv)
    return (
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-10">
        <h1 className="text-xl font-bold">{t('partage.invalide')}</h1>
        <Link to="/" className="text-accent underline">
          {t('partage.versApp')}
        </Link>
      </main>
    );

  const c = preparerContenu(cv);
  const telecharger = async () => {
    setPdf('encours');
    try {
      await telechargerPdf(cv, (await genererPdfCv(cv)).octets);
      setPdf('repos');
    } catch {
      setPdf('erreur');
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6" lang={cv.langue}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{t('partage.lectureSeule')}</p>
        <button
          type="button"
          className="action"
          disabled={pdf === 'encours'}
          onClick={() => void telecharger()}
        >
          {pdf === 'encours' ? t('ed.exportEnCours') : t('ed.exporter')}
        </button>
      </div>
      {pdf === 'erreur' && <p className="mb-3 text-sm text-red-700">{t('ed.exportErreur')}</p>}
      <article className="surface space-y-5 p-5 sm:p-8" data-testid="cv-partage">
        <header>
          <h1 className="text-2xl font-bold">{c.nom}</h1>
          {c.titre && <p className="text-lg text-slate-700">{c.titre}</p>}
          {c.contacts.length > 0 && (
            <p className="mt-1 text-sm break-words text-slate-600">{c.contacts.join(SEPARATEUR)}</p>
          )}
        </header>
        {c.sections.map((s) => (
          <section key={s.id} className="space-y-2">
            <h2 className="border-b border-slate-200 pb-1 text-lg font-semibold">{s.titre}</h2>
            {s.entrees.map((e, i) => (
              <div key={i} className="space-y-1">
                {e.titre && <h3 className="font-semibold">{e.titre}</h3>}
                {e.sousTitre && <p className="text-sm text-slate-600">{e.sousTitre}</p>}
                {e.paragraphe && <p className="whitespace-pre-wrap">{e.paragraphe}</p>}
                {e.puces && (
                  <ul className="list-disc space-y-0.5 pl-5">
                    {e.puces.map((p, j) => (
                      <li key={j}>{p}</li>
                    ))}
                  </ul>
                )}
                {e.ligne && <p>{e.ligne}</p>}
              </div>
            ))}
          </section>
        ))}
      </article>
      <p className="mt-6 text-center text-xs text-slate-500">
        <Link to="/" className="underline">
          {t('partage.creeAvec')}
        </Link>
      </p>
    </main>
  );
}
