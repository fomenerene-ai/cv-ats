import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Cv } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import { telechargerFichier } from '../pdf/exporter';
import { nomFichier } from '../pdf/nomFichier';
import { cvEnTexteBrut } from './texte';

const MIME = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain;charset=utf-8',
} as const;

/** Exports Word et texte brut : même contenu que le PDF. */
export function AutresExports({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const [etat, setEtat] = useState<'repos' | 'encours' | 'erreur'>('repos');
  const exporter = async (format: 'docx' | 'txt') => {
    setEtat('encours');
    try {
      await useCvStore.getState().vider();
      const actuel = useCvStore.getState().cv ?? cv;
      const contenu =
        format === 'docx'
          ? // Bibliothèque lourde : chargée au premier export Word.
            await (await import('./docx')).genererDocx(actuel)
          : cvEnTexteBrut(actuel);
      await telechargerFichier(
        new File([contenu as BlobPart], nomFichier(actuel, format), { type: MIME[format] }),
      );
      setEtat('repos');
    } catch {
      setEtat('erreur');
    }
  };
  return (
    <div>
      <details className="relative">
        <summary className="secondaire cursor-pointer list-none">{t('export.autres')}</summary>
        <div
          onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
          className="absolute right-0 z-20 mt-1 flex w-56 flex-col rounded-lg bg-white p-1 shadow-lg ring-1 ring-slate-200"
        >
          <button
            type="button"
            className="rounded px-3 py-2 text-left text-sm hover:bg-slate-100"
            disabled={etat === 'encours'}
            onClick={() => void exporter('docx')}
          >
            {t('export.docx')}
          </button>
          <button
            type="button"
            className="rounded px-3 py-2 text-left text-sm hover:bg-slate-100"
            disabled={etat === 'encours'}
            onClick={() => void exporter('txt')}
          >
            {t('export.txt')}
          </button>
        </div>
      </details>
      {etat === 'erreur' && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {t('ed.exportErreur')}
        </p>
      )}
    </div>
  );
}
