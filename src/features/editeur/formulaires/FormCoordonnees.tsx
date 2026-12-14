import { ReporterProfil } from '../../../app/composants/ProfilReference';
import { useTranslation } from 'react-i18next';
import type { Coordonnees, Cv } from '../../../schema';
import { useCvStore } from '../../../store/cvStore';
import { ChampTexte } from '../champs/ChampTexte';
import { ContexteChamp } from '../champs/contexte';
import { boutonSecondaire, etiquette } from '../champs/styles';
import { preparerPhoto } from '../photo';

export function FormCoordonnees({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const modifier = useCvStore((s) => s.modifier);
  const c = cv.coordonnees;
  const m = (patch: Partial<Coordonnees>) =>
    modifier((x) => ({ ...x, coordonnees: { ...x.coordonnees, ...patch } }));
  const photoPossible = cv.format.photo && cv.format.convention === 'fr';

  return (
    <ContexteChamp.Provider value="champ-coord">
      <ReporterProfil actuel={c} appliquer={m} />
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <ChampTexte
            nom="nom"
            label={t('ed.nomComplet')}
            value={c.nom}
            autoComplete="name"
            onChange={(nom) => m({ nom })}
          />
          <ChampTexte
            nom="titre"
            label={t('ed.titrePoste')}
            aide={t('ed.titrePosteAide')}
            value={c.titre}
            onChange={(titre) => m({ titre })}
          />
          <ChampTexte
            nom="email"
            label={t('ed.email')}
            type="email"
            autoComplete="email"
            value={c.email}
            onChange={(email) => m({ email })}
          />
          <ChampTexte
            nom="tel"
            label={t('ed.tel')}
            type="tel"
            autoComplete="tel"
            value={c.tel}
            onChange={(tel) => m({ tel })}
          />
          <ChampTexte
            nom="ville"
            label={t('ed.ville')}
            aide={t('ed.villeAide')}
            autoComplete="address-level2"
            value={c.ville}
            onChange={(ville) => m({ ville })}
          />
          <ChampTexte
            nom="linkedin"
            label={t('ed.linkedin')}
            type="url"
            placeholder="linkedin.com/in/…"
            value={c.linkedin}
            onChange={(linkedin) => m({ linkedin })}
          />
          <ChampTexte
            nom="site"
            label={t('ed.site')}
            type="url"
            value={c.site}
            onChange={(site) => m({ site })}
          />
        </div>
        {photoPossible && (
          <div>
            <p className={etiquette}>{t('ed.photo')}</p>
            <div className="flex items-center gap-3">
              {c.photo ? (
                <img
                  src={c.photo}
                  alt={t('ed.photoApercu')}
                  className="h-20 w-16 rounded object-cover"
                />
              ) : null}
              <label className={`${boutonSecondaire} cursor-pointer`}>
                {c.photo ? t('ed.photoChanger') : t('ed.photoAjouter')}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) m({ photo: await preparerPhoto(f) });
                  }}
                />
              </label>
              {c.photo ? (
                <button
                  type="button"
                  className={boutonSecondaire}
                  onClick={() => m({ photo: null })}
                >
                  {t('ed.photoRetirer')}
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </ContexteChamp.Provider>
  );
}
