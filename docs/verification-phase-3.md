# Vérification Phase 3

## Preuves automatisées

| Critère                                                    | Test                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sans clé, l'app reste utilisable                           | `tests/e2e/ia-champs.spec.ts` : boutons IA grisés, explication et lien vers Paramètres. Toute la suite E2E des phases 0 à 2 tourne sans clé. `tests/e2e/ia-reglages.spec.ts` : aucun appel réseau vers l'API sans action explicite                                                                                                                                                          |
| Chaque suggestion affiche avant et après                   | `ia-champs.spec.ts` (puces, notes, rapport ATS) et `ia-cv.spec.ts` (adaptation, traduction, compétences, mots-clés) : blocs `suggestion-avant` et `suggestion-apres` visibles ; CV inchangé après « Ignorer » ; modification seulement après « Appliquer » ou « Créer »                                                                                                                     |
| Aucune sortie IA ne contient un nombre absent du CV source | `tests/unit/gardeFou.test.ts` : cas ciblés (décimales FR et EN, milliers, zéro initial, repères conservés) et propriété vérifiée sur 500 couples générés. `tests/unit/ia-global.test.ts` : adaptation (un chiffre de l'offre ne devient pas un fait du CV), traduction (chaque valeur contre son original). E2E : nombre inventé affiché `[X]` avec alerte, y compris dans le coach en flux |
| Règle de vérité dans chaque prompt                         | `tests/unit/prompts.test.ts` charge tous les modules de `src/ai/prompts` et vérifie `REGLE_VERITE` et `[X %]` dans chaque prompt système                                                                                                                                                                                                                                                    |
| Clé jamais exportée                                        | `tests/unit/sauvegarde.test.ts` et `ia-reglages.spec.ts` : la clé `secret.ia.cle` n'apparaît pas dans l'export ; un import ne la remplace pas                                                                                                                                                                                                                                               |
| En-tête navigateur                                         | `ia-reglages.spec.ts` : `anthropic-dangerous-direct-browser-access: true` présent                                                                                                                                                                                                                                                                                                           |
| Original intact                                            | `ia-global.test.ts` et `ia-cv.spec.ts` : adaptation et traduction créent un nouveau CV, l'original est relu inchangé                                                                                                                                                                                                                                                                        |

La CI n'appelle jamais l'API : toutes les requêtes vers `api.anthropic.com` sont simulées par
`page.route`, flux SSE compris. Essai réel facultatif, en local : `ANTHROPIC_API_KEY=… npm run test:ia-reel`.

## Procédure manuelle sur téléphone

1. Paramètres, « Clé API Anthropic » : coller la clé, « Enregistrer », puis « Tester la connexion ».
2. Ouvrir un CV, une expérience, « Assistant IA », « Verbes d'action » : comparer avant et après, « Appliquer ».
3. Onglet Analyse, coller une offre, « Adapter le CV à cette offre » : décocher un bloc, « Créer la version adaptée ».
4. En haut de l'éditeur, « Traduire en anglais » : un CV `(EN)` apparaît dans la liste, l'original reste.
5. Paramètres : le compteur affiche appels, tokens et coût estimé par fonction.

## Captures

- `docs/captures/phase3-parametres-390.png` : réglages IA, clé masquée.
- `docs/captures/phase3-menu-390.png` : menu de l'assistant sur une liste de puces.
- `docs/captures/phase3-suggestion-390.png` : avant et après, `[X]` surligné, alerte sur le chiffre retiré.
