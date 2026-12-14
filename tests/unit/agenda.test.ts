import { expect, it } from 'vitest';
import { lireAgenda, modifierAgenda } from '../../src/db/agenda';
import { creerCandidature, supprimerCandidature } from '../../src/db/candidatures';
import { exporterTout, importerTout } from '../../src/db/sauvegarde';

it('restaure les dates locales, efface les heures orphelines et ne laisse aucune date après suppression', async () => {
  const c = await creerCandidature({
    poste: 'Analyste',
    entreprise: 'Test',
    texteOffre: '',
    cvId: null,
    url: '',
  });
  const dates = { entretien: '2028-02-29', heure: '09:45', limite: '2028-02-10' };
  await modifierAgenda(c.id, dates);
  const copie = await exporterTout();
  await modifierAgenda(c.id, { entretien: '' });
  expect((await lireAgenda()).get(c.id)).toEqual({ ...dates, entretien: '', heure: '' });
  await importerTout(copie);
  expect((await lireAgenda()).get(c.id)).toEqual(dates);
  await supprimerCandidature(c);
  expect((await lireAgenda()).has(c.id)).toBe(false);
});
