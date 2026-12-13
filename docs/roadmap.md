# Feuille de route CV ATS

Document de référence du produit. Les cases se cochent à la validation de chaque critère par le product owner.

## Principes produit non négociables

1. Source unique de vérité : le CV est un objet JSON validé par Zod. Éditeur, aperçu, analyse ATS et exports lisent ce même objet.
2. Le PDF exporté est la référence : l'analyse ATS lit le texte extrait du PDF, pas l'écran.
3. Règles ATS des modèles de CV :
   - une seule colonne, ordre de lecture linéaire ;
   - aucun tableau, aucune zone de texte, aucune icône porteuse d'information ;
   - aucune information dans les en-têtes et pieds de page ;
   - titres de sections standards (FR : Expérience professionnelle, Formation, Compétences, Langues, Certifications ; EN : Experience, Education, Skills, Languages, Certifications) ;
   - un seul format de date sur tout le CV ;
   - corps de texte entre 10 et 12 pt, jamais moins de 10 pt ;
   - photo optionnelle, désactivée par défaut en format anglo-saxon.
4. L'IA propose, l'utilisateur valide : chaque suggestion montre avant et après, rien ne s'applique automatiquement.
5. L'IA n'invente rien : ni expérience, ni chiffre, ni diplôme, ni compétence non mentionnée. Quand un chiffre manque, elle insère un repère `[X %]` à compléter. Cette règle figure dans chaque prompt système.
6. L'application reste entièrement utilisable sans clé API : fonctions IA grisées avec une explication.
7. Aucune donnée ne quitte l'appareil, hors appels IA déclenchés explicitement par l'utilisateur.
8. Aucune clé API dans le code, les tests ou le dépôt.

## Modèle de données (point de départ, affiné en Phase 0)

```json
{
  "id": "cv_01",
  "nom": "CV contrôle de gestion FR",
  "langue": "fr",
  "format": {
    "page": "A4",
    "modele": "classique",
    "marges": 18,
    "interligne": 1.15,
    "accent": "#1F3A5F",
    "photo": false
  },
  "coordonnees": { "nom": "", "titre": "", "email": "", "tel": "", "ville": "", "linkedin": "" },
  "sections": [
    {
      "id": "s1",
      "type": "experience",
      "titre": "Expérience professionnelle",
      "ordre": 1,
      "visible": true,
      "items": []
    },
    { "id": "s9", "type": "custom", "titre": "Projets", "ordre": 9, "visible": true, "items": [] }
  ],
  "offreLiee": null,
  "creeLe": "",
  "majLe": ""
}
```

Tables Dexie : `cvs`, `versions`, `offres`, `candidatures`, `parametres`.

## Phase 0 : fondations

- Projet Vite React TS, Tailwind, ESLint, Prettier, Vitest.
- PWA : manifeste, icônes, service worker, hors ligne.
- Déploiement GitHub Pages par GitHub Actions.
- Schéma JSON du CV en types TS et Zod.
- Dexie avec sauvegarde automatique.
- Export et import JSON complets (sauvegarde et restauration).
- i18next avec fr.json et en.json.

Critères de sortie :

- [ ] L'URL GitHub Pages s'installe sur Android et iPhone
- [ ] Les données survivent au rechargement et au mode avion
- [ ] Un export JSON réimporté redonne exactement le même état
- [ ] La CI construit et déploie sans erreur

## Phase 1 : éditeur CV et export PDF (cœur du MVP, priorité absolue)

- Formulaire guidé par section : coordonnées, titre, profil, expériences, formation, compétences, langues, certifications, projets, centres d'intérêt.
- Sections personnalisées, ordre par glisser-déposer, sections masquables.
- Aperçu temps réel (côte à côte sur ordinateur, onglet sur mobile).
- Plusieurs versions de CV nommées.
- Bibliothèque de compétences par métier (fichiers JSON locaux).
- 2 ou 3 modèles une colonne ; format français et anglo-saxon ; A4 et Letter ; marges et interligne réglables ; une couleur d'accent sobre (titres seulement).
- Ajustement automatique sur une page : réduire l'espacement, puis la police jusqu'à 10 pt minimum ; au-delà, alerte indiquant le nombre de lignes à couper.
- Export PDF texte, nom de fichier `Prenom_Nom_CV_Poste.pdf`.

Critères de sortie :

- [ ] Un CV complet se crée et s'exporte depuis un téléphone
- [ ] Le texte extrait du PDF (test automatisé avec pdfjs) sort dans l'ordre exact de lecture, accents compris
- [ ] Aucun tableau, image ou colonne dans le PDF, hors photo optionnelle

## Phase 2 : analyse ATS sans IA

- Simulation de lecture : texte brut extrait du PDF exporté, affiché tel quel.
- Contrôles : tableaux, colonnes, images, en-têtes et pieds de page, titres standards (dictionnaire FR et EN), format de dates homogène, coordonnées complètes, longueur, polices.
- Offre collée : extraction locale des mots-clés (nettoyage, mots vides FR et EN, n-grammes de 1 à 3, fréquence), taux de correspondance, mots-clés manquants, densité, alerte de sur-optimisation.
- Score global pondéré : correspondance offre 40 %, structure et format 30 %, qualité du contenu (verbes d'action, chiffres) 20 %, complétude 10 %. Pondérations dans un fichier de configuration.
- Profils Workday, Taleo, Greenhouse : règles issues de recommandations publiques, présentées explicitement comme une estimation.
- Rapport correctif trié par gravité ; chaque point ouvre le champ concerné.

Critères de sortie :

- [x] Recalcul en moins d'une seconde après modification
- [x] Score identique sur dix analyses du même CV et de la même offre
- [x] Chaque point du rapport mène au champ à corriger

## Phase 3 : IA via l'API Claude

- Paramètres : clé API, test de connexion, choix du modèle (rapide pour corrections, plus puissant pour adaptation), compteur de tokens par fonction.
- Fonctions : puces d'expérience depuis notes brutes, verbes d'action, repérage des chiffres manquants, résumé de profil, adaptation du CV à une offre (crée une nouvelle version, l'originale reste intacte), correction orthographe et grammaire, traduction FR et EN (intitulés et diplômes adaptés), suggestion de compétences par métier, détection des clichés, ton ajustable, chat coach CV contextuel, extraction de mots-clés enrichie (synonymes, compétences implicites).
- Prompts versionnés dans `src/ai/prompts`, réponses JSON validées par Zod, gestion propre des erreurs (clé invalide, quota, réseau).

Critères de sortie :

- [x] Sans clé, l'app reste utilisable
- [x] Chaque suggestion affiche avant et après
- [x] Test automatisé : aucune sortie IA ne contient un nombre absent du CV source

## Phase 4 : import, exports, partage

- Import PDF et Word : extraction du texte, structuration locale sans IA ou par Claude (valeurs absentes du fichier retirées et signalées), écran de vérification section par section.
- Export DOCX et TXT brut.
- Lien partageable sans serveur : CV compressé (lz-string) dans le fragment d'URL, route `#/view/<données>`, page publique en lecture seule, photo exclue.
- QR code vers ce lien, affiché si le lien reste lisible (1 500 caractères au plus).
- Modèles par secteur : finance, audit, contrôle de gestion (ordre des sections, groupes de compétences vides, pistes ; rien d'inventé).

Critères de sortie :

- [x] Un CV PDF existant s'importe avec au moins 90 % des champs bien placés
- [x] Le DOCX s'ouvre dans Word et Google Docs sans perte (test automatique + procédure manuelle)
- [x] Le lien s'ouvre sur un autre téléphone sans installation

Preuves : [verification-phase-4.md](verification-phase-4.md).

## Phase 5 : candidatures

- Générés par IA depuis CV et offre liés : lettre de motivation, email de candidature, optimisation du profil LinkedIn.
- Kanban : À postuler, Envoyée, Relance, Entretien, Offre, Refus.
- Fiche : entreprise, poste, lien de l'offre, version de CV, lettre, dates, contact.
- Rappels : bandeau à l'ouverture de l'app + export .ics (pas de notification système : sans serveur, rien n'arrive app fermée).
- Statistiques : volume par semaine, taux de réponse, délai moyen, taux d'entretien par version de CV.

Critères de sortie :

- [x] Candidature créée en moins d'une minute depuis une offre collée
- [x] Chaque fiche retrouve le PDF exact envoyé
- [x] Les relances s'importent dans un agenda via .ics (test automatique + procédure manuelle)

Preuves : [verification-phase-5.md](verification-phase-5.md).

## Phase 6 : extension navigateur

- Chrome Manifest V3, compatible Edge, dans un dossier `/extension` du même dépôt.
- Capture du texte visible de l'offre ouverte : intitulé, entreprise, lieu, description, URL.
- Envoi vers la PWA par URL : route `#/import-offre/<données compressées>`.
- À l'arrivée : analyser, adapter un CV, créer une candidature.
- Option : copie locale du CV principal dans l'extension pour un score rapide. Écartée : tout se fait dans l'app.
- Livrée non empaquetée (artefact zip de la CI). Sur téléphone, où Chrome n'a pas d'extensions : favori « Envoyer à CV ATS ».

Critères de sortie :

- [x] Offre capturée complète en un clic
- [x] Capture fonctionnelle sur au moins trois sites d'emploi (LinkedIn, Indeed, Welcome to the Jungle, APEC : tests automatiques + procédure manuelle)
- [x] Aucune donnée envoyée ailleurs que vers l'app

Preuves : [verification-phase-6.md](verification-phase-6.md).

## Phase 7 : transfert, réalisations, entretien, finition

- Qualité : audit axe-core automatique (WCAG 2.1 AA), Lighthouse mobile en CI avec seuils, retouches à 390 px.
- Transfert entre appareils sans serveur : sauvegarde complète chiffrée par mot de passe (AES-GCM, PBKDF2-SHA256 600 000 itérations), envoyée par le menu de partage du système. QR code écarté : une sauvegarde dépasse de loin sa capacité.
- Banque de réalisations : puces réutilisables avec étiquettes, ajout depuis l'éditeur, insertion à l'identique.
- Préparation d'entretien par l'IA : questions tirées de l'offre et du parcours, pistes STAR tirées du CV et des notes seulement, fiche de révision en PDF.

Critères de sortie :

- [x] Aucune erreur d'accessibilité grave ou critique sur les écrans principaux
- [x] Seuils Lighthouse mobile tenus en CI
- [x] Sauvegarde chiffrée : aller-retour exact, mauvais mot de passe sans effet
- [x] Une réalisation de la banque s'insère dans un CV
- [x] La préparation d'entretien n'invente rien (API simulée + règle de vérité testée)

Preuves : [verification-phase-7.md](verification-phase-7.md).

## Phase 8 : fiabilité

- Failles des dépendances : `glob` 15.0.3 imposé sous `workbox-build` ; mode hors ligne inchangé.
- Lighthouse étendu à l'éditeur et à l'analyse, avec un CV de démonstration fictif.
- Capture sur les vrais sites écartée de cette phase : les quatre sites bloquent les accès automatisés ; test manuel par l'utilisateur.

Critères de sortie :

- [x] `npm audit` : 0 faille
- [x] Mode hors ligne prouvé (tests existants + liste des fichiers en cache identique)
- [x] Seuils Lighthouse mobile tenus sur l'éditeur et l'analyse

Preuves : [verification-phase-8.md](verification-phase-8.md).

## Phase 9 : import LinkedIn, diagnostic de capture

- Import de l'archive « Obtenir une copie de vos données » de LinkedIn, sans IA, puis vérification par section.
- Diagnostic de capture à copier, dans l'extension, le favori et l'écran « Offre reçue ».
- Correctifs de capture sur les vrais sites (lot B2) : phase 9 bis, après le test de l'utilisateur.

Critères de sortie :

- [x] Archive fictive : chaque fichier va dans la bonne section (tests unitaires)
- [x] Archive sans profil ni postes, trop lourde ou illisible : erreur, rien n'est créé
- [x] Import ZIP à 390 px : vérification, CV créé, aucun appel à l'IA (E2E)
- [x] Diagnostic : source de chaque champ, 80 caractères au plus par champ, sans paramètres d'adresse
- [x] Nouveaux écrans sans violation axe grave

Preuves : [verification-phase-9.md](verification-phase-9.md).
