import { describe, expect, it } from 'vitest';
import { appliquerModele, metierDuGroupe, MODELES } from '../../src/data/modeles';
import { METIERS } from '../../src/data/competences';
import { cvSchema, creerCv, type Langue } from '../../src/schema';
import { preparerContenu } from '../../src/features/pdf/contenu';

const LANGUES: Langue[] = ['fr', 'en'];

describe('modèles par secteur', () => {
  for (const m of MODELES)
    for (const langue of LANGUES)
      it(`${m.id} (${langue}) : CV valide, ordre respecté, rien d'inventé`, () => {
        const cv = appliquerModele(creerCv('Test', langue), m.id);
        expect(cvSchema.safeParse(cv).success).toBe(true);
        const types = [...cv.sections].sort((a, b) => a.ordre - b.ordre).map((s) => s.type);
        expect(types).toEqual(m.ordre);
        const comp = cv.sections.find((s) => s.type === 'competences');
        expect(comp?.items.map((i) => ('categorie' in i ? i.categorie : ''))).toEqual(
          m.groupes[langue],
        );
        // Les groupes vides n'apparaissent ni dans le PDF ni dans l'aperçu.
        expect(preparerContenu(cv).sections).toEqual([]);
      });

  it('chaque métier proposé existe dans la bibliothèque de compétences', () => {
    for (const m of MODELES)
      if (m.metier) expect(METIERS.some((x) => x.id === m.metier)).toBe(true);
  });

  it('les intitulés de groupes sont uniques entre modèles', () => {
    for (const l of LANGUES) {
      const tous = MODELES.flatMap((m) => m.groupes[l].map((g) => g.toLowerCase()));
      expect(new Set(tous).size).toBe(tous.length);
    }
  });

  it('un groupe issu du modèle préselectionne son métier', () => {
    expect(metierDuGroupe('Outils et ERP', 'fr')).toBe('controle-gestion');
    expect(metierDuGroupe('standards and regulation', 'en')).toBe('audit');
    expect(metierDuGroupe('Mes outils', 'fr')).toBe('');
  });

  it('un modèle inconnu retombe sur le généraliste', () => {
    const cv = creerCv('Test', 'fr');
    expect(appliquerModele(cv, 'inconnu').sections.map((s) => s.type)).toEqual(
      cv.sections.map((s) => s.type),
    );
  });
});
