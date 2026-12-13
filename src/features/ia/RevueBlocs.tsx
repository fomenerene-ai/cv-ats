import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialogue } from './Dialogue';
import type { BlocRevue } from './global';
import { Bloc } from './PanneauSuggestion';

const enListe = (v: string | string[]) => (Array.isArray(v) ? v : [v]);

/**
 * Revue d'une modification globale : chaque bloc montre avant et après.
 * Avec `choix`, l'utilisateur coche les blocs à garder ; une compétence absente du CV
 * décoche son bloc par défaut. Rien n'est créé avant la validation.
 */
export function RevueBlocs({
  titre,
  blocs,
  notes,
  choix,
  libelleValider,
  onValider,
  onFermer,
}: {
  titre: string;
  blocs: BlocRevue[];
  notes: string[];
  choix: boolean;
  libelleValider: string;
  onValider: (retenus: BlocRevue[]) => void;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  const [coches, setCoches] = useState(
    () => new Set(blocs.filter((b) => !b.absentes.length).map((b) => b.cle)),
  );
  const retenus = choix ? blocs.filter((b) => coches.has(b.cle)) : blocs;
  const remplaces = [...new Set(blocs.flatMap((b) => b.remplaces))];
  return (
    <Dialogue
      titre={titre}
      onFermer={onFermer}
      actions={[
        {
          libelle: libelleValider,
          principal: true,
          desactive: retenus.length === 0,
          onClick: () => onValider(retenus),
        },
        { libelle: t('ia.ignorer'), onClick: onFermer },
      ]}
    >
      {blocs.length === 0 && <p>{t('ia.rienAChanger')}</p>}
      {remplaces.length > 0 && (
        <p
          role="alert"
          className="rounded-md bg-amber-50 p-3 text-amber-900"
          data-testid="alerte-x"
        >
          {t('ia.alerteNombres', { liste: remplaces.join(', ') })}
        </p>
      )}
      <ul className="space-y-4" data-testid="revue">
        {blocs.map((b) => (
          <li key={b.cle} className="space-y-2" data-testid="bloc-revue">
            {choix ? (
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={coches.has(b.cle)}
                  onChange={(e) => {
                    const s = new Set(coches);
                    if (e.target.checked) s.add(b.cle);
                    else s.delete(b.cle);
                    setCoches(s);
                  }}
                />
                {t('ia.garder', { bloc: b.libelle })}
              </label>
            ) : (
              b.libelle && <h3 className="font-medium">{b.libelle}</h3>
            )}
            {b.absentes.length > 0 && (
              <p
                role="alert"
                className="rounded-md bg-amber-50 p-2 text-amber-900"
                data-testid="alerte-absentes"
              >
                {t('ia.alerteAbsentes', { liste: b.absentes.join(', ') })}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Bloc titre={t('ia.avant')} valeur={enListe(b.avant)} testid="suggestion-avant" />
              <Bloc titre={t('ia.apres')} valeur={enListe(b.apres)} testid="suggestion-apres" />
            </div>
          </li>
        ))}
      </ul>
      {notes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-slate-700" data-testid="suggestion-notes">
          {notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-600">{t('ia.rappelVerite')}</p>
    </Dialogue>
  );
}
