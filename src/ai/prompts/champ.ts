import { z } from 'zod';
import { bloc, consigneLangue, consigneTon, definir, type Ton } from './commun';

/** Contexte commun : de quoi parle le champ, dans quelle langue. */
export interface ContexteChamp {
  langue: 'fr' | 'en';
  /** Poste, employeur, intitulé de l'élément édité. */
  contexte: string;
  /** Le CV complet en texte, pour cohérence et vérification. */
  cv: string;
}

const remarques = z
  .array(z.string())
  .describe('Remarques courtes pour l’utilisateur : ce qui a changé, repères [X] à compléter.');

export const schemaListe = z.object({ elements: z.array(z.string()), remarques });
export const schemaTexte = z.object({ texte: z.string(), remarques });

const entete = (e: ContexteChamp) =>
  `${bloc('cv', e.cv)}\n\nÉlément concerné : ${e.contexte || '(non précisé)'}`;

const liste = (l: string[]) => bloc('texte', l.map((p, i) => `${i + 1}. ${p}`).join('\n'));

const memeOrdre =
  'Rends exactement autant d’éléments que fournis, dans le même ordre, un élément par puce d’origine.';

/** Puces de réalisations rédigées à partir de notes brutes. */
export const promptPuces = definir({
  id: 'puces',
  version: 1,
  niveau: 'rapide',
  effort: 'medium',
  role: 'Tu rédiges des puces de réalisations pour un CV lu par un logiciel ATS.',
  consignes: `Transforme les notes brutes en 3 à 6 puces.
- Chaque puce commence par un verbe d'action au passé composé sans sujet (français) ou au prétérit (anglais).
- Une idée par puce, 25 mots au plus, pas de point final.
- Uniquement les faits présents dans les notes. Un résultat sans chiffre reçoit un repère [X %] ou [X].
- Ni pronom personnel, ni jargon creux.`,
  schema: schemaListe,
  message: (e: ContexteChamp & { notes: string; ton: Ton }) =>
    `${entete(e)}\n\n${bloc('notes', e.notes)}\n\n${consigneTon(e.ton)} ${consigneLangue(e.langue)}`,
});

/** Verbes d'action en tête de chaque puce. */
export const promptVerbes = definir({
  id: 'verbes',
  version: 1,
  niveau: 'rapide',
  effort: 'low',
  role: 'Tu améliores des puces de CV.',
  consignes: `Fais commencer chaque puce par un verbe d'action précis et varié, sans répéter le même verbe.
Garde le reste du contenu. ${memeOrdre}`,
  schema: schemaListe,
  message: (e: ContexteChamp & { puces: string[] }) =>
    `${entete(e)}\n\n${liste(e.puces)}\n\n${consigneLangue(e.langue)}`,
});

/** Repères [X] là où un chiffre renforcerait la puce. */
export const promptChiffres = definir({
  id: 'chiffres',
  version: 1,
  niveau: 'rapide',
  effort: 'low',
  role: 'Tu rends des puces de CV mesurables.',
  consignes: `Pour chaque puce sans chiffre, ajoute à l'endroit pertinent un repère à compléter : [X %], [X €], [X k€], [X jours] ou [X].
Ne touche pas aux puces déjà chiffrées. N'écris jamais de valeur toi-même. ${memeOrdre}
Dans les remarques, indique pour chaque repère quelle mesure chercher (exemple : taux d'erreur avant et après).`,
  schema: schemaListe,
  message: (e: ContexteChamp & { puces: string[] }) =>
    `${entete(e)}\n\n${liste(e.puces)}\n\n${consigneLangue(e.langue)}`,
});

/** Résumé de profil en tête de CV. */
export const promptProfil = definir({
  id: 'profil',
  version: 1,
  niveau: 'puissant',
  effort: 'medium',
  role: 'Tu rédiges le résumé de profil placé en tête d’un CV lu par un ATS.',
  consignes: `3 à 4 phrases, 80 mots au plus, sans pronom « je ».
Contenu : titre visé, années d'expérience si elles se déduisent des dates, deux ou trois domaines d'expertise présents dans le CV, un résultat marquant présent dans le CV.
Si le résumé actuel n'est pas vide, améliore-le plutôt que de repartir de zéro.`,
  schema: schemaTexte,
  message: (e: ContexteChamp & { actuel: string; ton: Ton }) =>
    `${entete(e)}\n\nRésumé actuel :\n${bloc('texte', e.actuel)}\n\n${consigneTon(e.ton)} ${consigneLangue(e.langue)}`,
});

/** Orthographe, grammaire, typographie. */
export const promptCorrection = definir({
  id: 'correction',
  version: 1,
  niveau: 'rapide',
  effort: 'low',
  role: 'Tu es correcteur professionnel.',
  consignes: `Corrige uniquement l'orthographe, la grammaire, la ponctuation et la typographie (en français : espace insécable avant « : ; ? ! », pas de tiret long).
Ne reformule pas. ${memeOrdre}
Dans les remarques, liste les corrections faites.`,
  schema: schemaListe,
  message: (e: ContexteChamp & { elements: string[] }) =>
    `${liste(e.elements)}\n\n${consigneLangue(e.langue)}`,
});

/** Formules creuses remplacées par du concret. */
export const promptCliches = definir({
  id: 'cliches',
  version: 1,
  niveau: 'rapide',
  effort: 'medium',
  role: 'Tu traques les clichés dans un CV.',
  consignes: `Repère les formules creuses (« dynamique », « force de proposition », « team player », « passionné »…).
Remplace-les par un fait concret tiré du CV, ou supprime-les. Sans fait disponible, laisse un repère [X].
${memeOrdre}
Dans les remarques, cite chaque cliché retiré.`,
  schema: schemaListe,
  message: (e: ContexteChamp & { elements: string[] }) =>
    `${entete(e)}\n\n${liste(e.elements)}\n\n${consigneLangue(e.langue)}`,
});
