import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Favori « Envoyer à CV ATS » pour téléphone : un lien javascript: qui lit l'offre de la page
 * ouverte et l'envoie à l'application. Le code est servi par l'application (favori.js).
 */
export function SectionFavori() {
  const { t } = useTranslation();
  const [code, setCode] = useState<string | null>(null);
  const [erreur, setErreur] = useState(false);
  const [copie, setCopie] = useState(false);
  const lien = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let actuel = true;
    fetch(`${import.meta.env.BASE_URL}favori.js`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((js) => actuel && setCode(`javascript:${encodeURIComponent(js.trim())}`))
      .catch(() => actuel && setErreur(true));
    return () => {
      actuel = false;
    };
  }, []);

  // React refuse les href javascript: ; on pose l'attribut directement sur le lien.
  useEffect(() => {
    if (code) lien.current?.setAttribute('href', code);
  }, [code]);

  const copier = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopie(true);
  };

  return (
    <section aria-labelledby="titre-favori" className="space-y-3 surface p-4 sm:p-6">
      <h2 id="titre-favori" className="titre-bloc">
        {t('favori.titre')}
      </h2>
      <p className="text-sm text-slate-700">{t('favori.aide')}</p>
      {erreur && (
        <p role="alert" className="text-sm text-red-800">
          {t('favori.erreur')}
        </p>
      )}
      {code && (
        <>
          <p className="text-sm text-slate-700">{t('favori.ordinateur')}</p>
          <a
            ref={lien}
            className="secondaire inline-flex"
            onClick={(e) => e.preventDefault()}
            data-testid="lien-favori"
          >
            {t('favori.nom')}
          </a>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
            <li>{t('favori.etape1')}</li>
            <li>{t('favori.etape2')}</li>
            <li>{t('favori.etape3')}</li>
            <li>{t('favori.etape4')}</li>
          </ol>
          <button type="button" className="action w-full sm:w-auto" onClick={() => void copier()}>
            {copie ? t('favori.copie') : t('favori.copier')}
          </button>
          <p className="text-xs text-slate-600">{t('favori.confidentialite')}</p>
        </>
      )}
    </section>
  );
}
