import type { Candidature, StatutCandidature } from '../../schema';

const REPONSES = new Set<StatutCandidature>(['entretien', 'offre', 'refus']);
const ENTRETIENS = new Set<StatutCandidature>(['entretien', 'offre']);
const JOUR = 86_400_000;

/** Lundi de la semaine (UTC) d'une date ISO, au format AAAA-MM-JJ. */
export function lundi(iso: string): string {
  const d = new Date(iso);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const envoyees = (l: Candidature[]) => l.filter((c) => c.envoyeeLe);
const premiereReponse = (c: Candidature) =>
  c.historique.find((h) => REPONSES.has(h.statut) && (!c.envoyeeLe || h.le >= c.envoyeeLe));

export interface Statistiques {
  envoyees: number;
  /** Part des envoyées ayant reçu une réponse (entretien, offre ou refus), entre 0 et 1. */
  tauxReponse: number | null;
  /** Jours entre l'envoi et la première réponse, en moyenne. */
  delaiMoyen: number | null;
  /** Envois par semaine, les `semaines` dernières, de la plus ancienne à la plus récente. */
  parSemaine: { semaine: string; n: number }[];
  /** Taux d'entretien par CV envoyé. */
  parCv: { cvId: string; envoyees: number; entretiens: number; taux: number }[];
}

export function calculer(
  liste: Candidature[],
  maintenant = new Date(),
  semaines = 8,
): Statistiques {
  const env = envoyees(liste);
  const reponses = env.map(premiereReponse).filter((h) => h !== undefined);
  const delais = env
    .map((c) => {
      const r = premiereReponse(c);
      return r && c.envoyeeLe ? (Date.parse(r.le) - Date.parse(c.envoyeeLe)) / JOUR : null;
    })
    .filter((d): d is number => d !== null);

  const fin = lundi(maintenant.toISOString());
  const parSemaine = Array.from({ length: semaines }, (_, i) => {
    const d = new Date(`${fin}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 7 * (semaines - 1 - i));
    const semaine = d.toISOString().slice(0, 10);
    return { semaine, n: env.filter((c) => lundi(c.envoyeeLe ?? '') === semaine).length };
  });

  const groupes = new Map<string, Candidature[]>();
  for (const c of env) {
    const k = c.cvId ?? '';
    groupes.set(k, [...(groupes.get(k) ?? []), c]);
  }
  const parCv = [...groupes].map(([cvId, l]) => {
    const entretiens = l.filter((c) => c.historique.some((h) => ENTRETIENS.has(h.statut))).length;
    return { cvId, envoyees: l.length, entretiens, taux: entretiens / l.length };
  });
  parCv.sort((a, b) => b.taux - a.taux || b.envoyees - a.envoyees);

  return {
    envoyees: env.length,
    tauxReponse: env.length ? reponses.length / env.length : null,
    delaiMoyen: delais.length ? delais.reduce((a, b) => a + b, 0) / delais.length : null,
    parSemaine,
    parCv,
  };
}
