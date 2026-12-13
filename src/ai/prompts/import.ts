import { z } from 'zod';
import { bloc, definir } from './commun';

const element = z.object({
  titre: z
    .string()
    .describe('Poste, diplôme, nom du projet, catégorie, langue, certification ou intérêt'),
  sousTitre: z.string().describe('Employeur, établissement, niveau de langue ou organisme'),
  lieu: z.string(),
  debut: z.string().describe('AAAA-MM, AAAA ou vide'),
  fin: z.string().describe('AAAA-MM, AAAA ou vide ; vide si en cours'),
  enCours: z.boolean(),
  texte: z.string().describe('Profil, description, détails de formation'),
  puces: z.array(z.string()),
  elements: z.array(z.string()).describe('Compétences d’un groupe'),
});

export const schemaImport = z.object({
  langue: z.enum(['fr', 'en']),
  coordonnees: z.object({
    nom: z.string(),
    titre: z.string(),
    email: z.string(),
    tel: z.string(),
    ville: z.string(),
    linkedin: z.string(),
    site: z.string(),
  }),
  sections: z.array(
    z.object({
      type: z.enum([
        'profil',
        'experience',
        'formation',
        'competences',
        'langues',
        'certifications',
        'projets',
        'interets',
        'custom',
      ]),
      titre: z.string(),
      elements: z.array(element),
    }),
  ),
});

/** Range le texte brut d'un CV dans la structure de l'application, sans réécrire. */
export const promptImport = definir({
  id: 'import',
  version: 1,
  niveau: 'rapide',
  effort: 'medium',
  role: 'Tu ranges le texte brut d’un CV, extrait d’un PDF ou d’un Word, dans une structure JSON.',
  consignes: `- Recopie chaque valeur mot pour mot depuis le texte : ne reformule, ne traduis, ne corrige rien. Seule exception : recolle un mot coupé en fin de ligne.
- Ne laisse aucun repère [X] : cette tâche ne rédige pas, elle range. Un champ absent reste vide.
- Dates au format AAAA-MM ou AAAA. « Aujourd'hui », « Present » : enCours vrai et fin vide. Formation avec une seule date : c'est la fin.
- Puces : une par puce du texte, sans le symbole.
- Compétences : un élément par groupe, titre = catégorie si le texte en donne une.
- Section non standard : type custom, avec son titre d'origine.
- Coordonnées : titre = intitulé de poste affiché sous le nom.`,
  schema: schemaImport,
  message: (e: { texte: string }) => bloc('texte', e.texte),
});
