import { useTranslation } from 'react-i18next';
import { cvEnTexte } from '../../ai/texteCv';
import type { Cv } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import type { Constat } from '../ats/types';
import { majItem } from '../editeur/operations';
import { BoutonIa } from './BoutonIa';
import { FluxSuggestion } from './FluxSuggestion';
import type { FonctionChamp } from './suggestions';
import { useSuggestion } from './useSuggestion';

/** Constats du rapport ATS que l'IA sait traiter, et la fonction qui y répond. */
const FONCTION_DU_CONSTAT: Partial<Record<string, FonctionChamp>> = {
  'puce-sans-verbe': 'verbes',
  'verbe-repete': 'verbes',
  'puces-peu-chiffrees': 'chiffres',
};

type ItemPuces = { id: string; puces: string[] } & Record<string, unknown>;

function itemCible(cv: Cv, c: Constat): ItemPuces | null {
  const cible = c.cible;
  if (cible.type !== 'section' || !cible.itemId) return null;
  const s = cv.sections.find((x) => x.id === cible.sectionId);
  const it = (s?.items as ItemPuces[] | undefined)?.find((i) => i.id === cible.itemId);
  return it && Array.isArray(it.puces) ? it : null;
}

/** Bouton « Proposer avec l'IA » sous un constat : suggestion avant/après sur les puces visées. */
export function PropositionConstat({ cv, constat }: { cv: Cv; constat: Constat }) {
  const { t } = useTranslation();
  const { etat, lancer, fermer } = useSuggestion();
  const fonction = FONCTION_DU_CONSTAT[constat.code];
  const it = itemCible(cv, constat);
  if (!fonction || !it || constat.cible.type !== 'section') return null;
  const { sectionId } = constat.cible;
  const contexte = ['poste', 'employeur', 'nom', 'titre']
    .map((k) => it[k])
    .filter((v): v is string => typeof v === 'string' && !!v)
    .join(', ');
  return (
    <div className="pb-3 pl-3">
      <BoutonIa
        libelle={t('ia.proposer')}
        aideCommune="aide-ia-editeur"
        expliquer={false}
        encours={etat.etat === 'encours'}
        onLancer={() =>
          void lancer({
            fonction,
            valeur: it.puces,
            langue: cv.langue,
            contexte,
            cv: cvEnTexte(cv),
          })
        }
      />
      <FluxSuggestion
        etat={etat}
        onAppliquer={(v) =>
          useCvStore
            .getState()
            .modifier((x) => majItem(x, sectionId, it.id, { puces: v as string[] }))
        }
        onReessayer={() => etat.etat === 'erreur' && void lancer(etat.demande)}
        onFermer={fermer}
      />
    </div>
  );
}
