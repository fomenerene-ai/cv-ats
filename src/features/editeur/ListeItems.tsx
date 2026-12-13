import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { boutonIcone, boutonSecondaire } from './champs/styles';

interface Props<T extends { id: string }> {
  items: T[];
  resume: (item: T) => string;
  rendu: (item: T) => ReactNode;
  onAjouter: () => void;
  onSupprimer: (id: string) => void;
  onDupliquer: (id: string) => void;
  onDeplacer: (de: number, vers: number) => void;
  libelleAjout: string;
  /** Une seule entrée possible (profil). */
  unique?: boolean;
}

/** Liste d'éléments repliables, avec actions accessibles au clavier et au doigt. */
export function ListeItems<T extends { id: string }>({
  items,
  resume,
  rendu,
  onAjouter,
  onSupprimer,
  onDupliquer,
  onDeplacer,
  libelleAjout,
  unique,
}: Props<T>) {
  const { t } = useTranslation();
  if (unique) {
    return (
      <div className="space-y-3">
        {items.map((it) => (
          <div key={it.id}>{rendu(it)}</div>
        ))}
        {items.length === 0 && (
          <button type="button" className={boutonSecondaire} onClick={onAjouter}>
            {libelleAjout}
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {items.map((it, i) => {
        const titre = resume(it) || t('ed.sansTitre');
        return (
          <Repliable key={it.id} ouvertAuDepart={!resume(it)}>
            <summary className="flex cursor-pointer items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-medium">{titre}</span>
            </summary>
            <div className="space-y-3 border-t border-slate-200 p-3">
              {rendu(it)}
              <div className="flex flex-wrap gap-1 pt-1">
                <button
                  type="button"
                  className={boutonIcone}
                  disabled={i === 0}
                  aria-label={t('ed.monter', { nom: titre })}
                  onClick={() => onDeplacer(i, i - 1)}
                >
                  ↑ {t('ed.monterCourt')}
                </button>
                <button
                  type="button"
                  className={boutonIcone}
                  disabled={i === items.length - 1}
                  aria-label={t('ed.descendre', { nom: titre })}
                  onClick={() => onDeplacer(i, i + 1)}
                >
                  ↓ {t('ed.descendreCourt')}
                </button>
                <button
                  type="button"
                  className={boutonIcone}
                  onClick={() => onDupliquer(it.id)}
                  aria-label={t('ed.dupliquer', { nom: titre })}
                >
                  {t('ed.dupliquerCourt')}
                </button>
                <button
                  type="button"
                  className={`${boutonIcone} text-red-700`}
                  aria-label={t('ed.supprimer', { nom: titre })}
                  onClick={() => {
                    if (window.confirm(t('ed.confirmerSuppression', { nom: titre })))
                      onSupprimer(it.id);
                  }}
                >
                  {t('ed.supprimerCourt')}
                </button>
              </div>
            </div>
          </Repliable>
        );
      })}
      <button type="button" className={boutonSecondaire} onClick={onAjouter}>
        {libelleAjout}
      </button>
    </div>
  );
}

/** <details> qui garde son état ouvert pendant la saisie. */
function Repliable({ ouvertAuDepart, children }: { ouvertAuDepart: boolean; children: ReactNode }) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart);
  return (
    <details
      open={ouvert}
      onToggle={(e) => setOuvert(e.currentTarget.open)}
      className="rounded-md border border-slate-200 bg-slate-50 open:bg-white"
    >
      {children}
    </details>
  );
}
