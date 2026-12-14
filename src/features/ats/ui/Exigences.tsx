import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icone } from '../../../app/composants/Icone';
import { champ } from '../../editeur/champs/styles';
import { normaliser } from '../texte';

type Niveau = 'requis' | 'souhaite' | 'incertain';
type Choix = { niveau?: Niveau };
export type Revue = Map<string, Choix>;

// Repères de lecture uniquement. Une phrase ambiguë reste à classer par le lecteur.
function suggerer(phrase: string): Niveau {
  const texte = normaliser(phrase);
  const requis =
    /\b(obligatoires?|indispensables?|exige[es]*|requis[es]*|imperati[fv]e?s?|must|required|essential|mandatory|minimum)\b/.test(
      texte,
    );
  const souhaite =
    /\b(souhaite[es]*|apprecie[es]*|idealement|de preference|un (plus|atout)|facultati[fv]e?s?|preferred|desirable|optional|a plus|nice[ -]to[ -]have)\b/.test(
      texte,
    );
  if (requis === souhaite || /\b(pas|non|aucune?|sans|not|no|isn't|aren't)\b/.test(texte))
    return 'incertain';
  return requis ? 'requis' : 'souhaite';
}

const niveaux = ['requis', 'souhaite', 'incertain'] as const;
const couleurs = {
  requis: 'bg-blue-50 text-blue-900',
  souhaite: 'bg-teal-50 text-teal-900',
  incertain: 'bg-slate-100 text-slate-700',
};
export function Exigences({
  texte,
  revue,
  onChanger,
}: {
  texte: string;
  revue: Revue;
  onChanger: (v: Revue) => void;
}) {
  const { t } = useTranslation();
  const [filtre, filtrer] = useState<Niveau | null>(null);
  const [limite, afficher] = useState(6);
  const phrases = Array.from(
    new Set(
      texte
        .split(/[\r\n•]+|(?<=[.!?;])\s+/u)
        .map((p) => p.trim())
        .filter((p) => /[\p{L}\p{N}]/u.test(p)),
    ),
  );
  const lignes = phrases.map((phrase) => ({
    phrase,
    niveau: revue.get(phrase)?.niveau ?? suggerer(phrase),
  }));
  const visibles = lignes.filter((ligne) => !filtre || ligne.niveau === filtre);
  if (!lignes.length) return null;

  return (
    <details className="surface group">
      <summary className="flex items-center gap-2 rounded-2xl p-4 font-semibold hover:bg-slate-50">
        <Icone nom="offre" className="text-accent" />
        <span className="flex-1">{t('exigences.titre')}</span>
        <Icone nom="bas" taille={17} className="group-open:rotate-180" />
      </summary>
      <div className="space-y-3 border-t border-slate-100 p-3 text-sm sm:p-4">
        <p className="text-slate-600">{t('exigences.aide')}</p>
        <div className="grid grid-cols-3 gap-2">
          {niveaux.map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={filtre === n}
              className={`min-w-0 rounded-xl p-2 text-left text-xs font-semibold hover:ring-1 aria-pressed:ring-2 aria-pressed:ring-accent sm:text-sm ${couleurs[n]}`}
              onClick={() => {
                filtrer(filtre === n ? null : n);
                afficher(6);
              }}
            >
              <span className="block text-xl font-bold">
                {lignes.filter((l) => l.niveau === n).length}
              </span>
              {t(`exigences.${n}`)}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <p role="status" className="font-medium text-slate-700">
            {t('exigences.nombre', { count: visibles.length })}
          </p>
          {filtre && (
            <button
              type="button"
              className="font-semibold text-accent hover:underline"
              onClick={() => {
                filtrer(null);
                afficher(6);
              }}
            >
              {t('exigences.tout')}
            </button>
          )}
        </div>
        <ol className="space-y-3">
          {visibles.slice(0, limite).map(({ phrase, niveau }, i) => {
            const changer = (choix: Choix) =>
              onChanger(new Map(revue).set(phrase, { ...revue.get(phrase), ...choix }));
            return (
              <li key={phrase} className="space-y-3 rounded-xl border border-slate-200 p-3">
                <blockquote className="border-l-[3px] border-blue-300 pl-3 leading-relaxed">
                  {phrase}
                </blockquote>
                <label className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 font-medium">
                  <span>
                    {t('exigences.priorite')}
                    <span className="sr-only"> {i + 1}</span>
                  </span>
                  <select
                    value={niveau}
                    className={champ}
                    onChange={(e) => changer({ niveau: e.target.value as Niveau })}
                  >
                    {niveaux.map((n) => (
                      <option key={n} value={n}>
                        {t(`exigences.${n}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            );
          })}
        </ol>
        {visibles.length > limite && (
          <button type="button" className="secondaire w-full" onClick={() => afficher(limite + 6)}>
            {t('exigences.suite')}
          </button>
        )}
      </div>
    </details>
  );
}
