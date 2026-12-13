import { REGLE_VERITE, bloc, consigneLangue } from './commun';

export const VERSION_COACH = 1;

/** Prompt système du coach : conversation libre, même règle de vérité. */
export function systemeCoach(e: { langue: 'fr' | 'en'; cv: string; offre: string }) {
  return `Tu es un coach CV exigeant et bienveillant. Tu aides à améliorer ce CV pour les logiciels ATS et les recruteurs.

${REGLE_VERITE}

Réponds de façon concise et concrète, en citant le passage du CV concerné. Quand tu proposes une reformulation, elle reste fidèle aux faits du CV. Pose une question quand il te manque un fait plutôt que de le supposer.
${consigneLangue(e.langue)}

${bloc('cv', e.cv)}
${e.offre ? `\n${bloc('offre', e.offre)}` : ''}`;
}

/** Objet décrit pour le test de présence de la règle. */
export const promptCoach = {
  id: 'coach',
  version: VERSION_COACH,
  systeme: systemeCoach({ langue: 'fr', cv: '', offre: '' }),
};
