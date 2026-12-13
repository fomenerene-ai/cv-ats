import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { promptTraduction } from '../../ai/prompts/cv';
import { enregistrerCv } from '../../db/cvs';
import type { Cv } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import { AttenteErreur } from './AttenteErreur';
import { BoutonIa } from './BoutonIa';
import { cvTraduit, entreesTraduction, type BlocRevue } from './global';
import { RevueBlocs } from './RevueBlocs';
import { executer } from './useIa';
import { useTache } from './useTache';

/** Traduit le CV dans l'autre langue : un NOUVEAU CV, l'original reste intact. */
export function TraductionCv({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const vers = cv.langue === 'fr' ? 'en' : 'fr';
  const tache = useTache<{ cv: Cv; blocs: BlocRevue[]; notes: string[] }>();
  const titre = t('ia.traduireVers', { langue: t(`ia.versLangue.${vers}`) });

  const lancer = () =>
    void tache.lancer(async (signal) => {
      await useCvStore.getState().vider();
      const source = useCvStore.getState().cv ?? cv;
      const r = await executer(
        promptTraduction,
        { de: source.langue, vers, entrees: entreesTraduction(source) },
        signal,
      );
      const nom = `${source.nom} (${vers.toUpperCase()})`;
      return { ...cvTraduit(source, vers, r.traductions, nom), notes: r.remarques };
    });

  return (
    <>
      <BoutonIa
        expliquer={false}
        aideCommune="aide-ia-editeur"
        libelle={titre}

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
          choix={false}
          libelleValider={t('ia.creerTraduit')}
          onFermer={tache.fermer}
          onValider={() => {
            if (tache.etat.etat !== 'pret') return;
            const nouveau = tache.etat.resultat.cv;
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
