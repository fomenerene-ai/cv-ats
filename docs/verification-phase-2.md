# Vérification Phase 2

## Preuves automatisées

| Critère                          | Test                                                                                                                                                                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recalcul en moins d'une seconde  | `tests/e2e/analyse.spec.ts` : titre de section modifié, le constat apparaît dans le rapport. Mesures locales : 0,35 à 0,9 s (300 ms d'attente après la frappe, génération du PDF, lecture, analyse)                                                                                                                 |
| Score identique sur dix analyses | `tests/unit/ats-moteur.test.tsx` : dix analyses du même PDF et de la même offre, résultat JSON identique ; PDF régénéré : même résultat                                                                                                                                                                             |
| Chaque point mène à son champ    | Vitest : chaque cible désigne un champ qui existe dans le CV, identifiants uniques. Playwright, mobile et ordinateur : clic sur chaque point, le champ reçoit le focus et est visible. Le CV de test couvre coordonnée, mise en forme, titre de section, bouton Ajouter, champ d'élément, puce, date et compétences |
| Lecture ATS du PDF exporté       | `tests/unit/ats-moteur.test.tsx` : PDF piégés (deux colonnes, en-tête et pied répétés, image, police de 8 pt, PDF image sans texte, dates mélangées), chacun détecté                                                                                                                                                |
| Mots-clés de l'offre             | mots vides FR et EN, formules d'offre, verbes à « vous » écartés ; expressions retenues (« reporting mensuel », « tableaux de bord ») ; accents, casse et pluriels ignorés ; crédit partiel ; sur-optimisation                                                                                                      |
| Score pondéré                    | pondérations 40/30/20/10, renormalisées sans offre ; pénalités 40/15/5 ; plancher 0                                                                                                                                                                                                                                 |
| Profils ATS                      | règle Taleo sur le format de date ; sources Greenhouse officielles, Taleo tierces                                                                                                                                                                                                                                   |
| Mobile 390 px                    | `tests/e2e/accessibilite.spec.ts` : onglet Analyse sans débordement, blocs dépliés                                                                                                                                                                                                                                  |

## Sources des profils ATS

| ATS          | Source                                                                                                                                                                                                                                                                               | Nature                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| Greenhouse   | [Unsuccessful resume parse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse), [Why didn't the candidate's resume import correctly](https://support.greenhouse.io/hc/en-us/articles/200721684-Why-didn-t-the-candidate-s-resume-import-correctly) | Officielle                                          |
| Workday      | [Concept: Resume Parsing](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html), mise à jour du 23/06/2023                                                                                 | Officielle                                          |
| Oracle Taleo | [Taleo resume format guide](https://resumeoptimizerpro.com/blog/taleo-resume-format-guide), publié le 08/04/2026                                                                                                                                                                     | Tierce : Oracle ne publie rien sur l'analyse des CV |

Toutes les pages ont été relues avant intégration. L'écran présente les profils comme une estimation.

## Procédure manuelle sur téléphone

1. Ouvrir un CV rempli, onglet Analyse : le score et les points à corriger s'affichent.
2. Coller une offre dans « Offre d'emploi » : mots-clés présents et absents apparaissent.
3. Toucher « Corriger » sur un point : l'onglet Contenu s'ouvre, le curseur est dans le champ.
4. Corriger, toucher « Retour au rapport » : le point a disparu.
5. Déplier « Ce que lit l'ATS » : le texte brut suit l'ordre du CV.

## Captures

- `docs/captures/phase2-analyse-390.png` : onglet Analyse à 390 px.
- `docs/captures/phase2-navigation-390.png` : après « Corriger », champ ciblé et bouton de retour.
