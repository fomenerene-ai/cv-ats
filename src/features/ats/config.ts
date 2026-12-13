/**
 * Réglages de l'analyse ATS. Modifier ici, pas dans le code des contrôles.
 */
export const CONFIG_ATS = {
  /** Pondérations du score global (somme = 1). */
  poids: { offre: 0.4, structure: 0.3, qualite: 0.2, completude: 0.1 },
  /** Points retirés au sous-score de la catégorie, par constat. Plancher à 0. */
  penalites: { critique: 40, majeur: 15, mineur: 5 },
  offre: {
    /** Nombre de mots-clés retenus dans l'offre. */
    nbMotsCles: 30,
    /** Bonus de poids par mot supplémentaire dans une expression (n-gramme). */
    bonusLongueur: 0.5,
    /** Fréquence minimale d'une expression de 2 ou 3 mots pour être retenue. */
    frequenceMinExpression: 1,
    /** Crédit maximal d'une expression absente telle quelle, multiplié par la part de ses mots utiles présents dans le CV. */
    creditPartiel: 0.5,
    /** Sur-optimisation : densité maximale (% des mots du CV) et occurrences maximales. */
    densiteMax: 3,
    occurrencesMax: 6,
    /** Points retirés au score offre par mot-clé sur-optimisé. */
    penaliteSurOptimisation: 10,
    /** Taux sous lequel les mots-clés manquants deviennent un constat majeur. */
    tauxAlerte: 0.5,
  },
  longueur: { motsMin: 200, motsMax: 900, pucesCaracteresMax: 220, profilCaracteresMin: 80 },
  qualite: { partPucesChiffreesMin: 0.5 },
  completude: { competencesMin: 5 },
  structure: { famillesPolicesMax: 2, taillePoliceMin: 10, formesMax: 40 },
} as const;

export type Gravite = keyof typeof CONFIG_ATS.penalites;
