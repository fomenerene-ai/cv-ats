import { z } from 'zod';
import { bloc, consigneLangue, consigneTon, definir, type Ton } from './commun';

const remarques = z.array(z.string()).describe('Remarques courtes : choix faits, repères [X].');

export interface EntreeCandidature {
  langue: 'fr' | 'en';
  ton: Ton;
  poste: string;
  entreprise: string;
  /** CV minimal (cvEnTexte) : ni nom ni coordonnées. */
  cv: string;
  offre: string;
  /** Notes de la candidature : motivations, éléments sur l'entreprise donnés par l'utilisateur. */
  notes: string;
}

const messageCandidature = (e: EntreeCandidature, consigne: string) =>
  [
    `Poste : ${e.poste || 'non précisé'}\nEntreprise : ${e.entreprise || 'non précisée'}`,
    bloc('offre', e.offre || '(offre non fournie)'),
    bloc('cv', e.cv),
    e.notes.trim() ? bloc('notes', e.notes) : '',
    `${consigne} ${consigneTon(e.ton)} ${consigneLangue(e.langue)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

export const schemaLettre = z.object({ lettre: z.string(), remarques });

/** Lettre de motivation : faits du CV et des notes seulement, rien sur l'entreprise hors offre. */
export const promptLettre = definir({
  id: 'lettre',
  version: 1,
  niveau: 'puissant',
  effort: 'medium',
  role: 'Tu rédiges des lettres de motivation précises et sobres, adaptées à une offre.',
  consignes: `Structure : 250 à 350 mots, 3 ou 4 paragraphes séparés par une ligne vide.
1. Accroche : le poste visé et ce que le candidat apporte, en une ou deux phrases.
2. Deux ou trois réalisations du CV ou des notes qui répondent aux besoins exprimés dans l'offre.
3. Pourquoi cette entreprise : uniquement ce que disent l'offre ou les notes. Aucune affirmation sur l'entreprise qui n'y figure pas, pas de flatterie générique.
4. Conclusion : demande d'entretien.
Commence par la formule d'appel (« Madame, Monsieur, » ou « Dear Hiring Manager, ») et termine par une formule de politesse. Pas d'en-tête, d'adresse, de date ni de signature : l'application les ajoute.
Une exigence de l'offre absente du CV ne devient jamais une compétence du candidat : signale-la dans les remarques.`,
  schema: schemaLettre,
  message: (e: EntreeCandidature) => messageCandidature(e, 'Rédige la lettre.'),
});

export const schemaEmail = z.object({ objet: z.string(), corps: z.string(), remarques });

/** Email d'accompagnement de la candidature. */
export const promptEmail = definir({
  id: 'email',
  version: 1,
  niveau: 'rapide',
  effort: 'low',
  role: 'Tu rédiges des emails de candidature courts et professionnels.',
  consignes: `Objet : 80 caractères au plus, avec l'intitulé du poste.
Corps : 80 à 150 mots. Formule d'appel, une phrase sur le poste, une ou deux phrases sur le profil tirées du CV, mention du CV en pièce jointe, proposition d'échange, formule de politesse. Pas de signature : l'application l'ajoute.`,
  schema: schemaEmail,
  message: (e: EntreeCandidature) => messageCandidature(e, "Rédige l'email."),
});

export const LIMITES_LINKEDIN = { titre: 220, infos: 2600 } as const;

export const schemaLinkedin = z.object({ titre: z.string(), infos: z.string(), remarques });

/** Titre et section « Infos » du profil LinkedIn, tirés du CV seul. */
export const promptLinkedin = definir({
  id: 'linkedin',
  version: 1,
  niveau: 'puissant',
  effort: 'medium',
  role: 'Tu optimises des profils LinkedIn pour la recherche des recruteurs.',
  consignes: `Titre : ${LIMITES_LINKEDIN.titre} caractères au plus. Intitulé du métier, spécialités et outils clés présents dans le CV, séparés par « | ».
Infos : 150 à 300 mots, à la première personne, ${LIMITES_LINKEDIN.infos} caractères au plus. Les deux premières lignes résument la valeur du profil (elles seules sont visibles avant « voir plus »). Puis parcours, réalisations du CV, compétences et outils du CV. Paragraphes courts séparés par une ligne vide.
Ce que la personne recherche : seulement si le titre visé du CV le dit.`,
  schema: schemaLinkedin,
  message: (e: { langue: 'fr' | 'en'; ton: Ton; cv: string }) =>
    [bloc('cv', e.cv), `${consigneTon(e.ton)} ${consigneLangue(e.langue)}`].join('\n\n'),
});
