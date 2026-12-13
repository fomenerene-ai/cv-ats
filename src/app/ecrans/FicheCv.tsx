import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useCvStore } from '../../store/cvStore';

const champ =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-accent';

/** Écran provisoire de Phase 0 : quelques champs pour éprouver la sauvegarde automatique. */
export function FicheCv() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const { cv, etat, erreur, charger, modifier, fermer } = useCvStore();
  const [trouve, setTrouve] = useState<boolean | null>(null);

  useEffect(() => {
    let actif = true;
    void charger(id).then((ok) => actif && setTrouve(ok));
    return () => {
      actif = false;
      void fermer();
    };
  }, [id, charger, fermer]);

  if (trouve === false) {
    return (
      <div className="space-y-4">
        <p>{t('fiche.introuvable')}</p>
        <Link to="/" className="text-accent underline">
          {t('fiche.retour')}
        </Link>
      </div>
    );
  }
  if (!cv || cv.id !== id) return null;

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm text-accent underline">
        {t('fiche.retour')}
      </Link>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold">{t('fiche.titre')}</h1>
        <p role="status" aria-live="polite" className="text-sm text-slate-600" data-testid="etat">
          {t(`fiche.etat.${etat}`, { message: erreur ?? '' })}
        </p>
      </div>
      <div className="space-y-4 rounded-lg bg-white p-4 shadow-sm">
        <div>
          <label htmlFor="cv-nom" className="mb-1 block text-sm font-medium">
            {t('accueil.nomCv')}
          </label>
          <input
            id="cv-nom"
            className={champ}
            value={cv.nom}
            maxLength={200}
            onChange={(e) => modifier((c) => ({ ...c, nom: e.target.value }))}
          />
        </div>
        <div>
          <label htmlFor="cv-candidat" className="mb-1 block text-sm font-medium">
            {t('fiche.nomCandidat')}
          </label>
          <input
            id="cv-candidat"
            className={champ}
            value={cv.coordonnees.nom}
            maxLength={200}
            autoComplete="name"
            onChange={(e) =>
              modifier((c) => ({ ...c, coordonnees: { ...c.coordonnees, nom: e.target.value } }))
            }
          />
        </div>
        <div>
          <label htmlFor="cv-titre" className="mb-1 block text-sm font-medium">
            {t('fiche.titrePoste')}
          </label>
          <input
            id="cv-titre"
            className={champ}
            value={cv.coordonnees.titre}
            maxLength={200}
            onChange={(e) =>
              modifier((c) => ({ ...c, coordonnees: { ...c.coordonnees, titre: e.target.value } }))
            }
          />
        </div>
      </div>
      <p className="text-sm text-slate-600">{t('fiche.phase1')}</p>
    </div>
  );
}
