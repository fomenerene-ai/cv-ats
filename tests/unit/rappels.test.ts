import ICAL from 'ical.js';
import { describe, expect, it } from 'vitest';
import { genererIcs } from '../../src/features/candidatures/ics';
import { relancesDues } from '../../src/features/candidatures/rappels';
import { calculer, lundi } from '../../src/features/candidatures/statistiques';
import { candidatureSchema, type Candidature } from '../../src/schema';

type Partielle = Partial<Candidature> & Pick<Candidature, 'id' | 'statut'>;
const cand = (p: Partielle): Candidature =>
  candidatureSchema.parse({
    entreprise: 'Acme',
    poste: 'Analyste',
    offreId: null,
    cvId: null,
    creeLe: '2026-03-01T09:00:00.000Z',
    majLe: '2026-03-01T09:00:00.000Z',
    ...p,
  });

const ev = (statut: Candidature['statut'], le: string) => ({ statut, le });

describe('relances', () => {
  const liste = [
    cand({ id: 'a', statut: 'envoyee', relanceLe: '2026-03-08' }),
    cand({ id: 'b', statut: 'relance', relanceLe: '2026-03-05' }),
    cand({ id: 'c', statut: 'envoyee', relanceLe: '2026-03-20' }),
    cand({ id: 'd', statut: 'refus', relanceLe: '2026-03-01' }),
    cand({ id: 'e', statut: 'a_postuler', relanceLe: '2026-03-01' }),
  ];
  it('dues à date, en attente de réponse seulement, plus ancienne en tête', () => {
    expect(relancesDues(liste, '2026-03-08').map((c) => c.id)).toEqual(['b', 'a']);
  });

  it('.ics valide : relu par ical.js, journée entière, rappel, texte échappé et plié', () => {
    const longue = cand({
      id: 'k1',
      statut: 'envoyee',
      poste: 'Contrôleur de gestion; consolidation, reporting',
      entreprise: 'Société Œuvre & Cie',
      relanceLe: '2026-03-09',
      url: 'https://exemple.fr/offres/42',
      contact: { nom: 'Jeanne Martin', email: 'jeanne@exemple.fr', tel: '' },
      notes: 'x'.repeat(10),
    });
    const ics = genererIcs([longue, ...liste], 'fr', new Date('2026-03-02T09:00:00Z'));
    expect(ics).toContain('gestion\\; consolidation\\, reporting');
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    const cal = new ICAL.Component(ICAL.parse(ics));
    const evts = cal.getAllSubcomponents('vevent').map((v) => new ICAL.Event(v));
    expect(evts.map((e) => e.uid)).toEqual([
      'k1-relance@cv-ats',
      'a-relance@cv-ats',
      'b-relance@cv-ats',
      'c-relance@cv-ats',
    ]);
    const e = evts[0];
    expect(e?.summary).toBe(
      'Relancer : Contrôleur de gestion; consolidation, reporting, Société Œuvre & Cie',
    );
    expect(e?.startDate.isDate).toBe(true);
    expect(e?.startDate.toString()).toBe('2026-03-09');
    expect(e?.endDate.toString()).toBe('2026-03-10');
    expect(e?.description).toBe('https://exemple.fr/offres/42\nJeanne Martin · jeanne@exemple.fr');
    expect(
      e?.component.getFirstSubcomponent('valarm')?.getFirstPropertyValue('trigger')?.toString(),
    ).toBe('PT9H');
  });
});

describe('statistiques', () => {
  const liste = [
    cand({
      id: '1',
      statut: 'entretien',
      cvId: 'cvA',
      envoyeeLe: '2026-03-02T09:00:00.000Z',
      historique: [
        ev('envoyee', '2026-03-02T09:00:00.000Z'),
        ev('entretien', '2026-03-06T09:00:00.000Z'),
      ],
    }),
    cand({
      id: '2',
      statut: 'refus',
      cvId: 'cvA',
      envoyeeLe: '2026-03-03T09:00:00.000Z',
      historique: [
        ev('envoyee', '2026-03-03T09:00:00.000Z'),
        ev('refus', '2026-03-13T09:00:00.000Z'),
      ],
    }),
    cand({
      id: '3',
      statut: 'envoyee',
      cvId: 'cvB',
      envoyeeLe: '2026-03-10T09:00:00.000Z',
      historique: [ev('envoyee', '2026-03-10T09:00:00.000Z')],
    }),
    cand({ id: '4', statut: 'a_postuler' }),
  ];
  const s = calculer(liste, new Date('2026-03-12T12:00:00Z'), 3);

  it('taux de réponse et délai moyen', () => {
    expect(s.envoyees).toBe(3);
    expect(s.tauxReponse).toBeCloseTo(2 / 3);
    expect(s.delaiMoyen).toBeCloseTo(7); // (4 + 10) / 2
  });
  it('volume par semaine, lundi en tête de semaine', () => {
    expect(lundi('2026-03-08T23:00:00.000Z')).toBe('2026-03-02');
    expect(s.parSemaine).toEqual([
      { semaine: '2026-02-23', n: 0 },
      { semaine: '2026-03-02', n: 2 },
      { semaine: '2026-03-09', n: 1 },
    ]);
  });
  it('taux d’entretien par CV', () => {
    expect(s.parCv).toEqual([
      { cvId: 'cvA', envoyees: 2, entretiens: 1, taux: 0.5 },
      { cvId: 'cvB', envoyees: 1, entretiens: 0, taux: 0 },
    ]);
  });
  it('aucune donnée : pas de taux inventé', () => {
    const v = calculer([], new Date('2026-03-12T12:00:00Z'));
    expect(v.tauxReponse).toBeNull();
    expect(v.delaiMoyen).toBeNull();
  });
});
