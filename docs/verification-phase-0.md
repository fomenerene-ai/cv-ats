# Vérification Phase 0

## Preuves automatisées

| Critère                    | Test                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Installable                | `tests/e2e/pwa.spec.ts` : manifeste (nom, `standalone`, scope, icônes 192, 512, maskable), icône Apple, service worker actif               |
| Données après rechargement | `tests/e2e/persistance.spec.ts` : « les données survivent au rechargement »                                                                |
| Mode avion                 | `tests/e2e/persistance.spec.ts` : réseau coupé, rechargement, lecture, modification, navigation                                            |
| Export réimporté identique | `tests/unit/sauvegarde.test.ts` (égalité stricte des tables et du texte JSON) et `tests/e2e/sauvegarde.spec.ts` (parcours via l'interface) |
| CI                         | workflows `Tests` (branches) et `Déploiement GitHub Pages` (main) verts                                                                    |

Lancer : `npm test` puis `npm run test:e2e`. Les E2E tournent en 390 px (mobile) et en desktop.

## Procédure manuelle : installation Android (Chrome)

1. Ouvrir https://fomenerene-ai.github.io/cv-ats/ dans Chrome.
2. Menu ⋮ puis « Installer l'application » (ou « Ajouter à l'écran d'accueil »).
3. Lancer CV ATS depuis l'écran d'accueil : la barre d'adresse a disparu.
4. Créer un CV « Test », saisir un nom complet.
5. Activer le mode avion, fermer l'app (balayer), la rouvrir : le CV et le nom sont là.

Résultat attendu : tout fonctionne, bandeau « Hors ligne » visible.

## Procédure manuelle : installation iPhone (Safari)

1. Ouvrir l'URL dans **Safari** (pas Chrome : l'ajout à l'écran d'accueil passe par Safari).
2. Bouton Partager puis « Sur l'écran d'accueil », valider.
3. Lancer CV ATS depuis l'icône : affichage plein écran.
4. Créer un CV, saisir un nom complet, revenir à la liste.
5. Mode avion, fermer l'app depuis le sélecteur, rouvrir : données présentes.

## Procédure manuelle : sauvegarde

1. Paramètres, « Exporter en JSON » : un fichier `cv-ats-sauvegarde-AAAA-MM-JJ.json` est téléchargé.
2. Supprimer tous les CV.
3. « Importer un fichier JSON », choisir le fichier, confirmer.
4. Les CV réapparaissent à l'identique.
