# Vérification Phase 6

## Preuves automatisées

| Critère                                       | Test                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offre capturée complète en un clic            | `tests/unit/extraire.test.ts` : intitulé, entreprise, lieu, description et URL lus sur six pages de test. `tests/e2e/capture-offre.spec.ts` : le favori exécuté sur une annonce Indeed ouvre l'app, qui affiche l'offre ; « Créer la candidature » arrive prérempli ; « Analyser » lie l'offre au CV et ouvre l'analyse (mobile 390 et bureau)                      |
| Capture sur au moins trois sites d'emploi     | `tests/unit/extraire.test.ts` : LinkedIn (page publique avec données structurées, page connectée sans), Indeed, Welcome to the Jungle, APEC, plus un site inconnu (bloc principal) et la sélection manuelle prioritaire. Les vrais sites changent sans prévenir : procédure manuelle ci-dessous                                                                     |
| Aucune donnée envoyée ailleurs que vers l'app | `extension/public/manifest.json` : permissions `activeTab` et `scripting` seulement, aucun accès réseau. `tests/e2e/capture-offre.spec.ts` : aucune requête partie de l'annonce pendant la capture, seule sortie : l'adresse de l'app. `tests/e2e/extension.spec.ts` : extension chargée dans Chromium, aucune requête hors de l'extension, page illisible signalée |
| Lien d'offre sûr                              | `tests/unit/importOffre.test.ts` : aller-retour exact avec l'encodeur de l'extension ; liens abîmés, version inconnue, champs trop longs, description vide, lien `javascript:` refusés. `tests/e2e/capture-offre.spec.ts` : rien n'est enregistré avant une action ; lien abîmé : message clair                                                                     |
| Favori présenté dans l'app                    | `tests/e2e/capture-offre.spec.ts` : bouton glissable `javascript:` et copie du code identique                                                                                                                                                                                                                                                                       |

## Installer l'extension (ordinateur, Chrome ou Edge)

1. GitHub, onglet Actions, dernier run « Tests » réussi : télécharger l'artefact `cv-ats-extension` et le décompresser.
2. Ouvrir `chrome://extensions` (ou `edge://extensions`), activer « Mode développeur ».
3. « Charger l'extension non empaquetée », choisir le dossier décompressé (celui qui contient `manifest.json`).
4. Épingler l'icône CV ATS dans la barre d'outils.

En local : `npm run build:extension`, puis charger `extension/dist`.

## Procédure manuelle : quatre vrais sites

Pour chaque site, ouvrir une annonce, cliquer l'icône CV ATS, vérifier les champs, « Envoyer à CV ATS ».

| Site                  | À vérifier                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------- |
| LinkedIn (connecté)   | Intitulé, entreprise, lieu ; description complète (déplier « Voir plus » avant si besoin) |
| Indeed                | Intitulé sans « - job post », entreprise, lieu, description                               |
| Welcome to the Jungle | Intitulé, entreprise, lieu, description                                                   |
| APEC                  | Intitulé, entreprise, lieu, description                                                   |

Si un champ manque : le compléter dans la fenêtre avant d'envoyer, ou sélectionner le texte de l'offre puis recliquer. Noter le site et le champ pour corriger les sélecteurs.

## Procédure manuelle : favori sur téléphone

1. App installée, Paramètres, « Copier le code du favori ».
2. iPhone (Safari) : Partager, « Ajouter un signet » sur n'importe quelle page. Puis Signets, Modifier ce signet : nom « Envoyer à CV ATS », coller le code à la place de l'adresse.
3. Android (Chrome) : étoile du menu ⋮ sur n'importe quelle page, Modifier : même nom, coller le code dans l'URL.
4. Ouvrir une annonce Indeed ou Welcome to the Jungle dans le navigateur. iPhone : Signets, « Envoyer à CV ATS ». Android : taper « Envoyer à CV ATS » dans la barre d'adresse, choisir le favori.
5. L'app s'ouvre sur « Offre reçue » : vérifier les champs, « Créer la candidature ».

Les applications LinkedIn et Indeed ne lancent pas de favori : ouvrir l'annonce dans le navigateur (« Ouvrir dans le navigateur »).

## Captures

- `docs/captures/phase6-arrivee-390.png` : offre reçue, choix du CV, deux actions.
- `docs/captures/phase6-favori-390.png` : présentation du favori dans les paramètres.
