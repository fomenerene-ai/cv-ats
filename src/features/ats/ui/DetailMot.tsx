import { useTranslation } from 'react-i18next';
import type { Cv } from '../../../schema';
import { Icone } from '../../../app/composants/Icone';
import { Dialogue } from '../../ia/Dialogue';
import { puces } from '../champs';
import type { ResultatMotCle } from '../correspondance';
import { jetons } from '../texte';
import { idChamp, type Cible } from '../types';

// Retrouve un passage à afficher, sans changer les résultats de la comparaison.
function extrait(texte: string, mot: ResultatMotCle) {
  const mots = jetons(texte);
  const formes = [mot.cles, ...(mot.variantes ?? [])];
  for (const forme of formes) {
    const debut = mots.findIndex((_, i) => forme.every((cle, j) => mots[i + j]?.cle === cle));
    if (debut < 0) continue;
    let position = 0;
    let premier = 0;
    for (const [i, jeton] of mots.slice(0, debut + forme.length).entries()) {
      const index = texte.indexOf(jeton.forme, position);
      if (index < 0) return null;
      if (i === debut) premier = index;
      position = index + jeton.forme.length;
    }
    const avant = texte.slice(0, premier);
    const apres = texte.slice(position);
    return (
      <blockquote className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-800 [overflow-wrap:anywhere]">
        {avant.length > 90 && '…'}
        {avant.slice(-90)}
        <mark className="rounded bg-amber-100 font-semibold text-amber-950">
          {texte.slice(premier, position)}
        </mark>
        {apres.slice(0, 90)}
        {apres.length > 90 && '…'}
      </blockquote>
    );
  }
  return null;
}

interface Props {
  cv: Cv;
  mot: ResultatMotCle;
  offre: string;
  pdf: string;
  cible: Cible | undefined;
  onAller: (cible: Cible) => void;
  onFermer: () => void;
}

export function DetailMot({ cv, mot, offre, pdf, cible, onAller, onFermer }: Props) {
  const { t } = useTranslation();
  const exemples = puces(cv);
  const passage = mot.occurrences > 0 && extrait(pdf, mot);
  const aller = (c: Cible) => {
    onFermer();
    onAller(c);
  };
  return (
    <Dialogue
      titre={mot.libelle}
      icone="recherche"
      onFermer={onFermer}
      actions={[{ libelle: t('ats.contexte.fermer'), onClick: onFermer }]}
    >
      <div>
        <h3 className="font-semibold">{t('ats.contexte.texteOffre')}</h3>
        {extrait(offre, mot) ?? <p>{t('ats.contexte.sansExtrait')}</p>}
      </div>
      <div>
        <h3 className="font-semibold">{t('ats.contexte.texteCv')}</h3>
        {mot.occurrences > 0 ? (
          <>
            <p className="text-teal-900">
              {t('ats.contexte.occurrences', { count: mot.occurrences })}
            </p>
            {passage}
          </>
        ) : (
          <p className="mt-1 rounded-xl bg-amber-50 p-3 text-amber-950">
            {t(mot.partiel ? 'ats.contexte.partiel' : 'ats.contexte.absent')}
          </p>
        )}
        {mot.surOptimise && <p className="mt-2 text-amber-900">{t('ats.contexte.repetitions')}</p>}
      </div>
      {!!exemples.length && (
        <details className="group rounded-xl border border-slate-200">
          <summary className="flex items-center justify-between gap-2 p-3 font-semibold text-accent">
            {t('ats.contexte.exemple')}
            <Icone nom="bas" taille={16} className="group-open:rotate-180" />
          </summary>
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {exemples.map(({ texte, cible }) => (
              <li key={idChamp(cible)}>
                <button
                  type="button"
                  className="block w-full rounded-lg p-3 text-left hover:bg-accent-light"
                  onClick={() => aller(cible)}
                >
                  {texte}
                  <span className="mt-1 flex items-center gap-1 font-semibold text-accent">
                    {t('ats.contexte.ouvrir')}
                    <Icone nom="suite" taille={16} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {cible && (
        <button type="button" className="secondaire w-full" onClick={() => aller(cible)}>
          {t('ats.contexte.champ')}
          <Icone nom="suite" taille={16} />
        </button>
      )}
      <p className="text-slate-600">{t('ats.offre.rappel')}</p>
    </Dialogue>
  );
}
