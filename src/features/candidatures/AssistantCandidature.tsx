import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { protegerNombres } from '../../ai/gardeFou';
import { promptEmail, promptLettre, type EntreeCandidature } from '../../ai/prompts/candidature';
import { TONS, type Ton } from '../../ai/prompts/commun';
import { cvEnTexte } from '../../ai/texteCv';
import { db } from '../../db/db';
import type { Candidature, Cv } from '../../schema';
import { champ, etiquette } from '../editeur/champs/styles';
import { AideIa } from '../ia/AideIa';
import { AttenteErreur } from '../ia/AttenteErreur';
import { BoutonIa } from '../ia/BoutonIa';
import { PanneauSuggestion, type Suggestion } from '../ia/PanneauSuggestion';
import { executer } from '../ia/useIa';
import { useTache } from '../ia/useTache';
import { contenuLettre, nomFichierLettre } from '../export/lettre';
import { dossierPolices } from '../pdf/client';
import { telechargerFichier } from '../pdf/exporter';

type Cible = 'lettre' | 'message';

/** CV de référence : la copie figée à l'envoi si elle existe, sinon le CV lié actuel. */
async function cvDe(c: Candidature): Promise<Cv | null> {
  if (c.versionId) {
    const v = await db.versions.get(c.versionId);
    if (v) return v.cv;
  }
  return c.cvId ? ((await db.cvs.get(c.cvId)) ?? null) : null;
}

/** Lettre et email par l'IA (avant et après, rien d'appliqué sans validation), exports de la lettre. */
export function AssistantCandidature({
  c,
  onMaj,
}: {
  c: Candidature;
  onMaj: (patch: Partial<Candidature>) => void;
}) {
  const { t } = useTranslation();
  const [ton, setTon] = useState<Ton>('sobre');
  const [cible, setCible] = useState<Cible>('lettre');
  const [erreurExport, setErreurExport] = useState('');
  const tache = useTache<{ cible: Cible; suggestion: Suggestion }>();
  const titre = cible === 'lettre' ? t('cand.ia.lettre') : t('cand.ia.email');

  const lancer = (quoi: Cible) => {
    setCible(quoi);
    void tache.lancer(async (signal) => {
      const cv = await cvDe(c);
      if (!cv) throw new Error('sans CV');
      const offre = c.offreId ? ((await db.offres.get(c.offreId))?.texte ?? '') : '';
      const entree: EntreeCandidature = {
        langue: cv.langue,
        ton,
        poste: c.poste,
        entreprise: c.entreprise,
        cv: cvEnTexte(cv),
        offre,
        notes: c.notes,
      };
      // Garde-fou : un nombre absent du CV et des notes devient [X] (l'offre n'est pas une source de faits).
      const source = `${entree.cv}\n${c.notes}`;
      if (quoi === 'lettre') {
        const r = await executer(promptLettre, entree, signal);
        const p = protegerNombres(r.lettre, source);
        return {
          cible: quoi,
          suggestion: {
            avant: c.lettre,
            apres: p.texte,
            remplaces: p.remplaces,
            notes: r.remarques,
          },
        };
      }
      const r = await executer(promptEmail, entree, signal);
      const objet = protegerNombres(r.objet, source);
      const corps = protegerNombres(r.corps, source);
      const etiquetteObjet = cv.langue === 'fr' ? 'Objet : ' : 'Subject: ';
      const signature = cv.coordonnees.nom.trim();
      return {
        cible: quoi,
        suggestion: {
          avant: c.message,
          apres: `${etiquetteObjet}${objet.texte}\n\n${corps.texte}${signature ? `\n\n${signature}` : ''}`,
          remplaces: [...objet.remplaces, ...corps.remplaces],
          notes: r.remarques,
        },
      };
    });
  };

  const exporter = async (format: 'pdf' | 'docx') => {
    setErreurExport('');
    try {
      const cv = await cvDe(c);
      if (!cv) return;
      const l = contenuLettre(cv, c.lettre, c.poste);
      let octets: Uint8Array;
      if (format === 'pdf') {
        const [{ rendreLettre }, { enregistrerPolices }] = await Promise.all([
          import('../export/lettrePdf'),
          import('../pdf/polices'),
        ]);
        const base = dossierPolices();
        enregistrerPolices((f) => new URL(f, base).href);
        octets = await rendreLettre(l, cv.format, cv.langue);
      } else {
        const { genererLettreDocx } = await import('../export/lettreDocx');
        octets = await genererLettreDocx(l, cv.format, cv.langue);
      }
      const type =
        format === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      await telechargerFichier(
        new File([new Uint8Array(octets)], nomFichierLettre(cv, c.entreprise, format), { type }),
      );
    } catch {
      setErreurExport(t('cand.erreurExport'));
    }
  };

  const sansCv = !c.cvId && !c.versionId;
  return (
    <div className="space-y-3 rounded-md bg-slate-50 p-3">
      {sansCv ? (
        <p className="text-sm text-slate-700">{t('cand.ia.sansCv')}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-auto">
              <label htmlFor="cand-ton" className={etiquette}>
                {t('ia.ton')}
              </label>
              <select
                id="cand-ton"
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
            <BoutonIa
              libelle={t('cand.ia.lettre')}
              aideCommune="aide-ia-cand"
              expliquer={false}
              encours={tache.etat.etat === 'encours' && cible === 'lettre'}
              onLancer={() => lancer('lettre')}
            />
            <BoutonIa
              libelle={t('cand.ia.email')}
              aideCommune="aide-ia-cand"
              expliquer={false}
              encours={tache.etat.etat === 'encours' && cible === 'message'}
              onLancer={() => lancer('message')}
            />
          </div>
          <AideIa id="aide-ia-cand" />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button
              type="button"
              className="secondaire"
              disabled={!c.lettre.trim()}
              onClick={() => void exporter('pdf')}
            >
              {t('cand.lettrePdf')}
            </button>
            <button
              type="button"
              className="secondaire"
              disabled={!c.lettre.trim()}
              onClick={() => void exporter('docx')}
            >
              {t('cand.lettreDocx')}
            </button>
          </div>
          {erreurExport && <p className="text-red-700">{erreurExport}</p>}
        </>
      )}
      <AttenteErreur
        titre={titre}
        etat={tache.etat}
        onReessayer={tache.reessayer}
        onFermer={tache.fermer}
      />
      {tache.etat.etat === 'pret' && (
        <PanneauSuggestion
          titre={titre}
          suggestion={tache.etat.resultat.suggestion}
          onFermer={tache.fermer}
          onAppliquer={(v) => {
            const texte = Array.isArray(v) ? v.join('\n') : v;
            if (tache.etat.etat === 'pret') onMaj({ [tache.etat.resultat.cible]: texte });
            tache.fermer();
          }}
        />
      )}
    </div>
  );
}
