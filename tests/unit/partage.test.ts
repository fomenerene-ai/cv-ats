import lz from 'lz-string';
import { describe, expect, it } from 'vitest';
import { preparerContenu, texteLineaire } from '../../src/features/pdf/contenu';
import { CONTACTS_PARTAGEABLES, decoder, encoder } from '../../src/features/partage/lien';
import { cvComplet } from '../fixtures/cvs';

const tous = new Set(CONTACTS_PARTAGEABLES);

describe('lien de partage', () => {
  it('aller-retour : même texte que le PDF, photo exclue', () => {
    for (const l of ['fr', 'en'] as const) {
      const cv = cvComplet(l);
      cv.coordonnees.photo = 'data:image/png;base64,AAAA';
      cv.format.photo = true;
      const donnees = encoder(cv, tous);
      console.log('LONGUEUR', l, donnees.length);
      const lu = decoder(donnees);
      expect(lu).not.toBeNull();
      expect(lu?.coordonnees.photo).toBeNull();
      expect(lu?.format.photo).toBe(false);
      cv.format.photo = false;
      expect(texteLineaire(preparerContenu(lu ?? cv))).toEqual(texteLineaire(preparerContenu(cv)));
    }
  });

  it('les coordonnées décochées ne sont pas dans le lien', () => {
    const cv = cvComplet('fr');
    const donnees = encoder(cv, new Set(['ville']));
    const json = lz.decompressFromEncodedURIComponent(donnees);
    expect(json).not.toContain('menelik.exemple@exemple.fr');
    expect(json).not.toContain('+33 6');
    expect(json).not.toContain('linkedin.com');
    expect(decoder(donnees)?.coordonnees.ville).toBe('Lyon, France');
  });

  it('sections masquées exclues', () => {
    const cv = cvComplet('fr');
    const interets = cv.sections.find((s) => s.type === 'interets');
    if (interets) interets.visible = false;
    expect(decoder(encoder(cv, tous))?.sections.some((s) => s.type === 'interets')).toBe(false);
  });

  it('un lien abîmé ou forgé donne null, jamais un CV partiel', () => {
    const bon = encoder(cvComplet('fr'), tous);
    expect(decoder(bon.slice(0, -20))).toBeNull();
    expect(decoder('n-importe-quoi')).toBeNull();
    expect(
      decoder(lz.compressToEncodedURIComponent('[1,"fr","x",{},[],[[1,"T",[["<script>",1]]]]]')),
    ).toBeNull();
    expect(decoder(lz.compressToEncodedURIComponent(JSON.stringify([2])))).toBeNull();
  });
});
