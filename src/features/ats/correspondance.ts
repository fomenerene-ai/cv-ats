import { CONFIG_ATS } from './config';
import type { MotCle } from './offre';
import { estLiaison, estMotVide, jetons } from './texte';

export interface ResultatMotCle extends MotCle {
  occurrences: number;
  /** Expression absente telle quelle, mais une partie de ses mots utiles est dans le CV. */
  partiel: boolean;
  /** Part des mots utiles de l'expression présents dans le CV, entre 0 et 1. */
  partPresente: number;
  /** Part des mots du CV occupée par ce mot-clé, en %. */
  densite: number;
  surOptimise: boolean;
}

export interface Correspondance {
  /** Taux pondéré de mots-clés présents, entre 0 et 1. */
  taux: number;
  trouves: ResultatMotCle[];
  manquants: ResultatMotCle[];
  surOptimises: ResultatMotCle[];
  motsCv: number;
}

function compter(cles: string[], texte: string[]): number {
  let n = 0;
  for (let i = 0; i + cles.length <= texte.length; i++) {
    let ok = true;
    for (let j = 0; j < cles.length; j++) {
      if (texte[i + j] !== cles[j]) {
        ok = false;
        break;
      }
    }
    if (ok) n++;
  }
  return n;
}

/** Compare les mots-clés de l'offre au texte extrait du PDF du CV. */
export function comparer(motsCles: MotCle[], texteCv: string): Correspondance {
  const c = CONFIG_ATS.offre;
  const cv = jetons(texteCv).map((j) => j.cle);
  const total = Math.max(cv.length, 1);
  const presents = new Set(cv);
  const resultats = motsCles.map((m) => {
    const occurrences =
      compter(m.cles, cv) + (m.variantes ?? []).reduce((n, v) => n + compter(v, cv), 0);
    const utiles = m.cles.filter((k) => !estLiaison(k) && !estMotVide(k));
    const partPresente = utiles.length
      ? utiles.filter((k) => presents.has(k)).length / utiles.length
      : 0;
    const partiel = occurrences === 0 && m.cles.length > 1 && partPresente > 0;
    // Densité classique : occurrences rapportées au nombre de mots du CV.
    const densite = Math.round((occurrences / total) * 10000) / 100;
    return {
      ...m,
      occurrences,
      partiel,
      partPresente,
      densite,
      surOptimise: densite > c.densiteMax || occurrences > c.occurrencesMax,
    };
  });
  const poidsTotal = resultats.reduce((s, r) => s + r.poids, 0);
  const poidsTrouve = resultats.reduce(
    (s, r) =>
      s +
      (r.occurrences > 0 ? r.poids : r.partiel ? r.poids * c.creditPartiel * r.partPresente : 0),
    0,
  );
  return {
    taux: poidsTotal ? poidsTrouve / poidsTotal : 0,
    trouves: resultats.filter((r) => r.occurrences > 0),
    manquants: resultats.filter((r) => r.occurrences === 0),
    surOptimises: resultats.filter((r) => r.surOptimise),
    motsCv: cv.length,
  };
}
