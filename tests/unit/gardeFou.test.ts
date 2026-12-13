import { describe, expect, it } from 'vitest';
import { absentesDe, nombresDe, protegerNombres, valeurs } from '../../src/ai/gardeFou';

const SOURCE =
  'Réduction des délais de clôture de 8 à 5 jours. Budget de 1 200 000 € (1,2 M€). ' +
  'Équipe de 12 personnes, 03/2019 - 05/2021. TOEIC 945. Taux de 3,5 %. Revenue $2,400,000.';

describe('garde-fou des nombres', () => {
  it('reconnaît les formats FR et EN', () => {
    const n = nombresDe(SOURCE);
    for (const v of ['8', '5', '1200000', '1.2', '12', '2019', '2021', '945', '3.5', '2400000'])
      expect(n.has(v), v).toBe(true);
  });

  it('laisse passer les nombres de la source, quelle que soit leur écriture', () => {
    const t =
      'Délais réduits de 8 à 5 jours, budget 1.200.000 €, 1,2 M€, équipe de 12, taux 3.5 %.';
    expect(protegerNombres(t, SOURCE)).toEqual({ texte: t, remplaces: [] });
  });

  it('remplace par [X] tout nombre inventé', () => {
    const r = protegerNombres('Délais réduits de 40 %, budget de 3 M€ sur 2 ans.', SOURCE);
    expect(r.texte).toBe('Délais réduits de [X] %, budget de [X] M€ sur [X] ans.');
    expect(r.remplaces).toEqual(['40', '3', '2']);
  });

  it('garde les repères [X %] déjà posés par l’IA', () => {
    const r = protegerNombres('Hausse de [X %] du chiffre, [X k€] économisés, 99 clients.', SOURCE);
    expect(r.texte).toBe('Hausse de [X %] du chiffre, [X k€] économisés, [X] clients.');
    expect(r.remplaces).toEqual(['99']);
  });

  it('accepte une période dont chaque partie est connue', () => {
    expect(protegerNombres('De 2019 à 2021 (2019-2021)', SOURCE).remplaces).toEqual([]);
    expect(protegerNombres('2018-2021', SOURCE).remplaces).toEqual(['2018']);
  });

  it('signale les compétences absentes de la source', () => {
    expect(
      absentesDe(['Excel', 'SAP', 'Power BI', 'C++'], 'Maîtrise d’excel et de SAP S/4.'),
    ).toEqual(['Power BI', 'C++']);
  });
});

describe('propriété : aucune sortie protégée ne contient un nombre absent de la source', () => {
  // Générateur pseudo-aléatoire déterministe : le test est reproductible.
  let graine = 42;
  const alea = () => (graine = (graine * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const formes = [
    (n: number) => `${n}`,
    (n: number) => `${n} %`,
    (n: number) => `${n},${Math.floor(alea() * 10)}`,
    (n: number) => `${n}.5`,
    (n: number) => `${n} 000 €`,
    (n: number) => `${n}\u202f000`,
    (n: number) => `0${n % 10}`,
    (n: number) => `[X ${n} %]`,
  ];
  const nombre = () => Math.floor(alea() * 2000);
  const phrase = () =>
    Array.from({ length: 1 + Math.floor(alea() * 4) }, () => {
      const f = formes[Math.floor(alea() * formes.length)] ?? formes[0];
      return `mot ${f?.(nombre())} texte`;
    }).join(', ');

  it('sur 500 couples source/suggestion générés', () => {
    for (let i = 0; i < 500; i++) {
      const source = phrase();
      const { texte } = protegerNombres(phrase(), source);
      const horsRepere = texte.replace(/\[\s*X[^\]]*\]/gi, '');
      const connus = nombresDe(source);
      for (const n of horsRepere.match(/\d+(?:[ \u00a0\u202f.,]\d{3})*(?:[.,]\d+)?/g) ?? [])
        expect(
          valeurs(n).some((v) => connus.has(v)),
          `« ${n} » absent de « ${source} »`,
        ).toBe(true);
    }
  });
});
