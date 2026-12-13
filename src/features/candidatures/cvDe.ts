import { db } from '../../db/db';
import type { Candidature, Cv } from '../../schema';

/** CV de référence : la copie figée à l'envoi si elle existe, sinon le CV lié actuel. */
export async function cvDe(c: Candidature): Promise<Cv | null> {
  if (c.versionId) {
    const v = await db.versions.get(c.versionId);
    if (v) return v.cv;
  }
  return c.cvId ? ((await db.cvs.get(c.cvId)) ?? null) : null;
}
