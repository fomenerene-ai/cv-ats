# Vérification Phase 9

## Preuves automatisées

| Critère                                              | Preuve                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chaque fichier de l'archive va dans la bonne section | `tests/unit/linkedin.test.ts` : profil, postes (puces, poste en cours, guillemets), formation, compétences, langues, certifications, projets ; dates « Mar 2021 », « 2015-09-01 », « janv. 2020 » ; archive en sous-dossier, en-têtes en minuscules ; CV final validé par Zod |
| Messages et relations jamais ouverts                 | Même fichier : `messages.csv` et `Connections.csv` absents des fichiers lus                                                                                                                                                                                                   |
| Erreurs sans création de CV                          | Même fichier : archive sans profil ni postes, fichier non ZIP, archive de plus de 50 Mo. `tests/e2e/import.spec.ts` : message affiché, aucune section                                                                                                                         |
| Import ZIP à 390 px, sans IA                         | `tests/e2e/import.spec.ts` (mobile 390 et grand écran) : vérification, section exclue, CV créé et ouvert, 0 appel à l'API                                                                                                                                                     |
| Diagnostic de capture                                | `tests/unit/diagnostic.test.ts` : source par champ, sélecteurs trouvés, types JSON-LD sans valeurs, lignes courtes, offre longue jamais recopiée, paramètres d'adresse retirés, aller-retour par les deux liens                                                               |
| Favori : diagnostic joint ou seul                    | `tests/e2e/capture-offre.spec.ts` : diagnostic copié depuis « Offre reçue » ; page sans offre, confirmation puis écran « Diagnostic de capture »                                                                                                                              |
| Accessibilité                                        | `tests/e2e/axe.spec.ts` : import LinkedIn, offre reçue avec diagnostic, écran de diagnostic. `tests/e2e/accessibilite.spec.ts` : pas de débordement à 390 px                                                                                                                  |
| Dépendances                                          | fflate ^0.8.4 ajouté (déjà présent dans le bundle par d'autres librairies). `npm audit` : 0 faille                                                                                                                                                                            |

## Procédure manuelle : vraie archive LinkedIn

1. LinkedIn, Préférences, Confidentialité des données, « Obtenir une copie de vos données ». Choisir l'archive complète. Attendre l'email.
2. CV ATS, Importer un CV, choisir le `.zip`.
3. Vérifier chaque section, ouvrir « Fichiers lus dans l'archive ».
4. Créer le CV, contrôler dans l'éditeur. Signaler tout champ vide ou mal placé : les noms de colonnes ne sont pas documentés par LinkedIn.

## Procédure manuelle : extension

1. Installer l'extension (voir [verification-phase-6.md](verification-phase-6.md)).
2. Sur une annonce, cliquer l'icône : bouton « Copier le diagnostic de capture » sous le formulaire.
3. Sur une page sans offre : message d'erreur, et le bouton reste proposé.

## Suite : phase 9 bis

Pour LinkedIn, Indeed, Welcome to the Jungle et APEC : capturer une annonce, noter les champs faux ou vides, copier le diagnostic. Avec ces éléments, chaque site reçoit un correctif et un test.

## Captures

- `docs/captures/phase9-linkedin-390.png` : import de l'archive, avant vérification.
- `docs/captures/phase9-diagnostic-390.png` : diagnostic sous l'offre reçue.
