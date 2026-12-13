import { describe, expect, it } from 'vitest';
import { formaterDate, formaterPeriode } from '../../src/features/pdf/dates';
import { nomFichierPdf } from '../../src/features/pdf/nomFichier';
import { etapesAjustement, premierQuiTient } from '../../src/features/pdf/reglages';
import { creerCv } from '../../src/schema';

describe('dates', () => {
  it('trois formats', () => {
    expect(formaterDate('2021-09', 'MM/AAAA', 'fr')).toBe('09/2021');
    expect(formaterDate('2021-09', 'mois AAAA', 'fr')).toBe('sept. 2021');
    expect(formaterDate('2021-09', 'mois AAAA', 'en')).toBe('Sep 2021');
    expect(formaterDate('2021-09', 'AAAA', 'fr')).toBe('2021');
    expect(formaterDate('2021', 'MM/AAAA', 'fr')).toBe('2021');
    expect(formaterDate('', 'MM/AAAA', 'fr')).toBe('');
  });

  it('périodes', () => {
    expect(formaterPeriode('2021-09', '', true, 'MM/AAAA', 'fr')).toBe("09/2021 - Aujourd'hui");
    expect(formaterPeriode('2021-09', '2024-12', false, 'mois AAAA', 'en')).toBe(
      'Sep 2021 - Dec 2024',
    );
    expect(formaterPeriode('2020', '2020', false, 'AAAA', 'fr')).toBe('2020');
    expect(formaterPeriode('', '2020', false, 'AAAA', 'fr')).toBe('2020');
  });
});

describe('nom du fichier', () => {
  it('Prenom_Nom_CV_Poste.pdf sans accents', () => {
    const cv = creerCv('x', 'fr');
    cv.coordonnees.nom = 'Ménélik Œuvré';
    cv.coordonnees.titre = 'Contrôleur de gestion';
    expect(nomFichierPdf(cv)).toBe('Menelik_OEuvre_CV_Controleur_de_gestion.pdf');
  });

  it('repli sur le nom du CV', () => {
    expect(nomFichierPdf(creerCv('Mon CV', 'fr'))).toBe('Mon_CV_CV.pdf');
  });
});

describe('ajustement', () => {
  it('ordre imposé : espacement, puis interligne, puis police jusqu’à 10 pt', () => {
    const f = { ...creerCv('x', 'fr').format, interligne: 1.15, taillePolice: 11 };
    const e = etapesAjustement(f);
    const iInterligne = e.findIndex((r) => r.interligne < 1.15);
    const iPolice = e.findIndex((r) => r.taillePolice < 11);
    expect(e.slice(0, iInterligne).every((r) => r.taillePolice === 11)).toBe(true);
    expect(iInterligne).toBeLessThan(iPolice);
    expect(e.at(-1)).toEqual({ espacement: 0.5, interligne: 1, taillePolice: 10 });
    expect(e.every((r) => r.taillePolice >= 10)).toBe(true);
  });

  it('recherche dichotomique : premier qui tient, peu d’essais', async () => {
    const etapes = Array.from({ length: 20 }, (_, i) => i);
    let essais = 0;
    const i = await premierQuiTient(etapes, async (x) => (essais++, x >= 13));
    expect(i).toBe(13);
    expect(essais).toBeLessThanOrEqual(7);
    expect(await premierQuiTient(etapes, async () => false)).toBe(-1);
    expect(await premierQuiTient(etapes, async () => true)).toBe(0);
  });
});
