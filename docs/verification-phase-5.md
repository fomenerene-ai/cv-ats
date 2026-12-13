# Vérification Phase 5

## Preuves automatisées

| Critère                                                         | Test                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Candidature créée en moins d'une minute depuis une offre collée | `tests/e2e/candidatures.spec.ts` : chronomètre du clic sur « Candidatures » jusqu'à la fiche créée (moins de 60 s exigé, environ 2 s mesuré, mobile 390 et bureau). Poste, entreprise et lien préremplis depuis l'offre. `tests/unit/candidatures.test.ts` : préremplissage FR et EN                                                        |
| Chaque fiche retrouve le PDF exact envoyé                       | `tests/unit/candidatures.test.ts` : octets stockés identiques, copie figée du CV inchangée après modification du CV, PDF d'origine conservé si la candidature repasse à « Envoyée », aller-retour base64 dans la sauvegarde. `tests/e2e/candidatures.spec.ts` : PDF téléchargé avant et après modification du CV, identique octet par octet |
| Les relances s'importent dans un agenda via .ics                | `tests/unit/rappels.test.ts` : fichier relu par ical.js (journée entière, rappel à 9 h, UID stable, texte échappé, lignes pliées à 75 octets). `tests/e2e/relances.spec.ts` : fichier téléchargé depuis la fiche puis relu. Import dans Google Agenda et Apple Calendrier : procédure manuelle ci-dessous                                   |
| Tableau de suivi                                                | `tests/e2e/tableau.spec.ts` : onglets et menu de statut sur téléphone, glisser-déposer à la souris et au clavier sur grand écran, recherche                                                                                                                                                                                                 |
| IA : rien d'inventé, rien d'appliqué d'office                   | `tests/e2e/candidatures-ia.spec.ts` : API simulée ; nombre absent du CV remplacé par `[X]` avec alerte ; champ inchangé avant « Appliquer » ; nom absent du message envoyé ; règle de vérité dans le prompt. Sans clé : boutons grisés, zéro appel. `tests/unit/prompts.test.ts` couvre les trois nouveaux prompts                          |
| Lettre au style du CV                                           | `tests/unit/lettre.test.tsx` : PDF d'une page et DOCX, texte relu identique au contenu attendu                                                                                                                                                                                                                                              |
| Migration sans perte                                            | `tests/unit/candidatures.test.ts` : base v2 ouverte en v3, candidature conservée et complétée. Sauvegarde version 1 importable                                                                                                                                                                                                              |
| Statistiques                                                    | `tests/unit/rappels.test.ts` : taux de réponse, délai moyen, volume par semaine, taux d'entretien par CV, aucun taux affiché sans données                                                                                                                                                                                                   |

## Procédure manuelle : .ics dans un agenda

1. Ouvrir une candidature envoyée, « Ajouter la relance à mon agenda (.ics) ».
2. iPhone : le fichier s'ouvre dans Calendrier, « Tout ajouter ». Vérifier la date et le rappel à 9 h.
3. Google Agenda (ordinateur) : Paramètres, « Importer et exporter », choisir le fichier. Vérifier l'événement sur la journée.
4. Réimporter le même fichier : l'événement est mis à jour, pas dupliqué (UID stable ; Google Agenda peut ignorer la mise à jour d'un événement déjà importé).

## Procédure manuelle sur téléphone

1. « Candidatures », « Nouvelle candidature » : coller une offre, vérifier poste et entreprise, « Créer la candidature ».
2. « Marquer comme envoyée », confirmer : « Télécharger le PDF envoyé » rend le CV du jour.
3. Avec une clé : « Rédiger la lettre », comparer avant et après, « Appliquer », puis « Lettre en PDF ».
4. Changer la date de relance à hier, rouvrir l'app : le bandeau « 1 relance à faire » apparaît.
5. « Statistiques » : envois, taux de réponse, délai, taux d'entretien par CV.

## Captures

- `docs/captures/phase5-fiche-390.png` : fiche envoyée, PDF figé, export .ics.
- `docs/captures/phase5-tableau-390.png` : onglets par statut et cartes.
- `docs/captures/phase5-statistiques-390.png` : tuiles, volume hebdomadaire, taux par CV.
