import { describe, expect, it } from 'vitest';
import { cvEnTexte } from '../../src/ai/texteCv';
import { comparer } from '../../src/features/ats/correspondance';
import { motsClesDepuisIa } from '../../src/features/ats/offre';
import {
  appliquerBlocs,
  blocsAdaptation,
  cvTraduit,
  entreesTraduction,
} from '../../src/features/ia/global';
import { creerCv, offreSchema, type Cv } from '../../src/schema';

function cvTest(): Cv {
  const cv = creerCv('Base', 'fr');
  cv.coordonnees.titre = 'Contrôleur de gestion';
  for (const s of cv.sections) {
    if (s.type === 'experience')
      s.items.push({
        id: 'e1',
        poste: 'Contrôleur de gestion',
        employeur: 'Acme',
        lieu: 'Lyon',
        debut: '2021-09',
        fin: '',
        enCours: true,
        puces: ['Réduction des délais de clôture de 8 à 5 jours', 'Suivi du budget'],
      });
    if (s.type === 'competences')
      s.items.push({ id: 'c1', categorie: 'Outils', competences: ['Excel', 'PowerBI'] });
    if (s.type === 'profil') s.items.push({ id: 'p1', texte: 'Contrôleur de gestion.' });
  }
  return cv;
}

describe('adaptation à une offre', () => {
  const cv = cvTest();
  const texte = cvEnTexte(cv);
  const r = {
    titre: 'Contrôleur de gestion industriel',
    profil: 'Contrôleur de gestion, 10 ans d’expérience.',
    experiences: [
      { id: 'e1', puces: ['Pilotage du budget', 'Clôtures réduites de 8 à 5 jours'] },
      { id: 'inconnu', puces: ['Inventé'] },
    ],
    competences: [{ id: 'c1', competences: ['Power BI', 'Excel', 'SAP'] }],
    remarques: [],
  };
  const blocs = blocsAdaptation(cv, texte, r, { titre: 'Titre', profil: 'Profil' });

  it('remplace les chiffres de l’offre ou inventés par [X], ignore les éléments inconnus', () => {
    const profil = blocs.find((b) => b.cle === 'profil:p1');
    expect(profil?.apres).toBe('Contrôleur de gestion, [X] ans d’expérience.');
    expect(profil?.remplaces).toEqual(['10']);
    expect(blocs.some((b) => b.cle.includes('inconnu'))).toBe(false);
  });

  it('signale une compétence absente du CV', () => {
    const comp = blocs.find((b) => b.cle === 'comp:c1');
    expect(comp?.absentes).toEqual(['SAP']);
  });

  it('crée une copie : le CV d’origine reste intact', () => {
    const avant = structuredClone(cv);
    const copie = appliquerBlocs(cv, blocs, 'Adapté', 'o1');
    expect(cv).toEqual(avant);
    expect(copie.id).not.toBe(cv.id);
    expect(copie.offreLiee).toBe('o1');
    expect(copie.coordonnees.titre).toBe('Contrôleur de gestion industriel');
    const exp = copie.sections.find((s) => s.type === 'experience')?.items[0];
    expect(exp && 'puces' in exp && exp.puces).toEqual([
      'Pilotage du budget',
      'Clôtures réduites de 8 à 5 jours',
    ]);
  });

  it('refuse une expérience dont le nombre de puces change', () => {
    const b = blocsAdaptation(
      cv,
      texte,
      { ...r, experiences: [{ id: 'e1', puces: ['Une seule puce'] }] },
      { titre: 'T', profil: 'P' },
    );
    expect(b.some((x) => x.cle === 'exp:e1')).toBe(false);
  });
});

describe('traduction', () => {
  const cv = cvTest();
  const entrees = entreesTraduction(cv);

  it('n’envoie ni employeur, ni lieu, ni dates', () => {
    const v = entrees.map((e) => e.v).join('|');
    expect(v).not.toContain('Acme');
    expect(v).not.toContain('Lyon');
    expect(v).not.toContain('2021');
  });

  it('nouveau CV en anglais, garde-fou sur chaque valeur, clés inconnues ignorées', () => {
    const tr = entrees.map((e) => ({
      k: e.k,
      v: e.v.startsWith('Réduction') ? 'Cut closing time from 8 to 4 days' : `EN ${e.v}`,
    }));
    tr.push({ k: 'pirate.cle', v: 'Inventé' });
    const { cv: en, blocs } = cvTraduit(cv, 'en', tr, 'Base (EN)');
    expect(en.langue).toBe('en');
    expect(en.format.photo).toBe(false);
    expect(en.id).not.toBe(cv.id);
    const exp = en.sections.find((s) => s.type === 'experience');
    expect(exp?.titre).toBe('Experience');
    const puces = exp?.items[0] && 'puces' in exp.items[0] ? exp.items[0].puces : [];
    expect(puces[0]).toBe('Cut closing time from 8 to [X] days');
    expect(blocs.some((b) => b.remplaces.includes('4'))).toBe(true);
    expect(JSON.stringify(en)).not.toContain('Inventé');
    expect(cv.langue).toBe('fr');
  });
});

describe('mots-clés enrichis', () => {
  it('un synonyme présent dans le CV compte comme trouvé', () => {
    const mots = motsClesDepuisIa([
      { terme: 'Power BI', synonymes: ['PowerBI'], importance: 'haute' },
      { terme: 'SAP', synonymes: [], importance: 'moyenne' },
    ]);
    const c = comparer(mots, 'Outils : Excel, PowerBI');
    expect(c.trouves.map((m) => m.libelle)).toEqual(['Power BI']);
    expect(c.manquants.map((m) => m.libelle)).toEqual(['SAP']);
  });

  it('une offre sans mots-clés IA reste valide (ancien export)', () => {
    const o = {
      id: 'o',
      titre: '',
      entreprise: '',
      url: '',
      texte: 'x',
      creeLe: '2026-01-01T00:00:00.000Z',
    };
    expect(offreSchema.safeParse(o).success).toBe(true);
  });
});
