import type { JSONType } from 'zod';
import { db } from './db';

export async function lireParametre<T extends JSONType>(cle: string): Promise<T | undefined> {
  const p = await db.parametres.get(cle);
  return p?.valeur as T | undefined;
}

export async function ecrireParametre(cle: string, valeur: JSONType): Promise<void> {
  await db.parametres.put({ cle, valeur });
}
