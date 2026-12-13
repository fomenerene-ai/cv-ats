import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TONS, type Ton } from '../../ai/prompts/commun';
import { cvEnTexte } from '../../ai/texteCv';
import { useCvStore } from '../../store/cvStore';
import { champ, etiquette } from '../editeur/champs/styles';
import { BoutonIa } from './BoutonIa';
import { Dialogue } from './Dialogue';
import { FluxSuggestion } from './FluxSuggestion';
import { AVEC_TON, type Demande, type FonctionChamp } from './suggestions';
import { useSuggestion } from './useSuggestion';

/** Fonctions qui travaillent sur un contenu existant. */
const SUR_CONTENU: FonctionChamp[] = ['verbes', 'chiffres', 'correction', 'cliches'];

interface Props {
  fonctions: FonctionChamp[];
  valeur: string | string[];
  onAppliquer: (v: string | string[]) => void;
  /** Ce que décrit le champ (poste, employeur…), transmis à l'IA. */
  contexte: string;
}

/** Bouton « Assistant IA » d'un champ : choix de la fonction, réglages, suggestion à valider. */
export function AssistantChamp({ fonctions, valeur, onAppliquer, contexte }: Props) {
  const { t } = useTranslation();
  const cv = useCvStore((s) => s.cv);
  const { etat, lancer, fermer } = useSuggestion();
  const [menu, setMenu] = useState(false);
  const [choix, setChoix] = useState<FonctionChamp | null>(null);
  const [notes, setNotes] = useState('');
  const [ton, setTon] = useState<Ton>('sobre');
  const idNotes = useId();
  const idTon = useId();
  if (!cv) return null;
  const vide = (Array.isArray(valeur) ? valeur : [valeur]).every((v) => !v.trim());

  const demarrer = (fonction: FonctionChamp) => {
    const d: Demande = {
      fonction,
      valeur,
      langue: cv.langue,
      contexte,
      cv: cvEnTexte(cv),
      notes,
      ton,
    };
    setMenu(false);
    setChoix(null);
    void lancer(d);
  };
  const fermerMenu = () => {
    setMenu(false);
    setChoix(null);
  };

  return (
    <>
      <BoutonIa
        libelle={t('ia.assistant')}
        encours={etat.etat === 'encours'}
        onLancer={() => setMenu(true)}
      />
      {menu && choix === null && (
        <Dialogue
          titre={t('ia.assistant')}
          onFermer={fermerMenu}
          actions={[{ libelle: t('ia.annuler'), onClick: fermerMenu }]}
        >
          <ul className="space-y-2" data-testid="menu-ia">
            {fonctions.map((f) => {
              const bloque = vide && SUR_CONTENU.includes(f);
              return (
                <li key={f}>
                  <button
                    type="button"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-violet-300 hover:bg-violet-50 disabled:bg-slate-50 disabled:text-slate-600"
                    disabled={bloque}
                    onClick={() => (AVEC_TON.includes(f) ? setChoix(f) : demarrer(f))}
                  >
                    <span className="mb-1 block font-semibold">{t(`ia.fonction.${f}`)}</span>
                    <span className="block text-slate-600">
                      {bloque ? t('ia.champVide') : t(`ia.aide.${f}`)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Dialogue>
      )}
      {menu && choix !== null && (
        <Dialogue
          titre={t(`ia.fonction.${choix}`)}
          onFermer={fermerMenu}
          actions={[
            {
              libelle: t('ia.lancer'),
              principal: true,
              desactive: choix === 'puces' && !notes.trim(),
              onClick: () => demarrer(choix),
            },
            { libelle: t('ia.annuler'), onClick: fermerMenu },
          ]}
        >
          {choix === 'puces' && (
            <div>
              <label htmlFor={idNotes} className={etiquette}>
                {t('ia.notes')}
              </label>
              <textarea
                id={idNotes}
                className={champ}
                rows={6}
                maxLength={4000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <p className="mt-1 text-xs text-slate-600">{t('ia.notesAide')}</p>
            </div>
          )}
          <div>
            <label htmlFor={idTon} className={etiquette}>
              {t('ia.ton')}
            </label>
            <select
              id={idTon}
              className={champ}
              value={ton}
              onChange={(e) => setTon(e.target.value as Ton)}
            >
              {TONS.map((x) => (
                <option key={x} value={x}>
                  {t(`ia.tons.${x}`)}
                </option>
              ))}
            </select>
          </div>
        </Dialogue>
      )}
      <FluxSuggestion
        etat={etat}
        onAppliquer={onAppliquer}
        onReessayer={() => etat.etat === 'erreur' && void lancer(etat.demande)}
        onFermer={fermer}
      />
    </>
  );
}
