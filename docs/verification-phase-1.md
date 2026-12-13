# Vérification Phase 1

## Preuves automatisées

| Critère                                           | Test                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CV complet créé et exporté depuis un téléphone    | `tests/e2e/editeur.spec.ts` : viewport 390 px, tactile. Coordonnées, profil, expérience (dates, poste actuel, puces), formation, compétences (saisie et suggestion par métier), langues, section personnalisée, section masquée, réordonnancement par flèche et au clavier, aperçu, export, puis lecture du PDF téléchargé avec pdfjs |
| Texte extrait dans l'ordre exact, accents compris | `tests/unit/pdf.test.tsx` : 3 modèles × FR et EN, texte extrait identique au contenu attendu (é, è, ç, œ, Œ, €, « », −)                                                                                                                                                                                                               |
| Aucun tableau, image ou colonne (hors photo)      | `tests/unit/pdf.test.tsx` : aucune image ; chaque fragment de texte est sous le précédent (lecture linéaire, une colonne) ; aucun texte dans les marges haute et basse ; photo : une seule image, en convention FR uniquement                                                                                                         |
| Corps de texte ≥ 10 pt                            | `tests/unit/pdf.test.tsx` : taille de chaque fragment extrait                                                                                                                                                                                                                                                                         |
| Un seul format de date                            | `tests/unit/pdf.test.tsx` et `tests/unit/dates.test.ts`                                                                                                                                                                                                                                                                               |
| Ajustement sur une page                           | `tests/unit/pdf.test.tsx` (resserrage réussi, dépassement signalé à 10 pt) ; `tests/unit/dates.test.ts` (ordre espacement, interligne, police) ; `tests/e2e/editeur.spec.ts` (alerte « Coupez environ N lignes »)                                                                                                                     |
| Mobile 390 px                                     | `tests/e2e/accessibilite.spec.ts` : aucun débordement horizontal, éditeur compris                                                                                                                                                                                                                                                     |
| Hors ligne                                        | `tests/e2e/persistance.spec.ts` : aperçu PDF généré en mode avion                                                                                                                                                                                                                                                                     |

Mesure indicative : aperçu recalculé en 0,9 s après une modification, processeur ralenti 4 fois (dont 400 ms d'attente volontaire après la dernière frappe).

## Procédure manuelle : CV complet sur téléphone

1. Ouvrir l'app installée, créer « CV test ».
2. Remplir coordonnées et au moins une expérience avec deux puces.
3. Ouvrir « Compétences », choisir le métier « Contrôle de gestion », toucher deux suggestions.
4. Déplacer une section par appui long sur la poignée ⠿, puis avec les flèches.
5. Onglet Aperçu : la page s'affiche. Toucher « Exporter en PDF » : le menu de partage s'ouvre (iPhone) ou le fichier se télécharge (Android).
6. Ouvrir le PDF, sélectionner tout le texte, le coller dans une note : l'ordre et les accents sont intacts.
