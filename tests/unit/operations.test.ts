import { describe, expect, it } from 'vitest';
import {
  ajouterItem,
  ajouterSectionPerso,
  changerLangueCv,
  deplacerItem,
  deplacerSection,
  dupliquerCv,
  dupliquerItem,
  majItem,
  sectionsTriees,
  supprimerItem,
  supprimerSection,
  titreNonStandard,
} from '../../src/features/editeur/operations';
import { creerCv, cvSchema } from '../../src/schema';

const exp = (cv: ReturnType<typeof creerCv>) => {
  const s = cv.sections.find((x) => x.type === 'experience');
  if (s?.type !== 'experience') throw new Error();
  return s;
};

describe('opérations de l’éditeur', () => {
  it('déplace une section et renumérote l’ordre', () => {
    const cv = creerCv('x', 'fr');
    const avant = sectionsTriees(cv).map((s) => s.type);
    const apres = sectionsTriees(deplacerSection(cv, 2, 0));
    expect(apres.map((s) => s.type)).toEqual([avant[2], avant[0], avant[1], ...avant.slice(3)]);
    expect(apres.map((s) => s.ordre)).toEqual(apres.map((_, i) => i));
  });

  it('ajoute, modifie, duplique, déplace et supprime des éléments', () => {
    let cv = creerCv('x', 'fr');
    const sid = exp(cv).id;
    cv = ajouterItem(cv, sid);
    cv = ajouterItem(cv, sid);
    const [a, b] = exp(cv).items;
    if (!a || !b) throw new Error();
    cv = majItem<'experience'>(cv, sid, a.id, { poste: 'Analyste' });
    cv = dupliquerItem(cv, sid, a.id);
    expect(exp(cv).items.map((i) => i.poste)).toEqual(['Analyste', 'Analyste', '']);
    expect(new Set(exp(cv).items.map((i) => i.id)).size).toBe(3);
    cv = deplacerItem(cv, sid, 2, 0);
    expect(exp(cv).items[0]?.id).toBe(b.id);
    cv = supprimerItem(cv, sid, b.id);
    expect(exp(cv).items).toHaveLength(2);
    expect(cvSchema.safeParse(cv).success).toBe(true);
  });

  it('ajoute puis supprime une section personnalisée', () => {
    let cv = creerCv('x', 'fr');
    cv = ajouterSectionPerso(cv, 'Bénévolat');
    const perso = sectionsTriees(cv).at(-1);
    expect(perso?.type).toBe('custom');
    expect(perso?.titre).toBe('Bénévolat');
    cv = supprimerSection(cv, perso?.id ?? '');
    expect(cv.sections.some((s) => s.type === 'custom')).toBe(false);
    expect(cvSchema.safeParse(cv).success).toBe(true);
  });

  it('signale un titre non standard', () => {
    const s = exp(creerCv('x', 'fr'));
    expect(titreNonStandard(s, 'fr')).toBeNull();
    expect(titreNonStandard({ ...s, titre: 'Mon parcours' }, 'fr')).toBe(
      'Expérience professionnelle',
    );
  });

  it('change la langue et traduit seulement les titres standards', () => {
    let cv = creerCv('x', 'fr');
    const f = cv.sections.find((s) => s.type === 'formation');
    cv = { ...cv, sections: cv.sections.map((s) => (s === f ? { ...s, titre: 'Études' } : s)) };
    const en = changerLangueCv(cv, 'en');
    expect(exp(en).titre).toBe('Experience');
    expect(en.sections.find((s) => s.type === 'formation')?.titre).toBe('Études');
  });

  it('duplique un CV de façon indépendante', () => {
    const cv = creerCv('Original', 'fr');
    const copie = dupliquerCv(cv, 'Copie');
    expect(copie.id).not.toBe(cv.id);
    exp(copie).titre = 'modifié';
    expect(exp(cv).titre).toBe('Expérience professionnelle');
  });
});
