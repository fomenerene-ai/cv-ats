// @vitest-environment node
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { versCv } from '../../src/features/import/brut';
import { lireDate, trouverPlage } from '../../src/features/import/dates';
import { structurerLocal } from '../../src/features/import/local';
import { verifierPresence } from '../../src/features/import/verifier';
import { genererPdf } from '../../src/features/pdf/generer';
import { enregistrerPolices } from '../../src/features/pdf/polices';
import { cvComplet } from '../fixtures/cvs';
import { cvWordAttendu, TEXTE_WORD } from '../fixtures/cvTexte';
import { extraire } from './outilsAts';
import { precision } from './outilsImport';

beforeAll(() => enregistrerPolices((f) => resolve(__dirname, '../../public/fonts', f)));

describe('dates importées', () => {
  it.each([
    ['09/2021', '2021-09'],
    ['Sept. 2021', '2021-09'],
    ['février 2020', '2020-02'],
    ['Jan 2017', '2017-01'],
    ['2015', '2015'],
    ['2019-06', '2019-06'],
  ])('%s', (a, b) => expect(lireDate(a)).toBe(b));

  it('plages', () => {
    expect(trouverPlage("Acme | Lyon | 09/2021 - Aujourd'hui")).toMatchObject({
      debut: '2021-09',
      fin: '',
      enCours: true,
      reste: 'Acme | Lyon',
    });
    expect(trouverPlage('Jan 2017 – Aug 2021')).toMatchObject({ debut: '2017-01', fin: '2021-08' });
    expect(trouverPlage('Anglais : C1 (TOEIC 945)')).toBeNull();
  });
});

describe('import local d’un PDF exporté par l’app', () => {
  for (const langue of ['fr', 'en'] as const)
    it(`${langue} : au moins 90 % des champs bien placés`, async () => {
      const ref = cvComplet(langue);
      const x = await extraire((await genererPdf(ref)).octets);
      const brut = structurerLocal(x.lignes.map((l) => l.texte));
      expect(brut.langue).toBe(langue);
      const p = precision(ref, versCv(brut, 'Import'));
      console.log(
        langue,
        Math.round(p.taux * 1000) / 10,
        '%',
        p.total,
        'champs\n',
        p.ecarts.join('\n '),
      );
      expect(p.taux).toBeGreaterThanOrEqual(0.9);
    }, 60_000);
});

describe('import local d’un CV au format Word quelconque', () => {
  it('au moins 90 % des champs bien placés', () => {
    const brut = structurerLocal(TEXTE_WORD.split('\n'));
    expect(brut.langue).toBe('fr');
    const p = precision(cvWordAttendu(), versCv(brut, 'Import'));
    console.log(
      'word',
      Math.round(p.taux * 1000) / 10,
      '%',
      p.total,
      'champs\n',
      p.ecarts.join('\n '),
    );
    expect(p.taux).toBeGreaterThanOrEqual(0.9);
  });
});

describe('garde-fou de l’import par l’IA', () => {
  it('retire et signale toute valeur absente du fichier', () => {
    const brut = structurerLocal(TEXTE_WORD.split('\n'));
    const exp = brut.sections.find((s) => s.type === 'experience')?.elements[0];
    if (!exp) throw new Error('expérience absente');
    exp.puces.push('Réduction des coûts de 30 %');
    exp.sousTitre = 'Grant & Co';
    brut.coordonnees.tel = '07 00 00 00 00';
    exp.debut = '1999-01';
    const r = verifierPresence(brut, TEXTE_WORD);
    expect(r.signales.map((s) => s.valeur)).toEqual([
      '07 00 00 00 00',
      '1999-01',
      'Réduction des coûts de 30 %',
    ]);
    const e = r.brut.sections.find((s) => s.type === 'experience')?.elements[0];
    expect(e?.sousTitre).toBe('Grant & Co');
    expect(e?.puces).toHaveLength(2);
    expect(r.brut.coordonnees.tel).toBe('');
  });

  it('accepte les lignes recollées et la ponctuation différente', () => {
    const brut = structurerLocal(TEXTE_WORD.split('\n'));
    expect(verifierPresence(brut, TEXTE_WORD).signales).toEqual([]);
  });
});
