import lz from 'lz-string';
import { describe, expect, it } from 'vitest';
import { encoderOffre, lienApp } from '../../extension/src/format';
import { decoderOffre, texteOffre } from '../../src/features/importOffre/format';

const offre = {
  titre: 'Chef de projet digital',
  entreprise: 'Acme',
  lieu: 'Lyon, Auvergne-Rhône-Alpes',
  description: 'Vous pilotez la refonte du site.\n• Agile\n• SEO',
  url: 'https://www.linkedin.com/jobs/view/123',
};
const forger = (v: unknown) => lz.compressToEncodedURIComponent(JSON.stringify(v));

describe('import d’offre', () => {
  it('relit exactement ce que l’extension encode', () => {
    expect(decoderOffre(encoderOffre(offre))).toEqual(offre);
    const lien = lienApp(offre, 'http://localhost/cv-ats/');
    expect(decoderOffre(lien.split('#/import-offre/')[1] ?? '')).toEqual(offre);
  });

  it('refuse les liens abîmés ou forgés', () => {
    const valide = [1, 'T', 'E', 'L', 'D', 'https://x.fr'];
    expect(decoderOffre(forger(valide))).not.toBeNull();
    expect(decoderOffre('n-importe-quoi')).toBeNull();
    expect(decoderOffre('')).toBeNull();
    expect(decoderOffre(forger({ titre: 'x' }))).toBeNull();
    expect(decoderOffre(forger([2, 'T', 'E', 'L', 'D', '']))).toBeNull();
    expect(decoderOffre(forger([1, 'T', 'E', 'L', '   ', '']))).toBeNull();
    expect(decoderOffre(forger([1, 'x'.repeat(201), 'E', 'L', 'D', '']))).toBeNull();
    expect(decoderOffre(forger([1, 'T', 'E', 'L', 'x'.repeat(50_001), '']))).toBeNull();
    expect(decoderOffre(forger([1, 'T', 'E', 'L', 'D', 'javascript:alert(1)']))).toBeNull();
    expect(decoderOffre(forger([1, 'T', 'E', 'L', 'D', 'https://']))).toBeNull();
    expect(decoderOffre(forger([1, 3, 'E', 'L', 'D', '']))).toBeNull();
    // 7e élément facultatif : le diagnostic, texte borné.
    expect(decoderOffre(forger([...valide, 'diagnostic']))?.diagnostic).toBe('diagnostic');
    expect(decoderOffre(forger([...valide, 3]))).toBeNull();
    expect(decoderOffre(forger([...valide, 'x'.repeat(8001)]))).toBeNull();
    expect(decoderOffre(forger([...valide, 'diagnostic', 'en trop']))).toBeNull();
  });

  it('place le lieu en tête du texte enregistré', () => {
    expect(texteOffre(offre)).toBe(`${offre.lieu}\n\n${offre.description}`);
    expect(texteOffre({ ...offre, lieu: '' })).toBe(offre.description);
  });
});
