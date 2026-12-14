import { db } from './db';

const PREFIXE = 'classement.cv.';
export const cleClassement = (id: string) => PREFIXE + id;

export async function classementCv() {
  const lignes = await db.parametres.where('cle').startsWith(PREFIXE).toArray();
  const favoris = new Set<string>();
  const archives = new Set<string>();
  for (const { cle, valeur } of lignes) {
    if (!Array.isArray(valeur)) continue;
    const id = cle.slice(PREFIXE.length);
    if (valeur.includes('favori')) favoris.add(id);
    if (valeur.includes('archive')) archives.add(id);
  }
  return { favoris, archives };
}

export function classerCv(id: string, marque: 'favori' | 'archive', actif: boolean) {
  return db.transaction('rw', db.parametres, db.cvs, async () => {
    if (!(await db.cvs.get(id))) return;
    const cle = cleClassement(id);
    const avant = (await db.parametres.get(cle))?.valeur;
    const valeurs = new Set(Array.isArray(avant) ? avant : []);
    if (actif) valeurs.add(marque);
    else valeurs.delete(marque);
    if (valeurs.size) await db.parametres.put({ cle, valeur: [...valeurs] });
    else await db.parametres.delete(cle);
  });
}
