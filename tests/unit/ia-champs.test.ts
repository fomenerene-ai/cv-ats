import { describe, expect, it } from 'vitest';
import { cvEnTexte } from '../../src/ai/texteCv';
import { estChiffree } from '../../src/features/ats/controles/qualite';
import { proteger } from '../../src/features/ia/suggestions';
import { creerCv } from '../../src/schema';

describe('fonctions IA par champ', () => {
  it('proteger() remplace les nombres absents de la source, garde les repères', () => {
    const r = proteger(
      ['Réduit les délais de 8 à 5 jours (−40 %)', 'Budget de [X k€] géré'],
      'Réduction des délais de 8 à 5 jours',
    );
    expect(r.textes).toEqual([
      'Réduit les délais de 8 à 5 jours (−[X] %)',
      'Budget de [X k€] géré',
    ]);
    expect(r.remplaces).toEqual(['40']);
  });

  it('le texte envoyé à l’IA ne contient ni nom, ni email, ni téléphone, ni liens', () => {
    const cv = creerCv('Test', 'fr');
    cv.coordonnees = {
      ...cv.coordonnees,
      nom: 'Camille Martin',
      titre: 'Contrôleuse de gestion',
      email: 'camille@exemple.fr',
      tel: '06 12 34 56 78',
      linkedin: 'linkedin.com/in/camille',
      site: 'camille.fr',
    };
    const t = cvEnTexte(cv);
    expect(t).toContain('Contrôleuse de gestion');
    for (const interdit of ['Camille', 'exemple.fr', '06 12', 'linkedin', 'camille.fr'])
      expect(t).not.toContain(interdit);
  });

  it('tous les repères [X …] comptent comme puce chiffrée', () => {
    for (const p of ['de [X %]', 'de [X k€]', 'de [X €]', 'en [X jours]', '[X] dossiers'])
      expect(estChiffree(p), p).toBe(true);
    expect(estChiffree('Gestion du budget')).toBe(false);
  });
});
