import { cleClassement } from './classement';
import { appliquerModele } from '../data/modeles';
import { creerCv, cvSchema, type Cv, type Langue } from '../schema';
import { db } from './db';

export async function creerEtEnregistrerCv(
  nom: string,
  langue: Langue,
  modele = 'generaliste',
): Promise<Cv> {
  const cv = appliquerModele(creerCv(nom, langue), modele);
  await db.cvs.add(cv);
  return cv;
}

/** Enregistre un CV après validation Zod. Refuse un objet invalide. */
export async function enregistrerCv(cv: Cv): Promise<void> {
  await db.cvs.put(cvSchema.parse(cv));
}

export async function supprimerCv(id: string): Promise<void> {
  await db.transaction('rw', db.cvs, db.versions, db.parametres, async () => {
    await db.cvs.delete(id);
    await db.parametres.delete(cleClassement(id));
    await db.versions.where('cvId').equals(id).delete();
  });
}
