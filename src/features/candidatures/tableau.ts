import type { Candidature, StatutCandidature } from '../../schema';
import { STATUTS } from './statuts';

const cle = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Filtre sur poste ou entreprise, sans casse ni accents. */
export function filtrer(liste: Candidature[], recherche: string): Candidature[] {
  const q = cle(recherche.trim());
  return q ? liste.filter((c) => cle(`${c.poste} ${c.entreprise}`).includes(q)) : liste;
}

/** Regroupe par statut, dans l'ordre du tableau ; chaque colonne de la plus récente à la plus ancienne. */
export function parStatut(liste: Candidature[]): Record<StatutCandidature, Candidature[]> {
  const r = Object.fromEntries(STATUTS.map((s) => [s, [] as Candidature[]])) as Record<
    StatutCandidature,
    Candidature[]
  >;
  for (const c of [...liste].sort((a, b) => b.majLe.localeCompare(a.majLe))) r[c.statut].push(c);
  return r;
}
