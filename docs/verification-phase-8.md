# Vérification Phase 8

## Preuves automatisées

| Critère                                                   | Preuve                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm audit` : 0 faille                                    | `overrides` de `package.json` : `glob` 15.0.3 imposé sous `workbox-build` (corrige GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, et les failles de `minimatch` qu'il embarquait). `npm audit` : « found 0 vulnerabilities »                                                                                                                      |
| Le mode hors ligne fonctionne toujours                    | Liste des fichiers mis en cache par `dist/sw.js` comparée avant et après la surcharge : 63 entrées, identiques octet pour octet. `tests/e2e/pwa.spec.ts` et `tests/e2e/persistance.spec.ts` (mode avion, service worker actif) : verts                                                                                                       |
| Seuils Lighthouse mobile tenus sur l'éditeur et l'analyse | `scripts/lighthouse.mjs` importe `scripts/lighthouse-demo.json` (CV fictif des tests) par l'écran Paramètres, puis mesure sans vider le stockage. Seuils inchangés : 90 / 100 / 95. Mesures locales : accueil 100 / 100 / 100, paramètres 100 / 100 / 100, éditeur 100 / 100 / 100, analyse 98 / 100 / 100. CI : `tests.yml` et `deploy.yml` |

## Corrections trouvées par la mesure

- Accueil : la page s'affichait d'abord comme vide, puis basculait vers la liste des CV (CLS 0,17). Elle reste masquée jusqu'à la réponse de la base : CLS 0,02.
- Analyse : le score arrivait au-dessus du bloc de l'offre et le poussait (CLS 0,15). Sa place est réservée pendant le calcul : CLS 0.
- L'éditeur accepte `?onglet=analyse` dans l'adresse (`tests/e2e/analyse.spec.ts`).

## Limite

La capture sur les vrais sites (LinkedIn, Indeed, Welcome to the Jungle, APEC) n'a pas pu être vérifiée d'ici : les quatre sites bloquent les accès automatisés. Procédure manuelle : [verification-phase-6.md](verification-phase-6.md).
