import { METIERS } from '../../data/competences';
import type { Langue } from '../../schema';

/** Compétences du métier absentes du groupe (comparaison sans casse ni accents). */
export function suggestions(metierId: string, langue: Langue, presentes: string[]): string[] {
  const cle = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const deja = new Set(presentes.map(cle));
  const metier = METIERS.find((m) => m.id === metierId);
  return metier ? metier.competences[langue].filter((c) => !deja.has(cle(c))) : [];
}
