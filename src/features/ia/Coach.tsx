import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { discuter, ErreurIa, type CodeErreurIa, type MessageChat } from '../../ai/client';
import { protegerNombres } from '../../ai/gardeFou';
import { systemeCoach } from '../../ai/prompts/coach';
import { cvEnTexte } from '../../ai/texteCv';
import { lireOffre } from '../../db/offres';
import type { Cv } from '../../schema';
import { useIaStore } from '../../store/iaStore';
import { champ } from '../editeur/champs/styles';
import { BoutonIa } from './BoutonIa';
import { Dialogue } from './Dialogue';

/**
 * Coach CV : conversation en flux, contexte = CV (et offre liée). Rien n'est appliqué au CV.
 * Garde-fou à l'affichage : un nombre absent du CV, de l'offre et de vos messages devient [X].
 * La conversation reste en mémoire, elle n'est pas enregistrée.
 */
export function Coach({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = useState(false);
  const [messages, setMessages] = useState<MessageChat[]>([]);
  const [saisie, setSaisie] = useState('');
  const [flux, setFlux] = useState<string | null>(null);
  const [erreur, setErreur] = useState<CodeErreurIa | null>(null);
  const [offre, setOffre] = useState('');
  const ctrl = useRef<AbortController | null>(null);
  const fin = useRef<HTMLDivElement>(null);
  const idSaisie = useId();

  useEffect(() => {
    if (!ouvert || !cv.offreLiee) return;
    void lireOffre(cv.offreLiee).then((o) => setOffre(o?.texte ?? ''));
  }, [ouvert, cv.offreLiee]);
  useEffect(() => {
    fin.current?.scrollIntoView?.({ block: 'end' });
  }, [messages, flux]);
  useEffect(() => () => ctrl.current?.abort(), []);

  const texteCv = cvEnTexte(cv);
  const source = [
    texteCv,
    offre,
    ...messages.filter((m) => m.role === 'user').map((m) => m.content),
  ].join('\n');
  const afficher = (s: string) => protegerNombres(s, source).texte;

  const envoyer = async (e: FormEvent) => {
    e.preventDefault();
    const question = saisie.trim();
    if (!question || flux !== null) return;
    const { cle, modeles, compter } = useIaStore.getState();
    if (!cle) return;
    const suite: MessageChat[] = [...messages, { role: 'user', content: question }];
    setMessages(suite);
    setSaisie('');
    setErreur(null);
    setFlux('');
    const c = new AbortController();
    ctrl.current = c;
    try {
      const r = await discuter({
        cle,
        modele: modeles.puissant,
        effort: 'low',
        systeme: systemeCoach({ langue: cv.langue, cv: texteCv, offre }),
        messages: suite,
        surTexte: (m) => setFlux((f) => (f ?? '') + m),
        signal: c.signal,
      });
      await compter('coach', r.conso);
      setMessages([...suite, { role: 'assistant', content: r.texte }]);
    } catch (err) {
      if (!c.signal.aborted) {
        setErreur(err instanceof ErreurIa ? err.code : 'inconnu');
        // La question reste dans la saisie pour réessayer.
        setMessages(messages);
        setSaisie(question);
      }
    } finally {
      setFlux(null);
    }
  };

  const fermer = () => {
    ctrl.current?.abort();
    setOuvert(false);
  };

  return (
    <>
      <BoutonIa
        expliquer={false}
        aideCommune="aide-ia-editeur"
        libelle={t('ia.fonction.coach')}
        onLancer={() => setOuvert(true)}
      />
      {ouvert && (
        <Dialogue
          titre={t('ia.fonction.coach')}
          onFermer={fermer}
          actions={[
            { libelle: t('ia.coachEffacer'), onClick: () => setMessages([]) },
            { libelle: t('ia.fermer'), onClick: fermer },
          ]}
        >
          <p className="text-xs text-slate-600">{t('ia.coachAide')}</p>
          <div
            className="max-h-[50vh] space-y-3 overflow-y-auto"
            aria-live="polite"
            data-testid="coach-fil"
          >
            {messages.map((m, i) => (
              <p
                key={i}
                className={`whitespace-pre-wrap rounded-lg p-3 ${m.role === 'user' ? 'ml-8 bg-slate-100' : 'mr-8 bg-violet-50'}`}
                data-testid={m.role === 'user' ? 'coach-question' : 'coach-reponse'}
              >
                {m.role === 'user' ? m.content : afficher(m.content)}
              </p>
            ))}
            {flux !== null && (
              <p
                className="mr-8 rounded-lg bg-violet-50 p-3 whitespace-pre-wrap"
                data-testid="coach-flux"
              >
                {flux ? afficher(flux) : t('ia.encours')}
              </p>
            )}
            <div ref={fin} />
          </div>
          {erreur && (
            <p role="alert" className="text-red-800" data-testid="ia-erreur">
              {t(`ia.erreur.${erreur}`)}
            </p>
          )}
          <form onSubmit={(e) => void envoyer(e)} className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor={idSaisie} className="sr-only">
                {t('ia.coachQuestion')}
              </label>
              <textarea
                id={idSaisie}
                className={champ}
                rows={2}
                maxLength={4000}
                placeholder={t('ia.coachQuestion')}
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="rounded-md bg-accent px-4 py-2 font-medium text-white disabled:opacity-50"
              disabled={!saisie.trim() || flux !== null}
            >
              {t('ia.envoyer')}
            </button>
          </form>
        </Dialogue>
      )}
    </>
  );
}
