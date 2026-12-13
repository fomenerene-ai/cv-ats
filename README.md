# CV ATS

PWA personnelle pour créer des CV FR et EN lisibles par les logiciels de recrutement (ATS),
mesurer leur compatibilité avec une offre et suivre ses candidatures.

Gratuit, sans compte, sans serveur. Les données restent dans le navigateur (IndexedDB).

- Application : https://fomenerene-ai.github.io/cv-ats/
- Feuille de route : [docs/roadmap.md](docs/roadmap.md)
- Modèle de données : [docs/modele-donnees.md](docs/modele-donnees.md)

Fonctions : plusieurs CV nommés (FR, EN), éditeur guidé par section, glisser-déposer, aperçu PDF en temps réel,
3 modèles une colonne conformes ATS, ajustement automatique sur une page, export `Prenom_Nom_CV_Poste.pdf`,
sauvegarde et restauration JSON, fonctionnement hors ligne.
Analyse ATS locale, sans IA : lecture du PDF exporté, contrôles de structure, score pondéré,
mots-clés d'une offre collée, profils Workday, Taleo et Greenhouse (estimation sourcée),
rapport correctif qui mène au champ à corriger.
IA facultative via l'API Claude, avec votre propre clé gardée sur l'appareil : puces depuis des notes,
verbes d'action, repères de chiffres `[X %]`, résumé, correction, clichés, adaptation à une offre
(nouvelle version), traduction FR et EN, compétences par métier, mots-clés enrichis, coach CV.
Chaque suggestion montre avant et après ; rien ne s'applique sans validation ; un chiffre absent
du CV est remplacé par `[X]`. Sans clé, tout le reste fonctionne.
Import d'un CV PDF ou Word (structuration locale, ou par l'IA avec vérification) ou de l'archive de données
LinkedIn (lue sur l'appareil, sans IA), export Word et texte brut,
lien de partage sans serveur (CV compressé dans l'URL, photo exclue) avec QR code, modèles par secteur
(finance, audit, contrôle de gestion).
Suivi des candidatures : création depuis une offre collée, tableau par statut, PDF exact envoyé conservé,
lettre et email générés par l'IA (exports PDF et Word), profil LinkedIn, relances avec export agenda (.ics),
statistiques (taux de réponse, délai, taux d'entretien par CV).

Polices embarquées sous licence SIL Open Font License : Source Serif 4, Source Sans 3 (Adobe), Carlito (Google).

## Développement

```bash
npm ci
npm run dev        # http://localhost:5173/cv-ats/
npm test           # Vitest
ANTHROPIC_API_KEY=… npm run test:ia-reel   # facultatif, prompts contre la vraie API, jamais en CI
npm run test:e2e   # Playwright (build + preview automatiques)
npm run build
```

Déploiement : chaque push sur `main` publie sur GitHub Pages après les tests.

## Installer sur téléphone

- **Android** : ouvrir l'adresse dans Chrome, menu ⋮, « Installer l'application ».
- **iPhone** : ouvrir l'adresse dans Safari, Partager, « Sur l'écran d'accueil ».

Pensez à exporter vos données (Paramètres, « Exporter en JSON ») de temps en temps.
Pour passer du téléphone à l'ordinateur : Paramètres, « Transférer vers un autre appareil » (fichier chiffré par mot de passe).

## Capturer une offre

- **Ordinateur** : extension Chrome ou Edge, à charger en mode développeur depuis l'artefact `cv-ats-extension` de la CI (procédure : [docs/verification-phase-6.md](docs/verification-phase-6.md)).
- **Téléphone** : favori « Envoyer à CV ATS », présenté dans Paramètres.

L'offre arrive dans l'app par son adresse : rien ne passe par un serveur.
