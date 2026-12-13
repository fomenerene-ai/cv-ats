import { describe, expect, it } from 'vitest';
import { METIERS } from '../../src/data/competences';
import { suggestions } from '../../src/features/competences/suggestions';

describe('bibliothèque de compétences', () => {
  it('chaque métier a des compétences FR et EN, sans doublon', () => {
    expect(METIERS.length).toBeGreaterThanOrEqual(5);
    for (const m of METIERS) {
      for (const l of ['fr', 'en'] as const) {
        expect(m.competences[l].length).toBeGreaterThan(10);
        expect(new Set(m.competences[l]).size).toBe(m.competences[l].length);
      }
    }
  });

  it('exclut les compétences déjà présentes, sans tenir compte des accents ni de la casse', () => {
    const s = suggestions('controle-gestion', 'fr', ['controle budgetaire', 'POWER BI']);
    expect(s).not.toContain('Contrôle budgétaire');
    expect(s).not.toContain('Power BI');
    expect(s).toContain('Tableaux de bord');
  });

  it('métier inconnu : aucune suggestion', () => {
    expect(suggestions('inconnu', 'fr', [])).toEqual([]);
  });
});
