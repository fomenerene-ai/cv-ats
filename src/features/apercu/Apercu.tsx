import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ResultatPdf } from '../pdf/generer';
import { lignesEnTrop, pdfjs } from '../pdf/pdfjs';
import type { EtatPdf } from './usePdf';

interface Props {
  resultat: ResultatPdf | null;
  etat: EtatPdf;
  erreur: string | null;
  tailleDemandee: number;
}

/** Aperçu fidèle : le PDF réel, dessiné par pdfjs (Safari iOS affiche mal les PDF en iframe). */
export function Apercu({ resultat, etat, erreur, tailleDemandee }: Props) {
  const { t } = useTranslation();
  const conteneur = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(0);
  const [canvases, setCanvases] = useState<HTMLCanvasElement[]>([]);
  const [trop, setTrop] = useState(0);

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLargeur(Math.floor(e?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!resultat || largeur === 0) return;
    let annule = false;
    const tache = pdfjs.getDocument({ data: resultat.octets.slice() });
    void (async () => {
      const doc = await tache.promise;
      const rendus: HTMLCanvasElement[] = [];
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const vue = page.getViewport({ scale: (largeur / base.width) * ratio });
        const c = document.createElement('canvas');
        c.width = Math.floor(vue.width);
        c.height = Math.floor(vue.height);
        c.style.width = '100%';
        await page.render({ canvas: c, viewport: vue }).promise;
        rendus.push(c);
      }
      const lignes = resultat.depasse ? await lignesEnTrop(doc) : 0;
      if (!annule) {
        setCanvases(rendus);
        setTrop(lignes);
      }
      await tache.destroy();
    })().catch(() => undefined);
    return () => {
      annule = true;
    };
  }, [resultat, largeur]);

  const r = resultat;
  return (
    <div className="space-y-3">
      <div role="status" aria-live="polite" className="min-h-6 text-sm" data-testid="etat-apercu">
        {etat === 'erreur' && (
          <p className="text-red-700">{t('apercu.erreur', { message: erreur })}</p>
        )}
        {etat === 'calcul' && <p className="text-slate-600">{t('apercu.calcul')}</p>}
        {etat === 'pret' && r && (
          <>
            {r.depasse ? (
              <p
                className="rounded-md bg-amber-100 p-2 text-amber-900"
                data-testid="alerte-depassement"
              >
                {t('apercu.depasse', { pages: r.pages, lignes: trop })}
              </p>
            ) : (
              <p className="text-slate-700">
                {t('apercu.pages', { count: r.pages })}
                {r.ajuste &&
                  ` · ${t('apercu.ajuste', {
                    taille: r.reglages.taillePolice.toLocaleString(),
                    demandee: tailleDemandee.toLocaleString(),
                  })}`}
              </p>
            )}
          </>
        )}
      </div>
      <div ref={conteneur} className="space-y-3" data-testid="apercu">
        {canvases.map((c, i) => (
          <CanvasPage
            key={`${i}-${c.width}`}
            canvas={c}
            numero={i + 1}
            horsPage={i > 0 && !!r?.depasse}
          />
        ))}
      </div>
    </div>
  );
}

function CanvasPage({
  canvas,
  numero,
  horsPage,
}: {
  canvas: HTMLCanvasElement;
  numero: number;
  horsPage: boolean;
}) {
  const { t } = useTranslation();
  const hote = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = hote.current;
    if (!h) return;
    h.replaceChildren(canvas);
  }, [canvas]);
  return (
    <div
      ref={hote}
      role="img"
      aria-label={t('apercu.page', { n: numero })}
      className={`overflow-hidden bg-white shadow ring-1 ${horsPage ? 'ring-2 ring-amber-500' : 'ring-slate-200'}`}
    />
  );
}
