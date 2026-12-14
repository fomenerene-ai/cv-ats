import { it, expect } from 'vitest';
import { doublons } from '../../src/features/candidatures/doublons';
import { candidatureSchema } from '../../src/schema';

const offre = {
  poste: 'Analyste FP&A',
  entreprise: 'Société Test',
  url: 'https://fr.linkedin.com/jobs/view/analyst-12345?trk=exemple',
};
const le = '2026-03-02T09:00:00.000Z';
const dossier = candidatureSchema.parse({
  ...offre,
  id: '1',
  statut: 'entretien',
  cvId: null,
  offreId: null,
  creeLe: le,
  majLe: le,
});

it('rapproche le poste et l’entreprise ou le même identifiant LinkedIn', () => {
  const saisie = { poste: '  analyste    fp&a ', entreprise: 'SOCIETE TEST', url: '' };
  expect(doublons([dossier], saisie)).toEqual([{ c: dossier, lien: false }]);
  expect(doublons([dossier], { ...saisie, entreprise: '' })).toHaveLength(0);
  expect(
    doublons([dossier], {
      ...saisie,
      entreprise: 'Autre',
      url: 'https://www.linkedin.com/jobs/view/12345/',
    }),
  ).toEqual([{ c: dossier, lien: true }]);
});

it('préserve les paramètres qui distinguent deux annonces', () => {
  const saisie = { entreprise: '', poste: '', url: 'https://emplois.test/jobs?id=2' };
  expect(doublons([{ ...dossier, url: 'https://emplois.test/jobs?id=1' }], saisie)).toHaveLength(0);
  expect(doublons([{ ...dossier, url: saisie.url + '&utm_source=test' }], saisie)).toHaveLength(1);
});
