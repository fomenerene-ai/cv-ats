import { useTranslation } from 'react-i18next';
import { promptMotsCles } from '../../ai/prompts/cv';
import { extraireMotsCles } from '../ats/offre';
import type { ChampsOffre } from '../ats/useOffre';
import { AttenteErreur } from './AttenteErreur';
import { BoutonIa } from './BoutonIa';
import { Dialogue } from './Dialogue';
import { Bloc } from './PanneauSuggestion';
import { executer } from './useIa';
import { useTache } from './useTache';

type MotsCles = NonNullable<ChampsOffre['motsClesIa']>;

const libelle = (m: MotsCles[number]) =>
  m.synonymes.length ? `${m.terme} (${m.synonymes.join(', ')})` : m.terme;

/**
 * Mots-clés de l'offre enrichis par l'IA : synonymes et compétences implicites.
 * Gardés avec l'offre ; l'analyse ATS ne les utilise que si la case est cochée.
 */
export function MotsClesIa({
  offre,
  onOffre,
  langue,
}: {
  offre: ChampsOffre;
  onOffre: (patch: Partial<ChampsOffre>) => void;
  langue: 'fr' | 'en';
}) {
  const { t } = useTranslation();
  const tache = useTache<MotsCles>();
  const titre = t('ia.fonction.motsCles');
  const lancer = () =>
    void tache.lancer(async (signal) => {
      const r = await executer(promptMotsCles, { langue, offre: offre.texte }, signal);
      // Bornes du stockage avec l'offre (schéma Zod).
      return r.motsCles
        .filter((m) => m.terme.trim())
        .slice(0, 60)
        .map((m) => ({ ...m, synonymes: m.synonymes.filter((x) => x.trim()).slice(0, 20) }));
    });

  return (
    <div className="space-y-2">
      <BoutonIa
        libelle={titre}
        encours={tache.etat.etat === 'encours'}
        onLancer={lancer}
        expliquer={false}
      />
      {!!offre.motsClesIa?.length && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={!!offre.utiliserIa}
            onChange={(e) => onOffre({ utiliserIa: e.target.checked })}
          />
          {t('ia.utiliserMotsCles', { n: offre.motsClesIa.length })}
        </label>
      )}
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
              onClick: () => {
                if (tache.etat.etat === 'pret')
                  onOffre({ motsClesIa: tache.etat.resultat, utiliserIa: true });
                tache.fermer();
              },
            },
            { libelle: t('ia.ignorer'), onClick: tache.fermer },
          ]}
        >
          <p>{t('ia.motsClesAide')}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Bloc
              titre={t('ia.avant')}
              valeur={extraireMotsCles(offre.texte).map((m) => m.libelle)}
              testid="suggestion-avant"
            />
            <Bloc
              titre={t('ia.apres')}
              valeur={tache.etat.resultat.map(
                (m) => `${libelle(m)} · ${t(`ia.importance.${m.importance}`)}`,
              )}
              testid="suggestion-apres"
            />
          </div>
        </Dialogue>
      )}
    </div>
  );
}
