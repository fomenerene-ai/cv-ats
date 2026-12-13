import { protegerNombres } from '../../ai/gardeFou';
import type { Ton } from '../../ai/prompts/commun';
import {
  promptChiffres,
  promptCliches,
  promptCorrection,
  promptProfil,
  promptPuces,
  promptVerbes,
  type ContexteChamp,
} from '../../ai/prompts/champ';
import type { Suggestion } from './PanneauSuggestion';
import { executer } from './useIa';

export type FonctionChamp = 'puces' | 'verbes' | 'chiffres' | 'profil' | 'correction' | 'cliches';

/** Fonctions qui demandent un réglage avant l'appel. */
export const AVEC_TON: FonctionChamp[] = ['puces', 'profil'];

export interface Demande extends ContexteChamp {
  fonction: FonctionChamp;
  valeur: string | string[];
  notes?: string;
  ton?: Ton;
}

/** Protège chaque élément : un nombre absent de la source devient [X]. */
export function proteger(elements: string[], source: string) {
  const remplaces: string[] = [];
  const textes = elements.map((e) => {
    const p = protegerNombres(e.trim(), source);
    remplaces.push(...p.remplaces);
    return p.texte;
  });
  return { textes, remplaces: [...new Set(remplaces)] };
}

/** Appelle la fonction IA et rend une suggestion prête à afficher, jamais appliquée. */
export async function suggerer(d: Demande, signal?: AbortSignal): Promise<Suggestion> {
  const ctx: ContexteChamp = { langue: d.langue, contexte: d.contexte, cv: d.cv };
  const liste = Array.isArray(d.valeur) ? d.valeur.filter((v) => v.trim()) : [d.valeur];
  const ton = d.ton ?? 'sobre';
  const source = [d.cv, d.notes ?? '', ...liste].join('\n');

  let elements: string[];
  let remarques: string[];
  switch (d.fonction) {
    case 'puces':
      ({ elements, remarques } = await executer(
        promptPuces,
        { ...ctx, notes: d.notes ?? '', ton },
        signal,
      ));
      break;
    case 'profil': {
      const r = await executer(promptProfil, { ...ctx, actuel: liste.join('\n'), ton }, signal);
      elements = [r.texte];
      remarques = r.remarques;
      break;
    }
    case 'verbes':
      ({ elements, remarques } = await executer(promptVerbes, { ...ctx, puces: liste }, signal));
      break;
    case 'chiffres':
      ({ elements, remarques } = await executer(promptChiffres, { ...ctx, puces: liste }, signal));
      break;
    case 'correction':
      ({ elements, remarques } = await executer(
        promptCorrection,
        { ...ctx, elements: liste },
        signal,
      ));
      break;
    case 'cliches':
      ({ elements, remarques } = await executer(
        promptCliches,
        { ...ctx, elements: liste },
        signal,
      ));
      break;
  }

  const { textes, remplaces } = proteger(
    elements.filter((e) => e.trim()),
    source,
  );
  // Les puces rédigées depuis des notes s'ajoutent aux puces existantes.
  const apres = Array.isArray(d.valeur)
    ? d.fonction === 'puces'
      ? [...liste, ...textes]
      : textes
    : textes.join('\n\n');
  return {
    avant: Array.isArray(d.valeur) ? liste : d.valeur,
    apres,
    remplaces,
    absentes: [],
    notes: proteger(
      remarques.filter((r) => r.trim()),
      source,
    ).textes,
  };
}
