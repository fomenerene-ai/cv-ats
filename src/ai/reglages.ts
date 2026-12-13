import { db } from '../db/db';
import { PREFIXE_SECRET } from '../db/sauvegarde';
import { estModele, MODELES_DEFAUT, type IdModele, type Niveau } from './modeles';

const CLE = `${PREFIXE_SECRET}ia.cle`;
const MODELES = 'ia.modeles';
const USAGE = 'ia.usage';
const CONSENTEMENT = 'ia.consentement';

export interface LigneUsage {
  appels: number;
  entree: number;
  sortie: number;
  cout: number;
}
export type Usage = Record<string, LigneUsage>;

export interface ReglagesIa {
  cle: string;
  modeles: Record<Niveau, IdModele>;
  usage: Usage;
  consentement: boolean;
}

export async function lireReglages(): Promise<ReglagesIa> {
  const [cle, modeles, usage, consentement] = await Promise.all(
    [CLE, MODELES, USAGE, CONSENTEMENT].map((k) => db.parametres.get(k)),
  );
  const m = (modeles?.valeur ?? {}) as Partial<Record<Niveau, unknown>>;
  return {
    cle: typeof cle?.valeur === 'string' ? cle.valeur : '',
    modeles: {
      rapide: estModele(m.rapide) ? m.rapide : MODELES_DEFAUT.rapide,
      puissant: estModele(m.puissant) ? m.puissant : MODELES_DEFAUT.puissant,
    },
    usage: (usage?.valeur ?? {}) as unknown as Usage,
    consentement: consentement?.valeur === true,
  };
}

export const ecrireCle = (cle: string) =>
  cle ? db.parametres.put({ cle: CLE, valeur: cle }) : db.parametres.delete(CLE);
export const ecrireModeles = (m: Record<Niveau, IdModele>) =>
  db.parametres.put({ cle: MODELES, valeur: m });
export const ecrireUsage = (u: Usage) =>
  db.parametres.put({ cle: USAGE, valeur: u as unknown as Record<string, never> });
export const ecrireConsentement = () => db.parametres.put({ cle: CONSENTEMENT, valeur: true });
