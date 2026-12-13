// @vitest-environment node
import { resolve } from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { beforeAll, describe, expect, it } from 'vitest';
import { promptEntretien, schemaEntretien } from '../../src/ai/prompts/candidature';
import { REGLE_VERITE } from '../../src/ai/prompts/commun';
import { rendreEntretien } from '../../src/features/export/entretienPdf';
import { ficheEntretien } from '../../src/features/candidatures/entretien';
import { enregistrerPolices } from '../../src/features/pdf/polices';
import { cvComplet } from '../fixtures/cvs';

beforeAll(() => {
  enregistrerPolices((f) => resolve(__dirname, '../../public/fonts', f));
});

const SOURCE =
  "CV : clôtures réduites de 8 à 5 jours. Budget de 12 M€.\nNotes : j'aime l'industrie.";

const reponse = schemaEntretien.parse({
  questions: [
    {
      question: 'Vous avez 5 ans de pratique de SAP, comme demandé ?',
      pourquoi: "L'offre exige 5 ans de SAP.",
      situation: 'Clôtures trop longues',
      tache: 'Réduire les délais',
      action: 'Refonte du calendrier avec 3 équipes',
      resultat: 'Clôtures de 8 à 5 jours, 40 % de temps gagné',
      conseil: '',
    },
    {
      question: 'Parlez-moi d’un projet de consolidation IFRS.',
      pourquoi: 'Exigence de l’offre absente du CV.',
      situation: '',
      tache: '',
      action: '',
      resultat: '',
      conseil: 'Aucun exemple dans le CV : préparez un cas réel ou dites-le franchement.',
    },
  ],
  remarques: [],
});

describe("préparation d'entretien", () => {
  it('le prompt porte la règle de vérité et interdit les faits tirés de l’offre', () => {
    expect(promptEntretien.systeme).toContain(REGLE_VERITE);
    expect(promptEntretien.systeme).toMatch(/jamais à fournir des faits sur le candidat/);
    expect(
      promptEntretien.message({
        langue: 'fr',
        ton: 'sobre',
        poste: 'Contrôleur',
        entreprise: 'Acme',
        cv: 'cv',
        offre: 'offre',
        notes: '',
      }),
    ).toContain('<offre>');
  });

  it('pistes protégées : un nombre absent du CV et des notes devient [X]', () => {
    const f = ficheEntretien(reponse, 'fr', SOURCE);
    // Questions et attentes peuvent citer l'offre : non modifiées.
    expect(f.texte).toContain('1. Vous avez 5 ans de pratique de SAP, comme demandé ?');
    expect(f.texte).toContain("Ce qui est évalué : L'offre exige 5 ans de SAP.");
    // Pistes : 8 et 5 viennent du CV ; 3 et 40 % non.
    expect(f.texte).toContain('Résultat : Clôtures de 8 à 5 jours, [X] % de temps gagné');
    expect(f.texte).toMatch(/Action : Refonte du calendrier avec \[X\] équipes/);
    expect(f.remplaces).toHaveLength(2);
  });

  it('sans exemple pertinent : pas de piste, un conseil', () => {
    const f = ficheEntretien(reponse, 'en', SOURCE);
    const bloc2 = f.texte.split('\n\n')[1] ?? '';
    expect(bloc2).toMatch(/^2\. /);
    expect(bloc2).not.toMatch(/Situation|Action|Result/);
    expect(bloc2).toContain('To prepare : Aucun exemple');
  });

  it('PDF de révision : texte lisible, questions conservées', async () => {
    const cv = cvComplet('fr');
    const f = ficheEntretien(reponse, 'fr', SOURCE);
    const octets = await rendreEntretien(
      'Préparation d’entretien : Contrôleur, Acme',
      f.texte,
      cv.format,
      'fr',
    );
    const doc = await getDocument({ data: octets.slice(), useSystemFonts: false }).promise;
    const texte = (await (await doc.getPage(1)).getTextContent()).items
      .map((i) => (i as TextItem).str)
      .join(' ');
    expect(texte.replace(/\s+/g, '')).toContain(
      'Parlez-moid’unprojetdeconsolidationIFRS.'.replace(/\s+/g, ''),
    );
    expect(texte).toContain('Préparation d’entretien');
  });
});
