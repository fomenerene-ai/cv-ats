import { describe, expect, it } from 'vitest';
import { creerCv, cvSchema, dateCvSchema, formatSchema, TITRES_STANDARDS } from '../../src/schema';

describe('schéma du CV', () => {
  it('un CV neuf FR est valide, sans photo, avec les titres standards', () => {
    const cv = creerCv('CV contrôle de gestion FR', 'fr');
    expect(cvSchema.parse(cv)).toEqual(cv);
    expect(cv.format.photo).toBe(false);
    expect(cv.format.page).toBe('A4');
    expect(cv.sections.map((s) => s.titre)).toContain('Expérience professionnelle');
  });

  it('un CV neuf EN est anglo-saxon : Letter, photo désactivée, titres EN', () => {
    const cv = creerCv('Finance CV', 'en');
    expect(cv.format.convention).toBe('en');
    expect(cv.format.page).toBe('Letter');
    expect(cv.format.photo).toBe(false);
    expect(cv.sections.map((s) => s.titre)).toEqual(Object.values(TITRES_STANDARDS.en));
  });

  it('refuse une taille de police sous 10 pt', () => {
    const f = { ...creerCv('x', 'fr').format, taillePolice: 9 };
    expect(formatSchema.safeParse(f).success).toBe(false);
  });

  it('refuse un type de section inconnu', () => {
    const cv = creerCv('x', 'fr');
    const casse = { ...cv, sections: [{ ...cv.sections[0], type: 'tableau' }] };
    expect(cvSchema.safeParse(casse).success).toBe(false);
  });

  it('accepte un brouillon incomplet (champs vides)', () => {
    const cv = creerCv('', 'fr');
    expect(cvSchema.safeParse(cv).success).toBe(true);
  });

  it('dates : AAAA-MM, AAAA ou vide uniquement', () => {
    for (const ok of ['', '2024', '2024-01', '2024-12'])
      expect(dateCvSchema.safeParse(ok).success).toBe(true);
    for (const ko of ['2024-13', '01/2024', 'janv. 2024', '24'])
      expect(dateCvSchema.safeParse(ko).success).toBe(false);
  });

  it('accepte une expérience complète avec accents', () => {
    const cv = creerCv('x', 'fr');
    const exp = cv.sections.find((s) => s.type === 'experience');
    if (exp?.type !== 'experience') throw new Error('section manquante');
    exp.items.push({
      id: 'e1',
      poste: 'Contrôleuse de gestion',
      employeur: 'Société Générale',
      lieu: 'Paris',
      debut: '2021-09',
      fin: '',
      enCours: true,
      puces: ['Réduction des délais de clôture de [X %]'],
    });
    expect(cvSchema.parse(cv)).toEqual(cv);
  });
});
