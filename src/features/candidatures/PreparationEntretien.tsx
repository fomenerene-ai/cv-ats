import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { promptEntretien, type EntreeCandidature } from '../../ai/prompts/candidature';
import { cvEnTexte } from '../../ai/texteCv';
import { db } from '../../db/db';
import type { Candidature } from '../../schema';
import { ChampTexte } from '../editeur/champs/ChampTexte';
import { AideIa } from '../ia/AideIa';
import { AttenteErreur } from '../ia/AttenteErreur';
import { BoutonIa } from '../ia/BoutonIa';
import { PanneauSuggestion, type Suggestion } from '../ia/PanneauSuggestion';
import { executer } from '../ia/useIa';
import { useTache } from '../ia/useTache';
import { dossierPolices } from '../pdf/client';
import { telechargerFichier } from '../pdf/exporter';
import { cvDe } from './cvDe';
import { ficheEntretien } from './entretien';

/** Préparation d'entretien : proposée par l'IA (avant et après), modifiable, exportable en PDF. */
export function PreparationEntretien({
  c,
  onMaj,
}: {
  c: Candidature;
  onMaj: (patch: Partial<Candidature>) => void;
}) {
  const { t } = useTranslation();
  const tache = useTache<Suggestion>();
  const [erreur, setErreur] = useState('');
  const titre = t('entretien.preparer');
  const sansCv = !c.cvId && !c.versionId;

  const lancer = () =>
    void tache.lancer(async (signal) => {
      const cv = await cvDe(c);
      if (!cv) throw new Error('sans CV');
      const offre = c.offreId ? ((await db.offres.get(c.offreId))?.texte ?? '') : '';
      const entree: EntreeCandidature = {
        langue: cv.langue,
        ton: 'sobre',
        poste: c.poste,
        entreprise: c.entreprise,
        cv: cvEnTexte(cv),
        offre,
        notes: c.notes,
      };
      const r = await executer(promptEntretien, entree, signal);
      // Source des faits : CV et notes, jamais l'offre.
      const f = ficheEntretien(r, cv.langue, `${entree.cv}\n${c.notes}`);
      return { avant: c.entretien, apres: f.texte, remplaces: f.remplaces, notes: r.remarques };
    });

  const exporterPdf = async () => {
    setErreur('');
    try {
      const cv = await cvDe(c);
      if (!cv) return;
      const [{ rendreEntretien }, { enregistrerPolices }] = await Promise.all([
        import('../export/entretienPdf'),
        import('../pdf/polices'),
      ]);
      const base = dossierPolices();
      enregistrerPolices((f) => new URL(f, base).href);
      const intitule = [c.poste, c.entreprise].filter(Boolean).join(', ');
      const octets = await rendreEntretien(
        `${t('entretien.titrePdf')}${intitule ? ` : ${intitule}` : ''}`,
        c.entretien,
        cv.format,
        cv.langue,
      );
      const nom = `${t('entretien.fichier')}_${(c.entreprise || c.poste || 'candidature')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replace(/[^\w-]+/g, '_')
        .slice(0, 60)}.pdf`;
      await telechargerFichier(
        new File([new Uint8Array(octets)], nom, { type: 'application/pdf' }),
      );
    } catch {
      setErreur(t('cand.erreurExport'));
    }
  };

  return (
    <section
      className="surface grid gap-4 p-4 sm:p-6"
      aria-labelledby="titre-entretien"
      data-testid="entretien"
    >
      <h2 id="titre-entretien" className="titre-bloc">
        {t('entretien.titre')}
      </h2>
      <p className="text-sm text-slate-600">{t('entretien.aide')}</p>
      {sansCv ? (
        <p className="text-sm text-slate-700">{t('cand.ia.sansCv')}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <BoutonIa
            libelle={titre}
            aideCommune="aide-ia-entretien"
            expliquer={false}
            encours={tache.etat.etat === 'encours'}
            onLancer={lancer}
          />
          <button
            type="button"
            className="secondaire"
            disabled={!c.entretien.trim()}
            onClick={() => void exporterPdf()}
          >
            {t('entretien.pdf')}
          </button>
        </div>
      )}
      <AideIa id="aide-ia-entretien" />
      {erreur && <p className="text-red-700">{erreur}</p>}
      <ChampTexte
        label={t('entretien.fiche')}
        multiligne
        lignes={10}
        maxLength={30_000}
        value={c.entretien}
        onChange={(entretien) => onMaj({ entretien })}
      />
      <AttenteErreur
        titre={titre}
        etat={tache.etat}
        onReessayer={tache.reessayer}
        onFermer={tache.fermer}
      />
      {tache.etat.etat === 'pret' && (
        <PanneauSuggestion
          titre={titre}
          suggestion={tache.etat.resultat}
          onFermer={tache.fermer}
          onAppliquer={(v) => {
            onMaj({ entretien: Array.isArray(v) ? v.join('\n') : v });
            tache.fermer();
          }}
        />
      )}
    </section>
  );
}
