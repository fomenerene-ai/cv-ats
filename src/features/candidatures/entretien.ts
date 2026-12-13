import type { z } from 'zod';
import { protegerNombres } from '../../ai/gardeFou';
import type { schemaEntretien } from '../../ai/prompts/candidature';

type Reponse = z.infer<typeof schemaEntretien>;

const LIBELLES = {
  fr: {
    pourquoi: 'Ce qui est évalué',
    situation: 'Situation',
    tache: 'Tâche',
    action: 'Action',
    resultat: 'Résultat',
    conseil: 'À préparer',
  },
  en: {
    pourquoi: 'What is assessed',
    situation: 'Situation',
    tache: 'Task',
    action: 'Action',
    resultat: 'Result',
    conseil: 'To prepare',
  },
} as const;

/**
 * Fiche de révision en texte simple, modifiable. Les pistes et conseils passent le garde-fou :
 * un nombre absent du CV et des notes devient [X]. Questions et « ce qui est évalué » peuvent
 * citer l'offre : ils ne décrivent pas le candidat.
 */
export function ficheEntretien(
  r: Reponse,
  langue: 'fr' | 'en',
  source: string,
): { texte: string; remplaces: string[] } {
  const l = LIBELLES[langue];
  const remplaces: string[] = [];
  const garde = (s: string) => {
    const p = protegerNombres(s.trim(), source);
    remplaces.push(...p.remplaces);
    return p.texte;
  };
  const blocs = r.questions.map((q, i) => {
    const lignes = [`${i + 1}. ${q.question.trim()}`];
    if (q.pourquoi.trim()) lignes.push(`${l.pourquoi} : ${q.pourquoi.trim()}`);
    for (const k of ['situation', 'tache', 'action', 'resultat', 'conseil'] as const)
      if (q[k].trim()) lignes.push(`${l[k]} : ${garde(q[k])}`);
    return lignes.join('\n');
  });
  return { texte: blocs.join('\n\n'), remplaces };
}
