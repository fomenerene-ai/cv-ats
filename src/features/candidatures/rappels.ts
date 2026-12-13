import type { Candidature } from '../../schema';

/** Statuts où une relance a du sens : candidature partie, réponse finale pas encore reçue. */
const EN_ATTENTE = new Set<Candidature['statut']>(['envoyee', 'relance', 'entretien']);

/** Date du jour au format AAAA-MM-JJ, en heure locale. */
export function aujourdhui(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const aRelancer = (c: Candidature) => EN_ATTENTE.has(c.statut) && !!c.relanceLe;

/** Relances dont la date est atteinte, de la plus ancienne à la plus récente. */
export function relancesDues(liste: Candidature[], jour = aujourdhui()): Candidature[] {
  return liste
    .filter((c) => aRelancer(c) && (c.relanceLe ?? '') <= jour)
    .sort((a, b) => (a.relanceLe ?? '').localeCompare(b.relanceLe ?? ''));
}
