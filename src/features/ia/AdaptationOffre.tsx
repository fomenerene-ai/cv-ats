import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { promptAdaptation } from '../../ai/prompts/cv';
import { cvEnTexte } from '../../ai/texteCv';
import { enregistrerCv } from '../../db/cvs';
import type { Cv } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import { AttenteErreur } from './AttenteErreur';
import { BoutonIa } from './BoutonIa';
import { appliquerBlocs, blocsAdaptation, entreeAdaptation, type BlocRevue } from './global';
import { RevueBlocs } from './RevueBlocs';
import { executer } from './useIa';
import { useTache } from './useTache';

/**
 * Adapte le CV à l'offre saisie : revue section par section, puis création d'une
 * NOUVELLE version (copie liée à l'offre). Le CV d'origine n'est jamais modifié.
 */
export function AdaptationOffre({
  cv,
  offre,
  intitule,
}: {
  cv: Cv;
  offre: string;
  intitule: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const tache = useTache<{ source: Cv; blocs: BlocRevue[]; notes: string[] }>();
  const titre = t('ia.fonction.adaptation');

  const lancer = () =>
    void tache.lancer(async (signal) => {
      await useCvStore.getState().vider();
      const source = useCvStore.getState().cv ?? cv;
      const texte = cvEnTexte(source);
      const r = await executer(
        promptAdaptation,
        entreeAdaptation(source, texte, offre, 'sobre'),
        signal,
      );
      const blocs = blocsAdaptation(source, texte, r, {
        titre: t('ats.champs.titre'),
        profil: t('ed.profil'),
      });
      return { source, blocs, notes: r.remarques };
    });

  return (
    <>
      <BoutonIa
        libelle={t('ia.adapter')}
        encours={tache.etat.etat === 'encours'}
        onLancer={lancer}
      />
      <AttenteErreur
        titre={titre}
        etat={tache.etat}
        onReessayer={tache.reessayer}
        onFermer={tache.fermer}
      />
      {tache.etat.etat === 'pret' && (
        <RevueBlocs
          titre={titre}
          blocs={tache.etat.resultat.blocs}
          notes={tache.etat.resultat.notes}
          choix
          libelleValider={t('ia.creerVersion')}
          onFermer={tache.fermer}
          onValider={(retenus) => {
            if (tache.etat.etat !== 'pret') return;
            const { source } = tache.etat.resultat;
            const nom = `${source.nom} · ${intitule || t('ia.versionAdaptee')}`;
            const nouveau = appliquerBlocs(source, retenus, nom, source.offreLiee);
            tache.fermer();
            void enregistrerCv(nouveau).then(
              () => navigate(`/cv/${nouveau.id}`),
              () => window.alert(t('ia.erreur.format')),
            );
          }}
        />
      )}
    </>
  );
}
