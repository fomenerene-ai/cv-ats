# Vérification Phase 4

## Preuves automatisées

| Critère                                                                | Test                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Un CV PDF existant s'importe avec au moins 90 % des champs bien placés | `tests/unit/import.test.tsx` : PDF exportés par l'app (FR et EN, 51 champs chacun) relus puis structurés sans IA, 100 % des champs au bon endroit ; texte façon Word (36 champs), 100 %. DOCX exporté puis réimporté (`tests/unit/export.test.ts`) : au moins 90 %. `tests/e2e/import.spec.ts` : import Word et PDF de bout en bout, zéro appel réseau sans IA ; PDF scanné refusé avec un message ; structuration IA simulée, valeur absente du fichier signalée |
| Le DOCX s'ouvre dans Word et Google Docs sans perte                    | `tests/unit/export.test.ts` : texte relu par mammoth identique au texte de référence du PDF ; `document.xml` sans tableau, zone de texte, image, en-tête ni pied de page ; titres `Heading1`, puces natives ; conversion LibreOffice identique (ignorée si absent). Ouverture dans Word et Google Docs : procédure manuelle ci-dessous                                                                                                                            |
| Le lien s'ouvre sur un autre téléphone sans installation               | `tests/e2e/partage.spec.ts` : lien ouvert dans un navigateur vierge (mobile 390 et bureau), CV lisible, coordonnée décochée absente, PDF téléchargeable, aucun CV enregistré, aucune requête externe. Lien abîmé : message clair. `tests/unit/partage.test.ts` : aller-retour exact, photo exclue, sections masquées exclues, lien forgé refusé                                                                                                                   |
| Modèles par secteur, rien d'inventé                                    | `tests/unit/modeles.test.ts` : chaque modèle FR et EN donne un CV valide, dans l'ordre prévu, groupes de compétences vides, aucun texte dans le PDF. `tests/e2e/modeles.spec.ts` : pistes affichées, métier préselectionné, compétence ajoutée seulement après appui                                                                                                                                                                                              |

## Procédure manuelle : DOCX dans Word et Google Docs

1. Ouvrir un CV complet, « Autres formats », « Word (.docx) ».
2. Word (bureau ou mobile) : ouvrir le fichier. Vérifier nom, titre, coordonnées, chaque section, puces, dates. Le volet de navigation liste les titres de sections.
3. Google Docs : déposer le fichier dans Drive, « Ouvrir avec Google Docs ». Même vérification ; le plan du document liste les sections.
4. Comparer avec le PDF : mêmes textes, même ordre.

## Procédure manuelle sur téléphone

1. Accueil, « Importer un CV (PDF ou Word) » : choisir un CV, vérifier coordonnées et sections, « Créer le CV ».
2. Éditeur, « Autres formats » : télécharger Word puis Texte brut.
3. Éditeur, « Partager » : décocher le téléphone, « Copier le lien ».
4. Envoyer le lien par message, l'ouvrir sur un autre téléphone : le CV s'affiche, sans le téléphone.
5. Accueil : modèle « Audit », lire les pistes, « Créer » ; dans Compétences, les groupes sont vides et les suggestions d'audit proposées.

## Limites mesurées

QR code : affiché jusqu'à 1 500 caractères de lien. Mesure faite avec le détecteur OpenCV 4.12 sur des
QR codes de version 20 à 35 (correction L), avec flou et bruit : la lecture devient irrégulière au-delà de
la version 28 (environ 1 500 caractères). Un CV d'une page donne un lien de 1 100 à 1 700 caractères :
au-delà du seuil, la fenêtre explique pourquoi et propose le lien.

## Captures

- `docs/captures/phase4-modele-390.png` : choix du modèle Audit et pistes.
- `docs/captures/phase4-import-390.png` : écran d'import après lecture d'un DOCX.
- `docs/captures/phase4-partage-390.png` : fenêtre de partage, coordonnées et QR code.
- `docs/captures/phase4-page-publique-390.png` : page publique en lecture seule.
