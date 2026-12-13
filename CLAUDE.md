# CLAUDE.md : CV ATS

## Mission

PWA personnelle, gratuite, sans compte ni serveur, pour créer et maintenir des CV FR et EN optimisés pour les ATS.
Export PDF lisible par les ATS, score de compatibilité avec une offre, aide à la rédaction par l'API Claude sans invention.
Suivi des candidatures. Feuille de route complète : `docs/roadmap.md`.

## Stack

- React, Vite, TypeScript strict, Tailwind CSS, Zustand, Zod, i18next (react-i18next).
- PWA : vite-plugin-pwa (Workbox). Routage : HashRouter (react-router).
- Stockage : IndexedDB via Dexie. Aucune base distante.
- PDF : @react-pdf/renderer (polices libres embarquées). Lecture PDF : pdfjs-dist. Word : mammoth (import), docx (export).
- Glisser-déposer : dnd-kit.
- IA : appels navigateur directs à l'API Anthropic, clé locale, en-tête `anthropic-dangerous-direct-browser-access: true`.
- Tests : Vitest (unitaires), Playwright (parcours, viewport 390 px).
- Hébergement : GitHub Pages, déploiement GitHub Actions à chaque push sur `main`. Vite `base: '/cv-ats/'`.
- Node 22. TypeScript 6.0.x (TS 7 pas encore supporté par typescript-eslint).
- Polices PDF : Source Serif 4 (classique), Source Sans 3 (moderne), Carlito (compact).

## Structure des dossiers

```
.github/workflows/   tests.yml (branches, PR, artefact cv-ats-extension), deploy.yml (main → Pages)
extension/           Manifest V3 (Chrome, Edge) : src/extraire.ts (JSON-LD, sélecteurs par site, sélection,
                     bloc principal), format.ts (lien #/import-offre/), capture.ts, popup.ts, favori.ts
                     (bookmarklet → public/favori.js) ; public/ (manifest, popup) ; dist/ construit, ignoré
docs/                roadmap, modèle de données, vérifications manuelles par phase
public/              favicon, icons/, fonts/ (TTF libres réduits aux alphabets latins + licences OFL)
scripts/             make-icons.mjs, polices.sh (télécharge et réduit les polices), build-extension.mjs,
                     lighthouse.mjs + lighthouse-seuils.json + lighthouse-demo.json (CV fictif importé
                     avant la mesure ; npm run lighthouse, après un build)
src/
  main.tsx           initialise i18n puis monte l'app
  app/               App (HashRouter, éditeur chargé à la demande), Layout, ecrans/, composants/
  features/
    editeur/         EcranEditeur, PanneauSections (dnd-kit), PanneauFormat, formulaires/, champs/,
                     operations.ts (fonctions pures sur le CV, testées)
    pdf/             contenu.ts (ordre de lecture), DocumentCv.tsx (rendu react-pdf), polices, dates,
                     reglages.ts (ajustement une page), generer.tsx, travailleur.ts (Web Worker),
                     client.ts (worker ou repli), pdfjs.ts, exporter.ts, nomFichier.ts
    apercu/          usePdf (recalcul différé), Apercu (canvas pdfjs)
    competences/     suggestions par métier (préselection d'après un groupe issu d'un modèle)
    import/          EcranImport, lecture.ts (PDF via pdfjs, DOCX via mammoth), local.ts
                     (structuration sans IA), verifier.ts (valeurs absentes de la source retirées),
                     brut.ts (CvBrut → Cv), dates.ts
    export/          docx.ts (même contenu que le PDF), texte.ts (TXT), AutresExports,
                     lettre.ts, DocumentLettre + lettrePdf.tsx, lettreDocx.ts (lettre au style du CV)
    candidatures/    EcranCandidatures (colonnes dnd-kit, onglets mobiles), NouvelleCandidature,
                     EcranCandidature (fiche), changerStatut (fige le PDF à l'envoi), devinerOffre,
                     AssistantCandidature (lettre, email), rappels, ics, statistiques, BandeauRelances
    partage/         lien.ts (lz-string, #/view/<données>, revalidé par Zod), PartageCv, CodeQr
                     (uqr, seuil QR_MAX), EcranPartage (page publique, hors Layout, rien enregistré)
    realisations/    EcranRealisations (banque), InsertionBanque (fenêtre de l'éditeur, filtres)
    transfert/       ExportChiffre (fichier de transfert chiffré, partage sur téléphone)
    importOffre/     format.ts (décodeur Zod du lien d'offre), EcranImportOffre (rien enregistré avant
                     une action), SectionFavori (paramètres)
    ats/             analyse sans IA : extraction.ts (lecture du PDF), offre.ts (mots-clés),
                     correspondance.ts, controles/ (structure, qualite, completude), score.ts,
                     profils.ts (Workday, Taleo, Greenhouse, sources citées), analyser.ts (entrée
                     unique, pure, déterministe), config.ts (pondérations et seuils),
                     dictionnaires/ (titres, verbes d'action, mots vides d'offre), ui/
  data/competences/  bibliothèque JSON FR et EN
  data/modeles.ts    modèles par secteur : ordre, groupes vides, pistes
  schema/            schémas Zod et types inférés : source de vérité
  db/                Dexie (db.ts, v3), cvs, parametres, sauvegarde (export/import, base64), persistance,
                     candidatures (création, envoi, suppression), chiffrement.ts (AES-GCM, PBKDF2),
                     realisations.ts (banque : ajout sans doublon, filtres)
  store/             Zustand : cvStore (CV actif, sauvegarde auto 500 ms), navigationStore
                     (champ demandé par le rapport ATS)
  ai/                client.ts (SDK navigateur, erreurs typées, flux), gardeFou.ts ([X] pour tout
                     nombre absent de la source), texteCv.ts (CV minimal envoyé : ni nom, ni contact),
                     prompts/ (commun.ts : REGLE_VERITE, definir() ; champ.ts, cv.ts, coach.ts, import.ts,
                     candidature.ts : lettre, email, LinkedIn)
  features/ia/       BoutonIa (grisé sans clé), Dialogue, PanneauSuggestion et RevueBlocs (avant/après),
                     AssistantChamp, PropositionConstat, AdaptationOffre, TraductionCv, MotsClesIa,
                     AssistantCompetences, Coach
  store/iaStore.ts   clé, modèles, compteur de tokens, consentement
  i18n/              index.ts, fr.json, en.json
tests/
  fixtures/          CV complets FR et EN ; offres/ (pages d'annonce des quatre sites)
  unit/              Vitest (jsdom + fake-indexeddb ; tests PDF en environnement node)
  e2e/               Playwright (projets mobile-390 et desktop, locale fr-FR)
  reel/              prompts contre la vraie API (npm run test:ia-reel), jamais en CI
```

## Conventions de code

- Domaine en français (noms de fichiers, fonctions, clés i18n), comme le modèle de données.
- Toute écriture d'un CV passe par `enregistrerCv` (validation Zod).
- Tout texte d'interface passe par i18next ; `fr.json` et `en.json` gardent les mêmes clés (test).
- Pas de tiret cadratin ni demi-cadratin dans les textes (test).
- PDF : tout texte passe par `preparerContenu` (ordre de lecture). `DocumentCv` met en forme sans ajouter ni retirer de texte. Pas de `textTransform`, pas de `letterSpacing`, pas d'élément `fixed` : ils dégradent l'extraction.
- Toute modification du rendu PDF doit garder `tests/unit/pdf.test.tsx` vert.

## Commandes

| But                    | Commande                              |
| ---------------------- | ------------------------------------- |
| Développement          | `npm run dev`                         |
| Tests unitaires        | `npm test`                            |
| Tests E2E              | `npm run test:e2e`                    |
| Lint et format         | `npm run lint`, `npm run format`      |
| Build                  | `npm run build`                       |
| Extension seule        | `npm run build:extension`             |
| Lighthouse mobile      | `npm run build && npm run lighthouse` |
| Prévisualiser le build | `npm run preview`                     |
| Déployer               | push sur `main` (GitHub Actions)      |

## Principes produit non négociables

1. Source unique de vérité : le CV est un objet JSON validé par Zod. Éditeur, aperçu, analyse ATS et exports lisent ce même objet.
2. Le PDF exporté est la référence : l'analyse ATS lit le texte extrait du PDF, pas l'écran.
3. Modèles de CV conformes ATS : une colonne, lecture linéaire ; ni tableau, ni zone de texte, ni icône porteuse d'information ; rien dans en-têtes et pieds de page ; titres standards FR (Expérience professionnelle, Formation, Compétences, Langues, Certifications) et EN (Experience, Education, Skills, Languages, Certifications) ; un seul format de date ; corps 10 à 12 pt, jamais sous 10 pt ; photo optionnelle, désactivée par défaut en format anglo-saxon.
4. L'IA propose, l'utilisateur valide : avant et après visibles, rien d'automatique.
5. L'IA n'invente rien : ni expérience, ni chiffre, ni diplôme, ni compétence. Chiffre manquant : repère `[X %]`. Règle présente dans chaque prompt système.
6. L'app reste entièrement utilisable sans clé API : fonctions IA grisées avec explication.
7. Aucune donnée ne quitte l'appareil, hors appels IA déclenchés explicitement.
8. Aucune clé API dans le code, les tests ou le dépôt.

## Protocole de travail

1. Une seule phase à la fois. Jamais la suivante sans accord écrit du product owner.
2. Début de phase : plan détaillé (fichiers, composants, tests, risques). Aucun code avant validation.
3. Une branche par phase (`phase-0-fondations`, `phase-1-editeur`...), commits atomiques Conventional Commits, pull request en fin de phase.
4. Chaque critère de sortie : test automatisé ou procédure manuelle écrite dans `docs/`.
5. Modifier uniquement les fichiers nécessaires. Pas de refactor non demandé.
6. Info manquante bloquante : une seule question précise. Sinon, hypothèse écrite dans le rapport.
7. Exigence impossible ou risquée : le dire avant de coder, proposer une alternative.
8. Mobile d'abord : chaque écran testé en viewport 390 px.
9. Accessibilité de base : labels, contrastes, navigation clavier.
10. Avant d'installer une librairie : vérifier dernière version stable et compatibilité.

## Rapport de fin de phase (format imposé)

Ce qui est livré ; critères de sortie avec preuve ; hypothèses ; dette technique et limites ; test sur téléphone en 5 étapes maximum ; proposition pour la phase suivante.

## État

- Phase 0 : livrée, fusionnée, déployée.
- Phase 1 : validée (PR #2).
- Phases 2 et 3 : fusionnées, déployées.
- Phase 4 : fusionnée, déployée.
- Phase 5 : fusionnée, déployée.
- Phase 6 : fusionnée, déployée.
- Phase 7 : fusionnée, déployée.
- Phase 8 : fusionnée, déployée.
- Phase 9 : livrée sur `phase-9-linkedin-capture`, en attente de validation. Lot B2 (correctifs de capture
  sur les vrais sites) en phase 9 bis, après le test de l'utilisateur et ses diagnostics.

Conventions Phase 9 :

- Import LinkedIn : `src/features/import/linkedin.ts`. Seuls les CSV du profil sont décompressés (liste
  `FICHIERS`) ; messages et relations jamais. Colonnes lues sans casse, colonne absente = champ vide.
  Archives de test générées par `tests/fixtures/linkedin.ts`, données fictives uniquement.
- Diagnostic de capture : `extension/src/diagnostic.ts`. Jamais l'offre complète (80 caractères par champ),
  jamais les paramètres de l'adresse. Il ne part que dans le lien vers l'app ; l'utilisateur choisit de le copier.
- Lien d'offre : 7e élément facultatif (diagnostic) ajouté sans changer `VERSION_FORMAT` : les anciens liens
  restent lisibles. Un changement non rétrocompatible impose toujours d'incrémenter la version.

Conventions Phase 8 :

- `overrides` de `package.json` : `glob` imposé sous `workbox-build`. À retirer quand `workbox-build` dépendra
  d'une version corrigée ; vérifier alors `npm audit` et la liste des fichiers mis en cache.
- Écran qui charge des données de façon asynchrone : réserver sa place ou le masquer jusqu'à la réponse
  (Lighthouse mesure le décalage de mise en page).
- `scripts/lighthouse-demo.json` : données fictives uniquement.

Conventions Phase 7 :

- Tout nouvel écran entre dans `tests/e2e/axe.spec.ts` et `tests/e2e/accessibilite.spec.ts`.
  Lighthouse : ne jamais baisser un seuil pour passer la CI ; corriger la cause.
- Le fichier de transfert chiffré n'est jamais déchiffré sans mot de passe ; le mot de passe n'est jamais stocké.
  Changer l'algorithme impose un nouveau `chiffre` dans l'enveloppe et garde l'ancien lisible.
- La banque ne réécrit jamais un texte : insertion à l'identique.
- Préparation d'entretien : garde-fou appliqué aux pistes et conseils (source = CV + notes) ;
  questions et attentes peuvent citer l'offre.

Conventions Phase 6 :

- L'extension ne demande que `activeTab` et `scripting` ; aucun appel réseau. Seule sortie : le lien vers l'app.
- Format du lien d'offre : `extension/src/format.ts` encode, `src/features/importOffre/format.ts` décode.
  Le changer impose d'incrémenter `VERSION_FORMAT` des deux côtés.
- Un site qui change de mise en page : ajuster `SITES` dans `extraire.ts` et la page de test associée.

Conventions Phase 5 :

- Le premier passage à « Envoyée » passe par `changerStatut` : PDF et copie du CV figés dans la même
  transaction ; jamais remplacés ensuite.
- Un champ ajouté à un schéma stocké reçoit une valeur par défaut Zod et, si besoin, une migration Dexie.
  Toute évolution de la sauvegarde incrémente `VERSION_SCHEMA` et garde les anciennes versions importables.
- Garde-fou des sorties IA de candidature : source = CV + notes, jamais l'offre.

Conventions Phase 4 :

- Tout export (PDF, DOCX, TXT, page publique) part de `preparerContenu(cv)` : même texte, même ordre.
- Un import IA passe `verifierPresence` : toute valeur absente du fichier source est retirée et signalée.
- Le lien de partage n'emporte jamais la photo ; `decoder` renvoie `null` sur toute donnée invalide.
  Changer le format compact de `lien.ts` impose d'incrémenter sa version.
- Un modèle de secteur ne pose que de la structure : aucun texte, aucune compétence cochée d'office.

Conventions Phase 3 :

- Tout prompt se construit avec `definir()` (ou inclut `REGLE_VERITE`) ; `tests/unit/prompts.test.ts`
  charge tous les modules de `src/ai/prompts` et le vérifie. Modifier un prompt incrémente sa `version`.
- Toute sortie IA passe `protegerNombres` (source = CV, plus notes ou messages de l'utilisateur ;
  jamais l'offre) avant affichage. Modification globale : copie du CV, original intact.
- Tests : API simulée par `page.route('https://api.anthropic.com/**')` (`tests/e2e/outilsIa.ts`).
  La CI n'appelle jamais l'API. Aucune clé dans le dépôt.

Conventions Phase 2 : tout champ de l'éditeur porte l'identifiant `idChamp(cible)`
(`src/features/ats/types.ts`) ; un nouveau champ doit recevoir sa prop `nom`. Les seuils
d'analyse se changent dans `src/features/ats/config.ts`, jamais dans les contrôles.
