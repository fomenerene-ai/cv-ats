import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { champ } from '../editeur/champs/styles';
import { Dialogue } from './Dialogue';

export interface Suggestion {
  /** Valeur actuelle (texte ou liste de puces). */
  avant: string | string[];
  apres: string | string[];
  /** Nombres remplacés par [X] par le garde-fou. */
  remplaces?: string[];
  /** Compétences absentes du CV source. */
  absentes?: string[];
  /** Remarques de l'IA (clichés repérés, corrections). */
  notes?: string[];
}

const enListe = (v: string | string[]) => (Array.isArray(v) ? v : [v]);

export function Bloc({
  titre,
  valeur,
  testid,
}: {
  titre: string;
  valeur: string[];
  testid: string;
}) {
  return (
    <section
      className={`min-w-0 flex-1 rounded-xl border p-4 ${testid === 'suggestion-apres' ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}
    >
      <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-700 uppercase">{titre}</h3>
      <ul className="space-y-2" data-testid={testid}>
        {valeur.map((v, i) => (
          <li key={i} className="whitespace-pre-wrap">
            {valeur.length > 1 ? '• ' : ''}
            {v.split(/(\[X[^\]]*\])/).map((m, j) =>
              /^\[X/.test(m) ? (
                <mark key={j} className="rounded bg-amber-200 px-0.5">
                  {m}
                </mark>
              ) : (
                m
              ),
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * L'IA propose, l'utilisateur valide : avant et après côte à côte.
 * Rien ne s'applique sans « Appliquer » ; « Modifier » permet de retoucher la proposition.
 */
export function PanneauSuggestion({
  titre,
  suggestion,
  onAppliquer,
  onFermer,
}: {
  titre: string;
  suggestion: Suggestion;
  onAppliquer: (valeur: string | string[]) => void;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  const liste = Array.isArray(suggestion.apres);
  const [edition, setEdition] = useState<string | null>(null);
  const valeurFinale = (): string | string[] => {
    if (edition === null) return suggestion.apres;
    return liste
      ? edition
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
      : edition;
  };
  return (
    <Dialogue
      titre={titre}
      onFermer={onFermer}
      actions={[
        {
          libelle: t('ia.appliquer'),
          principal: true,
          onClick: () => onAppliquer(valeurFinale()),
        },
        edition === null
          ? {
              libelle: t('ia.modifier'),
              onClick: () => setEdition(enListe(suggestion.apres).join('\n')),
            }
          : { libelle: t('ia.annulerModif'), onClick: () => setEdition(null) },
        { libelle: t('ia.ignorer'), onClick: onFermer },
      ]}
    >
      {!!suggestion.remplaces?.length && (
        <p
          role="alert"
          className="rounded-md bg-amber-50 p-3 text-amber-900"
          data-testid="alerte-x"
        >
          {t('ia.alerteNombres', { liste: suggestion.remplaces.join(', ') })}
        </p>
      )}
      {!!suggestion.absentes?.length && (
        <p
          role="alert"
          className="rounded-md bg-amber-50 p-3 text-amber-900"
          data-testid="alerte-absentes"
        >
          {t('ia.alerteAbsentes', { liste: suggestion.absentes.join(', ') })}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Bloc titre={t('ia.avant')} valeur={enListe(suggestion.avant)} testid="suggestion-avant" />
        {edition === null ? (
          <Bloc
            titre={t('ia.apres')}
            valeur={enListe(suggestion.apres)}
            testid="suggestion-apres"
          />
        ) : (
          <section className="min-w-0 flex-1">
            <label
              htmlFor="edition-suggestion"
              className="mb-2 block text-xs font-semibold text-slate-600 uppercase"
            >
              {liste ? t('ia.modifierListe') : t('ia.apres')}
            </label>
            <textarea
              id="edition-suggestion"
              className={champ}
              rows={8}
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
            />
          </section>
        )}
      </div>
      {!!suggestion.notes?.length && (
        <ul className="list-disc space-y-1 pl-5 text-slate-700" data-testid="suggestion-notes">
          {suggestion.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-600">{t('ia.rappelVerite')}</p>
    </Dialogue>
  );
}
