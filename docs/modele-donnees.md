# Modèle de données (Phase 0)

Source de vérité : `src/schema/`. Les types TypeScript sont inférés des schémas Zod, jamais écrits à la main.
Le schéma valide la **structure**, pas la complétude : un brouillon aux champs vides reste valide.
Les contrôles de contenu (email bien formé, dates cohérentes, titres standards) relèvent de l'analyse ATS (Phase 2).

## Écarts avec le modèle de départ

| Élément                                 | Départ        | Retenu                              | Raison                                                                          |
| --------------------------------------- | ------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| `format.convention`                     | absent        | `fr` ou `en`                        | Sépare la langue du CV et les conventions de mise en page (photo, page, dates). |
| `format.taillePolice`                   | absent        | 10 à 12 pt, défaut 10,5             | Règle ATS : jamais sous 10 pt, imposée par le schéma.                           |
| `format.formatDate`                     | absent        | `MM/AAAA`, `mois AAAA` ou `AAAA`    | Un seul format de date sur tout le CV.                                          |
| `format.modele`                         | texte libre   | `classique`, `moderne`, `compact`   | Liste fermée, modèles livrés en Phase 1.                                        |
| `coordonnees.site`, `coordonnees.photo` | absents       | ajoutés                             | Site perso ; photo en data URL, utilisée seulement si `format.photo`.           |
| Dates des items                         | libres        | `AAAA-MM`, `AAAA` ou vide           | Stockage neutre ; le rendu applique `formatDate`.                               |
| `sections[].items`                      | `[]` non typé | typé par `type` (union discriminée) | Chaque section a ses champs propres.                                            |

## Types de section

| `type`           | Champs d'un item                                                   |
| ---------------- | ------------------------------------------------------------------ |
| `profil`         | `texte` (un seul item)                                             |
| `experience`     | `poste`, `employeur`, `lieu`, `debut`, `fin`, `enCours`, `puces[]` |
| `formation`      | `diplome`, `etablissement`, `lieu`, `debut`, `fin`, `details`      |
| `competences`    | `categorie`, `competences[]`                                       |
| `langues`        | `langue`, `niveau`                                                 |
| `certifications` | `nom`, `organisme`, `date`                                         |
| `projets`        | `nom`, `lien`, `debut`, `fin`, `description`, `puces[]`            |
| `interets`       | `libelle`                                                          |
| `custom`         | `titre`, `sousTitre`, `debut`, `fin`, `description`, `puces[]`     |

Chaque section porte aussi `id`, `titre`, `ordre`, `visible`.

## Valeurs par défaut d'un CV neuf

|                | FR                                     | EN                     |
| -------------- | -------------------------------------- | ---------------------- |
| Page           | A4                                     | Letter                 |
| Photo          | non                                    | non                    |
| Format de date | `MM/AAAA`                              | `mois AAAA`            |
| Titres         | Expérience professionnelle, Formation… | Experience, Education… |

Marges 18 mm, interligne 1,15, corps 10,5 pt, accent `#1F3A5F`.

## Tables Dexie (version 3)

| Table          | Clé   | Index                                             | Contenu                                                                                                                      |
| -------------- | ----- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `cvs`          | `id`  | `majLe`                                           | CV complets                                                                                                                  |
| `versions`     | `id`  | `cvId`, `creeLe`                                  | Instantanés nommés d'un CV                                                                                                   |
| `offres`       | `id`  | `creeLe`                                          | Offres collées, liées par `cv.offreLiee`. Phase 3 : `motsClesIa` et `utiliserIa` facultatifs                                 |
| `candidatures` | `id`  | `statut`, `cvId`, `offreId`, `majLe`, `relanceLe` | Suivi des candidatures (détail ci-dessous)                                                                                   |
| `pieces`       | `id`  | `candidatureId`                                   | PDF exact envoyé (`octets` : Uint8Array), Phase 5                                                                            |
| `parametres`   | `cle` |                                                   | Valeurs JSON (langue d'interface, réglages IA...). Clés `secret.*` (clé API) jamais exportées, jamais écrasées par un import |

## Fichier de sauvegarde

```json
{
  "app": "cv-ats",
  "schemaVersion": 2,
  "exporteLe": "…",
  "tables": {
    "cvs": [],
    "versions": [],
    "offres": [],
    "candidatures": [],
    "parametres": [],
    "pieces": []
  }
}
```

Import : validation Zod complète, puis remplacement de toutes les tables dans une seule transaction.
Un fichier invalide est refusé sans rien modifier. `schemaVersion` permettra de migrer les anciennes sauvegardes.

## Lien de partage

Route `#/view/<données>`. `<données>` = tableau compact compressé par lz-string
(`compressToEncodedURIComponent`) : `[version, langue, nom, format, coordonnées, sections]`.
Les coordonnées ne gardent que celles cochées ; la photo n'est jamais incluse ; les sections masquées
sont retirées ; les identifiants sont recréés à l'ouverture. Le CV décodé est revalidé par `cvSchema`
et n'est jamais enregistré sur l'appareil qui l'ouvre.

## Modèles par secteur

`src/data/modeles.ts` : aucun changement de schéma. Un modèle réordonne les sections et crée des groupes
de compétences vides (seul `categorie` est rempli). Le métier proposé dans les suggestions se déduit
de l'intitulé du groupe.

## Candidatures (Phase 5)

Champs : `entreprise`, `poste`, `statut` (`a_postuler`, `envoyee`, `relance`, `entretien`, `offre`, `refus`),
`offreId`, `cvId`, `url`, `contact {nom, email, tel}`, `notes`, `lettre`, `message` (email),
`envoyeeLe`, `relanceLe` (AAAA-MM-JJ), `versionId` (copie figée du CV, table `versions`),
`pieceId` (PDF exact, table `pieces`), `historique [{statut, le}]`, `creeLe`, `majLe`.
Les champs ajoutés en Phase 5 ont une valeur par défaut dans le schéma : la migration Dexie v3 et
l'import d'une sauvegarde version 1 les complètent sans rien perdre.

Premier passage à « Envoyée » : PDF généré, stocké tel quel, CV copié dans `versions`, relance à J+7.
Dans la sauvegarde, une pièce porte ses octets en base64 (`donnees`).
