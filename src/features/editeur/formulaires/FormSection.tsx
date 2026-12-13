import { useTranslation } from 'react-i18next';
import type { Cv, Section, TypeSection } from '../../../schema';
import { useCvStore } from '../../../store/cvStore';
import { ChampMois } from '../champs/ChampMois';
import { ChampMots } from '../champs/ChampMots';
import { ChampPuces } from '../champs/ChampPuces';
import { ChampTexte } from '../champs/ChampTexte';
import { AssistantChamp } from '../../ia/AssistantChamp';
import { AssistantCompetences } from '../../ia/AssistantCompetences';
import type { FonctionChamp } from '../../ia/suggestions';

const PUCES_IA: FonctionChamp[] = ['puces', 'verbes', 'chiffres', 'correction', 'cliches'];
const TEXTE_IA: FonctionChamp[] = ['correction', 'cliches'];
const PROFIL_IA: FonctionChamp[] = ['profil', 'correction', 'cliches'];
import { ListeItems } from '../ListeItems';
import {
  ajouterItem,
  deplacerItem,
  dupliquerItem,
  majItem,
  supprimerItem,
  type ItemDe,
} from '../operations';
import { SuggestionsCompetences } from '../../competences/SuggestionsCompetences';

const grille = 'grid gap-3 sm:grid-cols-2';

/** Formulaire des éléments d'une section, selon son type. */
export function FormSection({ section }: { section: Section }) {
  const { t } = useTranslation();
  const modifier = useCvStore((s) => s.modifier);
  const sid = section.id;
  const maj =
    <T extends TypeSection>(id: string) =>
    (patch: Partial<ItemDe<T>>) =>
      modifier((cv: Cv) => majItem<T>(cv, sid, id, patch));

  const commun = {
    idSection: sid,
    onAjouter: () => modifier((cv) => ajouterItem(cv, sid)),
    onSupprimer: (id: string) => modifier((cv) => supprimerItem(cv, sid, id)),
    onDupliquer: (id: string) => modifier((cv) => dupliquerItem(cv, sid, id)),
    onDeplacer: (de: number, vers: number) => modifier((cv) => deplacerItem(cv, sid, de, vers)),
  };

  const periode = (
    it: { debut: string; fin: string },
    set: (p: { debut?: string; fin?: string }) => void,
    enCours?: { valeur: boolean; set: (v: boolean) => void },
  ) => (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <ChampMois
          nom="debut"
          label={t('ed.debut')}
          value={it.debut}
          onChange={(debut) => set({ debut })}
        />
        <ChampMois
          nom="fin"
          label={t('ed.fin')}
          value={it.fin}
          desactive={enCours?.valeur}
          onChange={(fin) => set({ fin })}
        />
      </div>
      {enCours && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 accent-accent"
            checked={enCours.valeur}
            onChange={(e) => enCours.set(e.target.checked)}
          />
          {t('ed.enCours')}
        </label>
      )}
    </div>
  );

  switch (section.type) {
    case 'profil':
      return (
        <ListeItems
          {...commun}
          unique
          items={section.items}
          libelleAjout={t('ed.ajouterProfil')}
          resume={() => ''}
          rendu={(it) => (
            <>
              <ChampTexte
                nom="texte"
                label={t('ed.profil')}
                aide={t('ed.profilAide')}
                multiligne
                lignes={5}
                maxLength={2000}
                value={it.texte}
                onChange={(texte) => maj<'profil'>(it.id)({ texte })}
              />
              <AssistantChamp
                fonctions={PROFIL_IA}
                valeur={it.texte}
                contexte={t('ed.profil')}
                onAppliquer={(v) => maj<'profil'>(it.id)({ texte: v as string })}
              />
            </>
          )}
        />
      );
    case 'experience':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterExperience')}
          resume={(it) => [it.poste, it.employeur].filter(Boolean).join(' · ')}
          rendu={(it) => {
            const m = maj<'experience'>(it.id);
            return (
              <>
                <div className={grille}>
                  <ChampTexte
                    nom="poste"
                    label={t('ed.poste')}
                    value={it.poste}
                    onChange={(poste) => m({ poste })}
                  />
                  <ChampTexte
                    nom="employeur"
                    label={t('ed.employeur')}
                    value={it.employeur}
                    onChange={(employeur) => m({ employeur })}
                  />
                  <ChampTexte
                    nom="lieu"
                    label={t('ed.lieu')}
                    value={it.lieu}
                    onChange={(lieu) => m({ lieu })}
                  />
                </div>
                {periode(it, m, { valeur: it.enCours, set: (enCours) => m({ enCours, fin: '' }) })}
                <ChampPuces
                  nom="puces"
                  label={t('ed.realisations')}
                  value={it.puces}
                  onChange={(puces) => m({ puces })}
                  banque
                />
                <AssistantChamp
                  fonctions={PUCES_IA}
                  valeur={it.puces}
                  contexte={[it.poste, it.employeur].filter(Boolean).join(', ')}
                  onAppliquer={(v) => m({ puces: v as string[] })}
                />
              </>
            );
          }}
        />
      );
    case 'formation':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterFormation')}
          resume={(it) => [it.diplome, it.etablissement].filter(Boolean).join(' · ')}
          rendu={(it) => {
            const m = maj<'formation'>(it.id);
            return (
              <>
                <div className={grille}>
                  <ChampTexte
                    nom="diplome"
                    label={t('ed.diplome')}
                    value={it.diplome}
                    onChange={(diplome) => m({ diplome })}
                  />
                  <ChampTexte
                    nom="etablissement"
                    label={t('ed.etablissement')}
                    value={it.etablissement}
                    onChange={(etablissement) => m({ etablissement })}
                  />
                  <ChampTexte
                    nom="lieu"
                    label={t('ed.lieu')}
                    value={it.lieu}
                    onChange={(lieu) => m({ lieu })}
                  />
                </div>
                {periode(it, m)}
                <ChampTexte
                  nom="details"
                  label={t('ed.details')}
                  multiligne
                  maxLength={2000}
                  value={it.details}
                  onChange={(details) => m({ details })}
                />
                <AssistantChamp
                  fonctions={TEXTE_IA}
                  valeur={it.details}
                  contexte={[it.diplome, it.etablissement].filter(Boolean).join(', ')}
                  onAppliquer={(v) => m({ details: v as string })}
                />
              </>
            );
          }}
        />
      );
    case 'competences':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterGroupe')}
          resume={(it) => it.categorie || it.competences.slice(0, 3).join(', ')}
          rendu={(it) => {
            const m = maj<'competences'>(it.id);
            return (
              <>
                <ChampTexte
                  nom="categorie"
                  label={t('ed.categorie')}
                  aide={t('ed.categorieAide')}
                  value={it.categorie}
                  onChange={(categorie) => m({ categorie })}
                />
                <ChampMots
                  nom="competences"
                  label={t('ed.competences')}
                  value={it.competences}
                  onChange={(competences) => m({ competences })}
                />
                <SuggestionsCompetences
                  presentes={it.competences}
                  categorie={it.categorie}
                  onAjouter={(c) => m({ competences: [...it.competences, c] })}
                />
                <AssistantCompetences
                  valeur={it.competences}
                  onAppliquer={(competences) => m({ competences })}
                />
              </>
            );
          }}
        />
      );
    case 'langues':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterLangue')}
          resume={(it) => [it.langue, it.niveau].filter(Boolean).join(' · ')}
          rendu={(it) => {
            const m = maj<'langues'>(it.id);
            return (
              <div className={grille}>
                <ChampTexte
                  nom="langue"
                  label={t('ed.langue')}
                  value={it.langue}
                  onChange={(langue) => m({ langue })}
                />
                <ChampTexte
                  nom="niveau"
                  label={t('ed.niveau')}
                  aide={t('ed.niveauAide')}
                  value={it.niveau}
                  onChange={(niveau) => m({ niveau })}
                />
              </div>
            );
          }}
        />
      );
    case 'certifications':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterCertification')}
          resume={(it) => it.nom}
          rendu={(it) => {
            const m = maj<'certifications'>(it.id);
            return (
              <div className={grille}>
                <ChampTexte
                  nom="nom"
                  label={t('ed.nomCertification')}
                  value={it.nom}
                  onChange={(nom) => m({ nom })}
                />
                <ChampTexte
                  nom="organisme"
                  label={t('ed.organisme')}
                  value={it.organisme}
                  onChange={(organisme) => m({ organisme })}
                />
                <ChampMois
                  nom="date"
                  label={t('ed.date')}
                  value={it.date}
                  onChange={(date) => m({ date })}
                />
              </div>
            );
          }}
        />
      );
    case 'projets':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterProjet')}
          resume={(it) => it.nom}
          rendu={(it) => {
            const m = maj<'projets'>(it.id);
            return (
              <>
                <div className={grille}>
                  <ChampTexte
                    nom="nom"
                    label={t('ed.nomProjet')}
                    value={it.nom}
                    onChange={(nom) => m({ nom })}
                  />
                  <ChampTexte
                    nom="lien"
                    label={t('ed.lien')}
                    type="url"
                    value={it.lien}
                    onChange={(lien) => m({ lien })}
                  />
                </div>
                {periode(it, m)}
                <ChampTexte
                  nom="description"
                  label={t('ed.description')}
                  multiligne
                  maxLength={2000}
                  value={it.description}
                  onChange={(description) => m({ description })}
                />
                <AssistantChamp
                  fonctions={TEXTE_IA}
                  valeur={it.description}
                  contexte={it.nom}
                  onAppliquer={(v) => m({ description: v as string })}
                />
                <ChampPuces
                  nom="puces"
                  label={t('ed.realisations')}
                  value={it.puces}
                  onChange={(puces) => m({ puces })}
                  banque
                />
                <AssistantChamp
                  fonctions={PUCES_IA}
                  valeur={it.puces}
                  contexte={it.nom}
                  onAppliquer={(v) => m({ puces: v as string[] })}
                />
              </>
            );
          }}
        />
      );
    case 'interets':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterInteret')}
          resume={(it) => it.libelle}
          rendu={(it) => (
            <ChampTexte
              nom="libelle"
              label={t('ed.interet')}
              value={it.libelle}
              onChange={(libelle) => maj<'interets'>(it.id)({ libelle })}
            />
          )}
        />
      );
    case 'custom':
      return (
        <ListeItems
          {...commun}
          items={section.items}
          libelleAjout={t('ed.ajouterElement')}
          resume={(it) => it.titre}
          rendu={(it) => {
            const m = maj<'custom'>(it.id);
            return (
              <>
                <div className={grille}>
                  <ChampTexte
                    nom="titre"
                    label={t('ed.intitule')}
                    value={it.titre}
                    onChange={(titre) => m({ titre })}
                  />
                  <ChampTexte
                    nom="sousTitre"
                    label={t('ed.sousTitre')}
                    value={it.sousTitre}
                    onChange={(sousTitre) => m({ sousTitre })}
                  />
                </div>
                {periode(it, m)}
                <ChampTexte
                  nom="description"
                  label={t('ed.description')}
                  multiligne
                  maxLength={2000}
                  value={it.description}
                  onChange={(description) => m({ description })}
                />
                <AssistantChamp
                  fonctions={TEXTE_IA}
                  valeur={it.description}
                  contexte={[it.titre, it.sousTitre].filter(Boolean).join(', ')}
                  onAppliquer={(v) => m({ description: v as string })}
                />
                <ChampPuces
                  nom="puces"
                  label={t('ed.puces')}
                  value={it.puces}
                  onChange={(puces) => m({ puces })}
                  banque
                />
                <AssistantChamp
                  fonctions={PUCES_IA}
                  valeur={it.puces}
                  contexte={[it.titre, it.sousTitre].filter(Boolean).join(', ')}
                  onAppliquer={(v) => m({ puces: v as string[] })}
                />
              </>
            );
          }}
        />
      );
  }
}
