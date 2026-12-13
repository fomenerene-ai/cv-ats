/**
 * Modèles proposés et tarifs publics Anthropic (dollars par million de tokens, entrée / sortie),
 * relevés le 13/12/2026. Servent seulement à estimer le coût affiché.
 */
export const MODELES = {
  'claude-haiku-5-5': { nom: 'Claude Haiku 5.5', entree: 0.1, sortie: 0.5, repli: false },
  'claude-sonnet-5-5': { nom: 'Claude Sonnet 5.5', entree: 2, sortie: 10, repli: true },
  'claude-opus-5-5': { nom: 'Claude Opus 5.5', entree: 4, sortie: 20, repli: true },
} as const;

export type IdModele = keyof typeof MODELES;
export type Niveau = 'rapide' | 'puissant';

export const MODELES_DEFAUT: Record<Niveau, IdModele> = {
  rapide: 'claude-haiku-5-5',
  puissant: 'claude-opus-5-5',
};

export const estModele = (m: unknown): m is IdModele =>
  typeof m === 'string' && Object.hasOwn(MODELES, m);

/** Coût estimé en dollars. Haiku 5.5 : tarif valable jusqu'à 100 000 tokens d'entrée. */
export function coutEstime(modele: IdModele, entree: number, sortie: number): number {
  const t = MODELES[modele];
  return (entree * t.entree + sortie * t.sortie) / 1_000_000;
}
