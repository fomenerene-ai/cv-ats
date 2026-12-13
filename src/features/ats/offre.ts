import { CONFIG_ATS } from './config';
import { estLiaison, estMotVide, jetons, segmenter, type Jeton } from './texte';

export interface MotCle {
  /** Forme affichée (première occurrence dans l'offre). */
  libelle: string;
  /** Clés comparables, une par mot. */
  cles: string[];
  frequence: number;
  poids: number;
  /** Synonymes acceptés (mots-clés enrichis par l'IA), une liste de clés par variante. */
  variantes?: string[][];
}

const utilisable = (j: Jeton) =>
  !estMotVide(j.cle) &&
  !/^\d+([.,]\d+)?$/.test(j.cle) &&
  (j.cle.length > 1 || /[+#]/.test(j.forme));

/**
 * Mots-clés d'une offre : n-grammes de 1 à 3 mots, sans mot vide en tête ni en fin,
 * pondérés par fréquence et longueur. Résultat déterministe (égalités départagées par position).
 */
export function extraireMotsCles(
  texte: string,
  max: number = CONFIG_ATS.offre.nbMotsCles,
): MotCle[] {
  const c = CONFIG_ATS.offre;
  const candidats = new Map<
    string,
    { libelle: string; cles: string[]; frequence: number; premiere: number }
  >();
  let position = 0;
  for (const seg of segmenter(texte)) {
    for (let i = 0; i < seg.length; i++, position++) {
      for (let n = 1; n <= 3 && i + n <= seg.length; n++) {
        const fenetre = seg.slice(i, i + n);
        const premier = fenetre[0] as Jeton;
        const dernier = fenetre[n - 1] as Jeton;
        if (!utilisable(premier) || !utilisable(dernier)) continue;
        // À l'intérieur : mots utiles ou liaisons simples uniquement.
        if (fenetre.slice(1, -1).some((j) => !utilisable(j) && !estLiaison(j.cle))) continue;
        const cles = fenetre.map((j) => j.cle);
        const k = cles.join(' ');
        const existant = candidats.get(k);
        if (existant) existant.frequence++;
        else
          candidats.set(k, {
            libelle: fenetre.map((j) => j.forme).join(' '),
            cles,
            frequence: 1,
            premiere: position,
          });
      }
    }
  }

  const tries = [...candidats.values()]
    .filter((x) => x.cles.length === 1 || x.frequence >= c.frequenceMinExpression)
    .map((x) => ({ ...x, poids: x.frequence * (1 + c.bonusLongueur * (x.cles.length - 1)) }))
    .sort(
      (a, b) => b.poids - a.poids || a.premiere - b.premiere || a.libelle.localeCompare(b.libelle),
    );

  // Absorption : un terme qui n'apparaît qu'à l'intérieur d'une expression déjà retenue est
  // redondant (« bord » dans « tableaux de bord »). Le crédit partiel de la correspondance
  // récompense quand même un CV qui contient une partie de l'expression.
  const retenus: typeof tries = [];
  for (const x of tries) {
    const k = ` ${x.cles.join(' ')} `;
    const absorbe = retenus.some(
      (r) =>
        r.cles.length > x.cles.length &&
        ` ${r.cles.join(' ')} `.includes(k) &&
        r.frequence >= x.frequence,
    );
    if (!absorbe) retenus.push(x);
    if (retenus.length >= max) break;
  }
  return retenus.map(({ libelle, cles, frequence, poids }) => ({
    libelle,
    cles,
    frequence,
    poids,
  }));
}

export interface MotCleIa {
  terme: string;
  synonymes: string[];
  importance: 'haute' | 'moyenne' | 'basse';
}

const POIDS_IA = { haute: 3, moyenne: 2, basse: 1 } as const;

/** Mots-clés enrichis par l'IA, au format de la correspondance : synonymes en variantes. */
export function motsClesDepuisIa(liste: MotCleIa[]): MotCle[] {
  const cles = (t: string) => jetons(t).map((j) => j.cle);
  return liste
    .map((m) => ({
      libelle: m.terme,
      cles: cles(m.terme),
      frequence: 1,
      poids: POIDS_IA[m.importance],
      variantes: m.synonymes.map(cles).filter((v) => v.length > 0),
    }))
    .filter((m) => m.cles.length > 0);
}
