import type { FormatCv } from '../../schema';

/** Paramètres de rendu effectifs, éventuellement resserrés pour tenir sur une page. */
export interface Reglages {
  /** Facteur appliqué aux espaces verticaux (1 = normal). */
  espacement: number;
  interligne: number;
  taillePolice: number;
}

export const TAILLE_MIN = 10;
export const INTERLIGNE_MIN = 1;
export const ESPACEMENT_MIN = 0.5;

export function reglagesInitiaux(f: FormatCv): Reglages {
  return { espacement: 1, interligne: f.interligne, taillePolice: f.taillePolice };
}

const arrondi = (n: number) => Math.round(n * 100) / 100;

/**
 * Suite d'étapes de plus en plus compactes, dans l'ordre imposé :
 * espacement d'abord, puis interligne, puis taille de police jusqu'à 10 pt.
 */
export function etapesAjustement(f: FormatCv): Reglages[] {
  const etapes: Reglages[] = [];
  let r = reglagesInitiaux(f);
  etapes.push(r);
  for (const e of [0.85, 0.7, ESPACEMENT_MIN]) {
    r = { ...r, espacement: e };
    etapes.push(r);
  }
  while (r.interligne > INTERLIGNE_MIN + 1e-9) {
    r = { ...r, interligne: arrondi(Math.max(INTERLIGNE_MIN, r.interligne - 0.05)) };
    etapes.push(r);
  }
  while (r.taillePolice > TAILLE_MIN + 1e-9) {
    r = { ...r, taillePolice: arrondi(Math.max(TAILLE_MIN, r.taillePolice - 0.25)) };
    etapes.push(r);
  }
  return etapes;
}

/**
 * Premier indice pour lequel `tient` est vrai, en supposant la propriété monotone
 * (plus compact, jamais plus de pages). Recherche dichotomique : peu de rendus.
 * Renvoie -1 si même l'étape la plus compacte ne tient pas.
 */
export async function premierQuiTient<T>(
  etapes: T[],
  tient: (e: T) => Promise<boolean>,
): Promise<number> {
  const n = etapes.length;
  if (n === 0) return -1;
  const cache = new Map<number, boolean>();
  const test = async (i: number) => {
    if (!cache.has(i)) cache.set(i, await tient(etapes[i] as T));
    return cache.get(i) as boolean;
  };
  if (await test(0)) return 0;
  if (!(await test(n - 1))) return -1;
  let lo = 0;
  let hi = n - 1; // tient(lo) faux, tient(hi) vrai
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (await test(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}
