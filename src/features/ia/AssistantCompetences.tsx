import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { promptCompetences } from '../../ai/prompts/cv';
import { cvEnTexte } from '../../ai/texteCv';
import { normaliser } from '../ats/texte';
import { useCvStore } from '../../store/cvStore';
import { AttenteErreur } from './AttenteErreur';
import { BoutonIa } from './BoutonIa';
import { Dialogue } from './Dialogue';
import { Bloc } from './PanneauSuggestion';
import { executer } from './useIa';
import { useTache } from './useTache';

type Piste = { competence: string; raison: string };

/**
 * Pistes de compétences pour le métier visé. Aucune n'est cochée d'office :
 * l'utilisateur ne garde que celles qu'il maîtrise réellement.
 */
export function AssistantCompetences({
  valeur,
  onAppliquer,
}: {
  valeur: string[];
  onAppliquer: (v: string[]) => void;
}) {
  const { t } = useTranslation();
  const cv = useCvStore((s) => s.cv);
  const tache = useTache<Piste[]>();
  const [coches, setCoches] = useState<Set<string>>(new Set());
  if (!cv) return null;
  const titre = t('ia.fonction.competences');
  const deja = new Set(valeur.map(normaliser));

  const lancer = () => {
    setCoches(new Set());
    void tache.lancer(async (signal) => {
      const r = await executer(
        promptCompetences,
        {
          langue: cv.langue,
          metier: cv.coordonnees.titre,
          actuelles: cv.sections
            .filter((s) => s.type === 'competences')
            .flatMap((s) => s.items.flatMap((i) => ('competences' in i ? i.competences : []))),
          cv: cvEnTexte(cv),
        },
        signal,
      );
      return r.suggestions.filter(
        (s) => s.competence.trim() && !deja.has(normaliser(s.competence)),
      );
    });
  };
  const apres = [...valeur, ...[...coches]];

  return (
    <>
      <BoutonIa libelle={titre} encours={tache.etat.etat === 'encours'} onLancer={lancer} />
      <AttenteErreur
        titre={titre}
        etat={tache.etat}
        onReessayer={tache.reessayer}
        onFermer={tache.fermer}
      />
      {tache.etat.etat === 'pret' && (
        <Dialogue
          titre={titre}
          onFermer={tache.fermer}
          actions={[
            {
              libelle: t('ia.appliquer'),
              principal: true,
              desactive: coches.size === 0,
              onClick: () => {
                onAppliquer(apres.slice(0, 50));
                tache.fermer();
              },
            },
            { libelle: t('ia.ignorer'), onClick: tache.fermer },
          ]}
        >
          <p role="note" className="rounded-md bg-amber-50 p-3 text-amber-900">
            {t('ia.competencesAvertissement')}
          </p>
          <ul className="space-y-2" data-testid="pistes">
            {tache.etat.resultat.map((p) => (
              <li key={p.competence}>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5"
                    checked={coches.has(p.competence)}
                    onChange={(e) => {
                      const s = new Set(coches);
                      if (e.target.checked) s.add(p.competence);
                      else s.delete(p.competence);
                      setCoches(s);
                    }}
                  />
                  <span>
                    <span className="font-medium">{p.competence}</span>
                    <span className="block text-slate-600">{p.raison}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Bloc titre={t('ia.avant')} valeur={[valeur.join(', ')]} testid="suggestion-avant" />
            <Bloc titre={t('ia.apres')} valeur={[apres.join(', ')]} testid="suggestion-apres" />
          </div>
        </Dialogue>
      )}
    </>
  );
}
