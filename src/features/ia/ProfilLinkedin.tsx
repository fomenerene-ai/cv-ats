import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { protegerNombres } from '../../ai/gardeFou';
import { LIMITES_LINKEDIN, promptLinkedin } from '../../ai/prompts/candidature';
import { cvEnTexte } from '../../ai/texteCv';
import type { Cv } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import { AttenteErreur } from './AttenteErreur';
import { BoutonIa } from './BoutonIa';
import { Dialogue } from './Dialogue';
import { Bloc } from './PanneauSuggestion';
import { executer } from './useIa';
import { useTache } from './useTache';

interface Proposition {
  titre: string;
  infos: string;
  remplaces: string[];
  notes: string[];
  avantTitre: string;
  avantProfil: string;
}

/**
 * Titre et section « Infos » LinkedIn tirés du CV. Rien ne s'applique au CV :
 * l'utilisateur copie ce qu'il garde vers LinkedIn.
 */
export function ProfilLinkedin({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const tache = useTache<Proposition>();
  const [copie, setCopie] = useState<'titre' | 'infos' | null>(null);
  const titre = t('ia.linkedin.titre');

  const lancer = () =>
    void tache.lancer(async (signal) => {
      await useCvStore.getState().vider();
      const source = useCvStore.getState().cv ?? cv;
      const texte = cvEnTexte(source);
      const r = await executer(
        promptLinkedin,
        { langue: source.langue, ton: 'sobre', cv: texte },
        signal,
      );
      const a = protegerNombres(r.titre, texte);
      const b = protegerNombres(r.infos, texte);
      const profil = source.sections.find((s) => s.type === 'profil');
      return {
        titre: a.texte,
        infos: b.texte,
        remplaces: [...a.remplaces, ...b.remplaces],
        notes: r.remarques,
        avantTitre: source.coordonnees.titre,
        avantProfil: profil?.type === 'profil' ? profil.items.map((i) => i.texte).join('\n\n') : '',
      };
    });

  const copier = async (quoi: 'titre' | 'infos', texte: string) => {
    await navigator.clipboard.writeText(texte);
    setCopie(quoi);
  };

  const r = tache.etat.etat === 'pret' ? tache.etat.resultat : null;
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
      {r && (
        <Dialogue
          titre={titre}
          onFermer={tache.fermer}
          actions={[{ libelle: t('ia.fermer'), onClick: tache.fermer }]}
        >
          {r.remplaces.length > 0 && (
            <p
              role="alert"
              className="rounded-md bg-amber-50 p-3 text-amber-900"
              data-testid="alerte-x"
            >
              {t('ia.alerteNombres', { liste: r.remplaces.join(', ') })}
            </p>
          )}
          {(
            [
              ['titre', r.avantTitre, r.titre, LIMITES_LINKEDIN.titre],
              ['infos', r.avantProfil, r.infos, LIMITES_LINKEDIN.infos],
            ] as const
          ).map(([quoi, avant, apres, max]) => (
            <section key={quoi} className="space-y-2">
              <h3 className="font-semibold">{t(`ia.linkedin.${quoi}Champ`)}</h3>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Bloc
                  titre={t('ia.linkedin.duCv')}
                  valeur={[avant || '—']}
                  testid="suggestion-avant"
                />
                <Bloc titre={t('ia.apres')} valeur={[apres]} testid="suggestion-apres" />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="secondaire"
                  onClick={() => void copier(quoi, apres)}
                >
                  {copie === quoi ? t('ia.linkedin.copie') : t('ia.linkedin.copier')}
                </button>
                <span
                  className={`text-sm ${apres.length > max ? 'text-red-700' : 'text-slate-600'}`}
                >
                  {t('ia.linkedin.longueur', { n: apres.length, max })}
                </span>
              </div>
            </section>
          ))}
          {r.notes.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-slate-700">
              {r.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          )}
          <p className="text-xs text-slate-600">{t('ia.rappelVerite')}</p>
        </Dialogue>
      )}
    </>
  );
}
