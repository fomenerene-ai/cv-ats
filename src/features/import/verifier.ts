import type { CvBrut } from './brut';

/** Comparaison tolérante : casse, accents gardés, espaces, ponctuation et coupures ignorés. */
const plat = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

export interface Signalement {
  lieu: string;
  valeur: string;
}

/**
 * Garde-fou de l'import par l'IA : toute valeur absente du texte du fichier est retirée et
 * signalée. Une date est gardée si son année figure dans le fichier.
 */
export function verifierPresence(
  brut: CvBrut,
  source: string,
): { brut: CvBrut; signales: Signalement[] } {
  const src = plat(source);
  const signales: Signalement[] = [];
  const garder = (valeur: string, lieu: string) => {
    const p = plat(valeur);
    if (!p || src.includes(p)) return valeur;
    signales.push({ lieu, valeur });
    return '';
  };
  const date = (d: string, lieu: string) => {
    const annee = /^\d{4}/.exec(d)?.[0];
    if (!annee || source.includes(annee)) return d;
    signales.push({ lieu, valeur: d });
    return '';
  };
  const k = brut.coordonnees;
  const coordonnees = Object.fromEntries(
    Object.entries(k).map(([c, v]) => [c, garder(v, c)]),
  ) as unknown as CvBrut['coordonnees'];
  const sections = brut.sections.map((s) => ({
    ...s,
    elements: s.elements.map((e) => {
      const lieu = `${s.titre} : ${e.titre || e.sousTitre}`;
      return {
        ...e,
        titre: garder(e.titre, lieu),
        sousTitre: garder(e.sousTitre, lieu),
        lieu: garder(e.lieu, lieu),
        texte: garder(e.texte, lieu),
        debut: date(e.debut, lieu),
        fin: date(e.fin, lieu),
        puces: e.puces.map((p) => garder(p, lieu)).filter(Boolean),
        elements: e.elements.map((p) => garder(p, lieu)).filter(Boolean),
      };
    }),
  }));
  return { brut: { ...brut, coordonnees, sections }, signales };
}
