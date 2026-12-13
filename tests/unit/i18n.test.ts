import { describe, expect, it } from 'vitest';
import fr from '../../src/i18n/fr.json';
import en from '../../src/i18n/en.json';

function cles(obj: object, prefixe = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? cles(v, `${prefixe}${k}.`) : [`${prefixe}${k}`],
  );
}

describe('traductions', () => {
  it('fr.json et en.json ont exactement les mêmes clés', () => {
    expect(cles(en).sort()).toEqual(cles(fr).sort());
  });

  it('aucune valeur vide', () => {
    const valeurs = (o: object): string[] =>
      Object.values(o).flatMap((v) => (typeof v === 'object' ? valeurs(v) : [v]));
    for (const v of [...valeurs(fr), ...valeurs(en)]) expect(v.trim()).not.toBe('');
  });

  it('aucun tiret cadratin ou demi-cadratin dans les textes', () => {
    expect(JSON.stringify(fr) + JSON.stringify(en)).not.toMatch(/[–—]/);
  });
});
