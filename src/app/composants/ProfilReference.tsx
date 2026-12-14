import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { db } from '../../db/db';
import { ecrireParametre } from '../../db/parametres';
import { coordonneesSchema, type Coordonnees } from '../../schema';
import { ChampTexte } from '../../features/editeur/champs/ChampTexte';
import { champ, etiquette } from '../../features/editeur/champs/styles';
import { Dialogue } from '../../features/ia/Dialogue';
import { Icone } from './Icone';

const cle = 'profil.reference';
const champs = ['nom', 'titre', 'email', 'tel', 'ville', 'linkedin', 'site'] as const;
type Champ = (typeof champs)[number];
type Profil = Omit<Coordonnees, 'photo'>;
const libelles = {
  nom: 'nomComplet',
  titre: 'titrePoste',
  email: 'email',
  tel: 'tel',
  ville: 'ville',
  linkedin: 'linkedin',
  site: 'site',
};
const vide: Profil = { nom: '', titre: '', email: '', tel: '', ville: '', linkedin: '', site: '' };

async function lireProfil() {
  const ligne = await db.parametres.get(cle);
  if (!ligne) return null;
  const profil = coordonneesSchema.omit({ photo: true }).safeParse(ligne.valeur);
  return profil.success ? profil.data : null;
}

export function ProfilReference() {
  const { t } = useTranslation();
  const profil = useLiveQuery(lireProfil, []);
  const cvs = useLiveQuery(() => db.cvs.orderBy('majLe').reverse().toArray(), []);
  const [brouillon, editer] = useState<Profil | null>(null);
  const [source, selectionner] = useState('');
  const [message, annoncer] = useState('');
  const [occupe, attendre] = useState(false);
  const enregistrer = async (valeur: Profil | null) => {
    attendre(true);
    try {
      if (valeur) await ecrireParametre(cle, valeur);
      else await db.parametres.delete(cle);
      editer(null);
      annoncer(t(valeur ? 'reference.enregistre' : 'reference.supprime'));
    } catch {
      annoncer(t('reference.erreur'));
    } finally {
      attendre(false);
    }
  };
  return (
    <section className="surface space-y-3 p-4 sm:p-6" aria-labelledby="titre-reference">
      <h2 className="titre-bloc" id="titre-reference">
        <Icone nom="profil" />
        {t('reference.titre')}
      </h2>
      <p className="text-sm text-slate-600">{t('reference.aide')}</p>
      {brouillon ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void enregistrer(brouillon);
          }}
        >
          {!!cvs?.length && (
            <div>
              <label htmlFor="source-reference" className={etiquette}>
                {t('reference.source')}
              </label>
              <select
                value={source}
                id="source-reference"
                className={champ}
                onChange={(e) => {
                  selectionner(e.target.value);
                  const cv = cvs.find((c) => c.id === e.target.value);
                  if (cv) {
                    const copie = { ...vide };
                    for (const k of champs) copie[k] = cv.coordonnees[k];
                    editer(copie);
                  }
                }}
              >
                <option value="">{t('reference.choisir')}</option>
                {cvs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {champs.map((k) => (
              <ChampTexte
                key={k}
                label={t('ed.' + libelles[k])}
                value={brouillon[k]}
                onChange={(v) => editer({ ...brouillon, [k]: v })}
                type={k === 'email' || k === 'tel' ? k : 'text'}
                maxLength={k === 'tel' ? 50 : k === 'linkedin' || k === 'site' ? 300 : 200}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="action"
              disabled={occupe || !champs.some((k) => brouillon[k].trim())}
            >
              {t('reference.sauver')}
            </button>
            <button
              type="button"
              className="secondaire"
              disabled={occupe}
              onClick={() => editer(null)}
            >
              {t('banque.annuler')}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {profil && (
            <p className="w-full font-medium">{profil.nom || profil.email || profil.titre}</p>
          )}
          <button
            type="button"
            className="secondaire"
            disabled={occupe || profil === undefined}
            onClick={() => {
              annoncer('');
              selectionner('');
              editer(profil ?? vide);
            }}
          >
            {t(profil ? 'reference.modifier' : 'reference.creer')}
          </button>
          {profil && (
            <button
              type="button"
              className="px-2 text-sm font-medium text-red-700 hover:underline"
              disabled={occupe}
              onClick={() => {
                if (window.confirm(t('reference.confirmer'))) void enregistrer(null);
              }}
            >
              {t('reference.retirer')}
            </button>
          )}
        </div>
      )}
      <p role="status" className="text-sm empty:hidden">
        {message}
      </p>
    </section>
  );
}

export function ReporterProfil({
  actuel,
  appliquer,
}: {
  actuel: Coordonnees;
  appliquer: (v: Partial<Profil>) => void;
}) {
  const { t } = useTranslation();
  const profil = useLiveQuery(lireProfil, []);
  const [choix, choisir] = useState<Champ[] | null>(null);
  if (!profil) return null;
  const differents = champs.filter((k) => profil[k].trim() && profil[k] !== actuel[k]);
  const actifs = differents.filter((k) => choix?.includes(k));
  const fermer = () => choisir(null);
  return (
    <div className="mb-4">
      <button type="button" className="secondaire" onClick={() => choisir([])}>
        <Icone nom="profil" taille={17} />
        {t('reference.comparer')}
      </button>
      {choix && (
        <Dialogue
          titre={t('reference.titre')}
          icone="profil"
          onFermer={fermer}
          actions={[
            { libelle: t('banque.annuler'), onClick: fermer },
            {
              libelle: t('reference.appliquer', { count: actifs.length }),
              principal: true,
              desactive: !actifs.length,
              onClick: () => {
                const patch: Partial<Profil> = {};
                for (const k of actifs) patch[k] = profil[k];
                appliquer(patch);
                fermer();
              },
            },
          ]}
        >
          <p>{t(differents.length ? 'reference.selection' : 'reference.identique')}</p>
          {differents.map((k) => (
            <label
              key={k}
              className={`flex cursor-pointer gap-3 rounded-xl border p-3 focus-within:ring-2 focus-within:ring-accent ${choix.includes(k) ? 'border-accent bg-blue-50' : 'border-slate-200'}`}
            >
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-accent"
                checked={choix.includes(k)}
                onChange={(e) =>
                  choisir(e.target.checked ? [...choix, k] : choix.filter((v) => v !== k))
                }
              />
              <span className="min-w-0 wrap-anywhere">
                <strong>{t('ed.' + libelles[k])}</strong>
                <span className="block text-slate-600">
                  {t('reference.avant', { valeur: actuel[k] || t('reference.vide') })}
                </span>
                <span className="block font-medium text-teal-900">
                  {t('reference.apres', { valeur: profil[k] })}
                </span>
              </span>
            </label>
          ))}
        </Dialogue>
      )}
    </div>
  );
}
