# Vérification Phase 7

## Preuves automatisées

| Critère                                                                   | Test                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aucune erreur d'accessibilité grave ou critique sur les écrans principaux | `tests/e2e/axe.spec.ts` : axe-core, règles WCAG 2.1 A et AA, mobile 390 et bureau. Accueil, éditeur (contenu, mise en forme, aperçu, analyse), fenêtre de partage, import, candidatures, nouvelle candidature, fiche, statistiques, paramètres, banque, offre reçue. Mesure faite après la fin des animations. `tests/e2e/accessibilite.spec.ts` : aucun débordement horizontal à 390 px, écrans de la phase 7 compris                                           |
| Seuils Lighthouse mobile tenus en CI                                      | `npm run lighthouse` (`scripts/lighthouse.mjs`), dans `tests.yml` et `deploy.yml`. Seuils : performance 90, accessibilité 100, bonnes pratiques 95 (`scripts/lighthouse-seuils.json`). Mesuré : 97, 100, 100 sur l'accueil et les paramètres. Rapports HTML en artefact `lighthouse`                                                                                                                                                                             |
| Sauvegarde chiffrée : aller-retour exact, mauvais mot de passe sans effet | `tests/unit/chiffrement.test.ts` : aller-retour, sel et IV neufs à chaque fichier, 600 000 itérations, mauvais mot de passe et fichier modifié refusés. `tests/e2e/transfert.spec.ts` : export (partage simulé sur téléphone, téléchargement sur ordinateur), contenu illisible, mauvais mot de passe sans aucune écriture, restauration dans un navigateur neuf                                                                                                 |
| Une réalisation de la banque s'insère dans un CV                          | `tests/unit/realisations.test.ts` : texte gardé tel quel, pas de doublon, recherche sans accents, étiquettes, sauvegarde version 3, version 2 importable, migration v3 vers v4. `tests/e2e/realisations.spec.ts` : puce mise en banque, filtre, insertion dans un autre CV à l'identique, suppression de la banque sans effet sur le CV                                                                                                                          |
| La préparation d'entretien n'invente rien                                 | `tests/unit/entretien.test.tsx` : règle de vérité dans le prompt, nombre absent du CV et des notes remplacé par `[X]` dans les pistes, aucune piste sans exemple (conseil seul), PDF lisible. `tests/e2e/entretien.spec.ts` : API simulée, chiffres tirés de l'offre seule remplacés, rien d'appliqué avant validation, nom absent du message envoyé, PDF téléchargé. Sans clé : bouton grisé, zéro appel. `tests/unit/prompts.test.ts` couvre le nouveau prompt |

## Procédure manuelle : transfert téléphone vers ordinateur

1. Téléphone : Paramètres, « Transférer vers un autre appareil ». Choisir un mot de passe, le confirmer, « Créer le fichier chiffré ».
2. Dans le menu de partage : AirDrop vers le Mac, Quick Share vers le PC, ou e-mail à soi-même.
3. Ordinateur : ouvrir l'app, Paramètres, « Importer un fichier JSON », choisir le fichier reçu.
4. Saisir un mauvais mot de passe : message d'erreur, aucune donnée touchée.
5. Saisir le bon mot de passe, confirmer : CV, candidatures et banque apparaissent. La clé API n'est jamais transférée.

## Procédure manuelle : entretien

1. Avec une clé : ouvrir une candidature liée à un CV et à une offre, « Préparer l'entretien ».
2. Vérifier dans la fenêtre que chaque piste reprend un fait de votre CV. Les chiffres inconnus sont des `[X]`.
3. « Appliquer », compléter la fiche à la main, puis « Fiche de révision en PDF ».

## Captures

- `docs/captures/phase7-banque-390.png` : banque, étiquettes et filtres.
- `docs/captures/phase7-insertion-390.png` : insertion depuis l'éditeur.
- `docs/captures/phase7-transfert-390.png` : fichier de transfert chiffré.
- `docs/captures/phase7-entretien-390.png` : fiche de préparation dans la candidature.
