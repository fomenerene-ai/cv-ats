import { useState, type ReactNode, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Icone } from '../../app/composants/Icone';
import { boutonIcone } from './champs/styles';

export function CadreApercu({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [zoom, setZoom] = useState(100);
  return (
    <div className="surface min-w-0 overflow-hidden">
      <div className="flex items-center justify-between gap-1 border-b border-slate-200 px-3 py-1">
        <strong className="flex items-center gap-2 text-sm">
          <Icone nom="apercu" taille={18} className="text-accent" />
          {t('ed.onglet.apercu')}
        </strong>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={boutonIcone}
            aria-label={t('ed.reduire')}
            disabled={zoom === 100}
            onClick={() => setZoom(zoom - 25)}
          >
            <Icone nom="moins" taille={16} />
          </button>
          <button
            type="button"
            className="min-w-16 rounded-lg bg-accent-light px-2 text-sm font-semibold text-accent tabular-nums hover:bg-violet-100"
            aria-label={t('ed.reinitialiser', { zoom })}
            onClick={() => setZoom(100)}
          >
            {t('ed.zoom', { zoom })}
          </button>
          <button
            type="button"
            className={boutonIcone}
            aria-label={t('ed.agrandir')}
            disabled={zoom === 250}
            onClick={() => setZoom(zoom + 25)}
          >
            <Icone nom="plus" taille={16} />
          </button>
        </div>
      </div>
      <div className="planche" style={{ '--zoom': zoom + '%' } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}
