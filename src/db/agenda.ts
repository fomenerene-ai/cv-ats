import { db } from './db';

const cle = 'candidatures.agenda';
export type Dates = { limite: string; entretien: string; heure: string };
export const sansDates: Dates = { limite: '', entretien: '', heure: '' };

function date(v: unknown) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : '';
}

export async function lireAgenda() {
  const lignes = (await db.parametres.get(cle))?.valeur;
  const agenda = new Map<string, Dates>();
  if (Array.isArray(lignes))
    for (const ligne of lignes) {
      if (
        !ligne ||
        typeof ligne !== 'object' ||
        Array.isArray(ligne) ||
        typeof ligne.id !== 'string'
      )
        continue;
      const entretien = date(ligne.entretien);
      const heure =
        entretien &&
        typeof ligne.heure === 'string' &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(ligne.heure)
          ? ligne.heure
          : '';
      agenda.set(ligne.id, { limite: date(ligne.limite), entretien, heure });
    }
  return agenda;
}

// Un identifiant de candidature importée peut être plus long qu’une clé de paramètre.
export function modifierAgenda(id: string, patch: Partial<Dates> | null) {
  return db.transaction('rw', db.parametres, db.candidatures, async () => {
    const agenda = await lireAgenda();
    if (patch) {
      if (!(await db.candidatures.get(id))) return;
      const dates = { ...sansDates, ...agenda.get(id), ...patch };
      if (!dates.entretien) dates.heure = '';
      if (dates.limite || dates.entretien) agenda.set(id, dates);
      else agenda.delete(id);
    } else if (!agenda.delete(id)) return;
    if (agenda.size)
      await db.parametres.put({
        cle,
        valeur: Array.from(agenda, ([id, dates]) => ({ id, ...dates })),
      });
    else await db.parametres.delete(cle);
  });
}
