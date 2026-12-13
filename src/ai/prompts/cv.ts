import { z } from 'zod';
import { bloc, consigneLangue, consigneTon, definir, type Ton } from './commun';

const remarques = z.array(z.string()).describe('Remarques courtes : choix faits, repères [X].');

/** CV annoté d'identifiants pour que la réponse vise les bons éléments. */
export interface EntreeAdaptation {
  langue: 'fr' | 'en';
  ton: Ton;
  titre: string;
  profil: string;
  experiences: { id: string; intitule: string; puces: string[] }[];
  competences: { id: string; categorie: string; competences: string[] }[];
  cv: string;
  offre: string;
}

export const schemaAdaptation = z.object({
  titre: z.string(),
  profil: z.string(),
  experiences: z.array(z.object({ id: z.string(), puces: z.array(z.string()) })),
  competences: z.array(z.object({ id: z.string(), competences: z.array(z.string()) })),
  remarques,
});

/** Adaptation d'un CV à une offre : reformulation et réordonnancement, jamais d'ajout de fait. */
export const promptAdaptation = definir({
  id: 'adaptation',
  version: 1,
  niveau: 'puissant',
  effort: 'medium',
  role: 'Tu adaptes un CV à une offre d’emploi précise pour maximiser sa lecture par un ATS et par le recruteur.',
  consignes: `Ce que tu peux faire :
- Titre : reprendre l'intitulé de l'offre seulement s'il décrit honnêtement le profil du CV ; sinon garder le titre actuel.
- Profil : réécrire pour mettre en avant ce que l'offre recherche ET que le CV démontre.
- Puces d'expérience : reformuler avec le vocabulaire exact de l'offre quand le fait est le même ; réordonner pour placer en tête les plus pertinentes. Même nombre de puces par expérience.
- Compétences : réordonner pour placer en tête celles demandées par l'offre ; reprendre l'orthographe de l'offre pour une compétence déjà présente (« Power BI » au lieu de « PowerBI »).
Ce que tu ne fais jamais : ajouter une compétence, un outil, une certification ou une expérience demandés par l'offre mais absents du CV. Signale-les plutôt dans les remarques comme écarts à combler.
Rends chaque expérience et chaque groupe de compétences avec son identifiant d'origine.`,
  schema: schemaAdaptation,
  message: (e: EntreeAdaptation) =>
    [
      bloc('offre', e.offre),
      bloc('cv', e.cv),
      `Éléments à adapter :\n${bloc(
        'texte',
        JSON.stringify(
          {
            titre: e.titre,
            profil: e.profil,
            experiences: e.experiences,
            competences: e.competences,
          },
          null,
          1,
        ),
      )}`,
      `${consigneTon(e.ton)} ${consigneLangue(e.langue)}`,
    ].join('\n\n'),
});

export const schemaTraduction = z.object({
  traductions: z.array(z.object({ k: z.string(), v: z.string() })),
  remarques,
});

/** Traduction FR ↔ EN : intitulés et diplômes adaptés au marché cible. */
export const promptTraduction = definir({
  id: 'traduction',
  version: 1,
  niveau: 'puissant',
  effort: 'medium',
  role: 'Tu traduis des CV entre le français et l’anglais, pour le marché du travail de la langue cible.',
  consignes: `Traduis chaque valeur, rends chaque clé k telle quelle.
- Intitulés de poste : l'équivalent usuel du marché cible (« Contrôleur de gestion » → « Financial Controller »), pas une traduction mot à mot.
- Diplômes : nom d'origine conservé, équivalent entre parenthèses quand il existe (« Master CCA (Master's degree in Accounting) »). Écoles, entreprises, villes et noms de produits ne se traduisent pas.
- Puces : verbe d'action en tête, style naturel de la langue cible.
- Nombres, montants et dates inchangés ; adapte seulement la notation (1 200 → 1,200 ; 12 M€ → €12M).`,
  schema: schemaTraduction,
  message: (e: { de: 'fr' | 'en'; vers: 'fr' | 'en'; entrees: { k: string; v: string }[] }) =>
    `Traduire du ${e.de === 'fr' ? 'français' : 'anglais'} vers ${e.vers === 'fr' ? 'le français' : 'l’anglais'}.\n\n${bloc(
      'texte',
      JSON.stringify(e.entrees),
    )}\n\n${consigneLangue(e.vers)}`,
});

export const schemaCompetences = z.object({
  suggestions: z.array(z.object({ competence: z.string(), raison: z.string() })),
  remarques,
});

/** Compétences usuelles d'un métier, à cocher seulement si l'utilisateur les maîtrise. */
export const promptCompetences = definir({
  id: 'competences',
  version: 1,
  niveau: 'rapide',
  effort: 'low',
  role: 'Tu connais les compétences attendues par les recruteurs pour chaque métier.',
  consignes: `Propose 8 à 15 compétences (outils, techniques, savoir-faire) attendues pour le métier visé et absentes de la liste actuelle.
Ce sont des pistes : l'utilisateur ne retiendra que celles qu'il maîtrise réellement. Ne présente jamais une compétence comme acquise.
Pour chacune, une raison en 10 mots au plus. Libellés courts, tels qu'un ATS les cherche.`,
  schema: schemaCompetences,
  message: (e: { langue: 'fr' | 'en'; metier: string; actuelles: string[]; cv: string }) =>
    `Métier visé : ${e.metier || '(voir le CV)'}\n\nCompétences déjà listées : ${e.actuelles.join(', ') || 'aucune'}\n\n${bloc(
      'cv',
      e.cv,
    )}\n\n${consigneLangue(e.langue)}`,
});

export const schemaMotsCles = z.object({
  motsCles: z.array(
    z.object({
      terme: z.string(),
      synonymes: z.array(z.string()),
      importance: z.enum(['haute', 'moyenne', 'basse']),
    }),
  ),
  remarques,
});

/** Mots-clés de l'offre avec synonymes et compétences implicites. */
export const promptMotsCles = definir({
  id: 'motsCles',
  version: 1,
  niveau: 'rapide',
  effort: 'medium',
  role: 'Tu analyses une offre d’emploi comme le ferait un logiciel ATS.',
  consignes: `Extrais 15 à 30 mots-clés : compétences, outils, diplômes, certifications, savoir-faire.
- terme : la forme exacte de l'offre.
- synonymes : variantes qu'un ATS ou un recruteur accepterait (sigle, forme développée, traduction usuelle). Pas de terme plus large.
- Ajoute les compétences implicites, que l'offre suppose sans les nommer, avec l'importance « basse ».
- importance : haute si exigée ou répétée, moyenne si souhaitée.
Rien qui ne se rattache pas au texte de l'offre.`,
  schema: schemaMotsCles,
  message: (e: { langue: 'fr' | 'en'; offre: string }) =>
    `${bloc('offre', e.offre)}\n\n${consigneLangue(e.langue)}`,
});
