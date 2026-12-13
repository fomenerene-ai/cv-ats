import { beforeEach, describe, expect, it } from 'vitest';
import {
  chiffrer,
  dechiffrer,
  ErreurMotDePasse,
  ITERATIONS,
  lireEnveloppe,
} from '../../src/db/chiffrement';
import { db } from '../../src/db/db';
import { exporterTout, fichierChiffre, importerTout } from '../../src/db/sauvegarde';
import { creerCv } from '../../src/schema';

const RAPIDE = 100_000;

describe('sauvegarde chiffrée', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });

  it('aller-retour exact, accents et emoji compris', async () => {
    const texte = 'Clôtures réduites de 8 à 5 jours 🚀 '.repeat(50);
    const e = await chiffrer(texte, 'cheval-agrafe', RAPIDE);
    expect(e.donnees).not.toContain('Clôtures');
    expect(await dechiffrer(e, 'cheval-agrafe')).toBe(texte);
  });

  it('sel et IV neufs à chaque chiffrement', async () => {
    const a = await chiffrer('x', 'motdepasse', RAPIDE);
    const b = await chiffrer('x', 'motdepasse', RAPIDE);
    expect(a.kdf.sel).not.toBe(b.kdf.sel);
    expect(a.iv).not.toBe(b.iv);
    expect(a.donnees).not.toBe(b.donnees);
  });

  it('mauvais mot de passe ou fichier modifié : refus explicite', async () => {
    const e = await chiffrer('secret', 'bon-mot-de-passe', RAPIDE);
    await expect(dechiffrer(e, 'mauvais-mot-de-passe')).rejects.toBeInstanceOf(ErreurMotDePasse);
    const octets = atob(e.donnees);
    const altere = btoa(String.fromCharCode(octets.charCodeAt(0) ^ 1) + octets.slice(1));
    await expect(dechiffrer({ ...e, donnees: altere }, 'bon-mot-de-passe')).rejects.toBeInstanceOf(
      ErreurMotDePasse,
    );
  });

  it('reconnaît une enveloppe, pas une sauvegarde en clair', async () => {
    const e = await chiffrer('x', 'motdepasse', RAPIDE);
    expect(lireEnveloppe(JSON.parse(JSON.stringify(e)))).toEqual(e);
    expect(lireEnveloppe(await exporterTout())).toBeNull();
    expect(lireEnveloppe({ ...e, kdf: { ...e.kdf, iterations: 10 } })).toBeNull();
    expect(lireEnveloppe(null)).toBeNull();
  });

  it('fichier de transfert : 600 000 itérations, restauration identique', async () => {
    await db.cvs.add(creerCv('CV transfert', 'fr', new Date('2026-01-15T10:00:00.000Z')));
    const maintenant = new Date('2026-02-01T09:00:00.000Z');
    const avant = await exporterTout(maintenant);
    const f = await fichierChiffre('cheval-agrafe', maintenant);
    expect(f.name).toBe('cv-ats-transfert-2026-02-01.json');
    const e = lireEnveloppe(JSON.parse(await f.text()));
    expect(e?.kdf.iterations).toBe(ITERATIONS);
    expect(await f.text()).not.toContain('CV transfert');

    if (!e) throw new Error('enveloppe attendue');
    await db.cvs.clear();
    await importerTout(await dechiffrer(e, 'cheval-agrafe'));
    expect(await exporterTout(maintenant)).toEqual(avant);
  });
});
