import { describe, expect, it } from 'vitest';
import { filtrer, parStatut } from '../../src/features/candidatures/tableau';
import { candidatureSchema, type Candidature } from '../../src/schema';

const c = (id: string, poste: string, entreprise: string, statut: string, majLe: string) =>
  candidatureSchema.parse({
    id,
    poste,
    entreprise,
    statut,
    offreId: null,
    cvId: null,
    creeLe: majLe,
    majLe,
  }) as Candidature;

const liste = [
  c('1', 'Contrôleur de gestion', 'Acme', 'envoyee', '2026-03-01T00:00:00.000Z'),
  c('2', 'Auditeur', 'Société Générale', 'envoyee', '2026-03-05T00:00:00.000Z'),
  c('3', 'Analyste', 'Northwind', 'refus', '2026-03-02T00:00:00.000Z'),
];

describe('tableau de suivi', () => {
  it('regroupe par statut, le plus récent en tête, toutes colonnes présentes', () => {
    const r = parStatut(liste);
    expect(Object.keys(r)).toEqual([
      'a_postuler',
      'envoyee',
      'relance',
      'entretien',
      'offre',
      'refus',
    ]);
    expect(r.envoyee.map((x) => x.id)).toEqual(['2', '1']);
    expect(r.refus.map((x) => x.id)).toEqual(['3']);
  });
  it('recherche sans casse ni accents, sur poste et entreprise', () => {
    expect(filtrer(liste, 'controleur').map((x) => x.id)).toEqual(['1']);
    expect(filtrer(liste, 'SOCIETE').map((x) => x.id)).toEqual(['2']);
    expect(filtrer(liste, '  ')).toHaveLength(3);
  });
});
