import { STATUTS_CANDIDATURE } from '../../schema';
import type { StatutCandidature } from '../../schema';

export const STATUTS: readonly StatutCandidature[] = STATUTS_CANDIDATURE;

/** Couleurs des pastilles de statut (contraste AA sur fond clair). */
export const TEINTE: Record<StatutCandidature, string> = {
  a_postuler: 'bg-slate-100 text-slate-800',
  envoyee: 'bg-blue-100 text-blue-900',
  relance: 'bg-amber-100 text-amber-900',
  entretien: 'bg-violet-100 text-violet-900',
  offre: 'bg-emerald-100 text-emerald-900',
  refus: 'bg-rose-100 text-rose-900',
};
