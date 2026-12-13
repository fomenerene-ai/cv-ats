import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Cv } from '../../schema';
import { Dialogue } from '../ia/Dialogue';
import { CodeQr, QR_MAX } from './CodeQr';
import { CONTACTS_PARTAGEABLES, lienPartage, type ContactPartageable } from './lien';

const ETIQUETTES: Record<ContactPartageable, string> = {
  email: 'ed.email',
  tel: 'ed.tel',
  ville: 'ed.ville',
  linkedin: 'ed.linkedin',
  site: 'ed.site',
};

/** Lien de partage sans serveur : le CV voyage dans l'URL, après le « # ». */
export function PartageCv({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = useState(false);
  const [inclus, setInclus] = useState<Set<ContactPartageable>>(new Set(CONTACTS_PARTAGEABLES));
  const [copie, setCopie] = useState(false);
  const idLien = useId();
  const lien = useMemo(() => (ouvert ? lienPartage(cv, inclus) : ''), [ouvert, cv, inclus]);
  const presents = CONTACTS_PARTAGEABLES.filter((k) => cv.coordonnees[k].trim());

  const copier = async () => {
    await navigator.clipboard.writeText(lien);
    setCopie(true);
  };
  const partager = async () => {
    try {
      await navigator.share({ title: cv.coordonnees.nom || cv.nom, url: lien });
    } catch {
      /* partage annulé */
    }
  };

  return (
    <>
      <button type="button" className="secondaire" onClick={() => setOuvert(true)}>
        {t('partage.bouton')}
      </button>
      {ouvert && (
        <Dialogue
          titre={t('partage.titre')}
          onFermer={() => setOuvert(false)}
          actions={[{ libelle: t('ia.fermer'), onClick: () => setOuvert(false) }]}
        >
          <p className="rounded-md bg-amber-50 p-3 text-amber-900">{t('partage.avertissement')}</p>
          {presents.length > 0 && (
            <fieldset>
              <legend className="mb-1 font-medium">{t('partage.inclure')}</legend>
              <div className="grid gap-1 sm:grid-cols-2">
                {presents.map((k) => (
                  <label key={k} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-5 w-5"
                      checked={inclus.has(k)}
                      onChange={(e) => {
                        const n = new Set(inclus);
                        if (e.target.checked) n.add(k);
                        else n.delete(k);
                        setInclus(n);
                        setCopie(false);
                      }}
                    />
                    {t(ETIQUETTES[k])}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-600">{t('partage.photo')}</p>
            </fieldset>
          )}
          <div>
            <label htmlFor={idLien} className="mb-1 block font-medium">
              {t('partage.lien', { n: lien.length })}
            </label>
            <input
              id={idLien}
              readOnly
              className="w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
              value={lien}
              onFocus={(e) => e.target.select()}
              data-testid="lien-partage"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="action" onClick={() => void copier()}>
              {copie ? t('partage.copie') : t('partage.copier')}
            </button>
            {'share' in navigator && (
              <button type="button" className="secondaire" onClick={() => void partager()}>
                {t('partage.partager')}
              </button>
            )}
            <a className="secondaire" href={lien} target="_blank" rel="noreferrer">
              {t('partage.ouvrir')}
            </a>
          </div>
          {lien.length <= QR_MAX ? (
            <CodeQr texte={lien} titre={t('partage.qr')} />
          ) : (
            <p className="text-slate-700" data-testid="qr-trop-long">
              {t('partage.qrTropLong')}
            </p>
          )}
        </Dialogue>
      )}
    </>
  );
}
