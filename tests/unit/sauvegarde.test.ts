import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/db/db';
import { ErreurImport, exporterTout, importerTout } from '../../src/db/sauvegarde';
import { candidatureSchema, creerCv, type Cv } from '../../src/schema';

const T = '2026-01-15T10:00:00.000Z';

function cvComplet(): Cv {
  const cv = creerCv('CV contrôle de gestion FR', 'fr', new Date(T));
  cv.coordonnees = {
    nom: 'Ménélik Exemple',
    titre: 'Contrôleur de gestion',
    email: 'exemple@exemple.fr',
    tel: '+33 6 00 00 00 00',
    ville: 'Lyon',
    linkedin: 'linkedin.com/in/exemple',
    site: '',
    photo: null,
  };
  for (const s of cv.sections) {
    if (s.type === 'experience')
      s.items.push({
        id: 'e1',
        poste: 'Contrôleur de gestion',
        employeur: 'Société Œuvre & Cie',
        lieu: 'Lyon',
        debut: '2020-03',
        fin: '2024-12',
        enCours: false,
        puces: ['Clôtures mensuelles réduites de 8 à 5 jours', 'Pilotage budgétaire : 12 M€'],
      });
    if (s.type === 'competences')
      s.items.push({ id: 'c1', categorie: 'Outils', competences: ['Excel', 'SAP', 'Power BI'] });
  }
  return cv;
}

async function remplir() {
  const cv = cvComplet();
  const cvEn = creerCv('Finance CV', 'en', new Date(T));
  await db.cvs.bulkAdd([cv, cvEn]);
  await db.versions.add({ id: 'v1', cvId: cv.id, libelle: 'Avant adaptation', cv, creeLe: T });
  await db.offres.add({
    id: 'o1',
    titre: 'Contrôleur de gestion H/F',
    entreprise: 'Acme',
    url: 'https://exemple.fr/offre',
    texte: 'Missions : reporting, clôtures, budget.',
    creeLe: T,
  });
  // Forme d'une candidature d'avant la Phase 5 : les champs nouveaux prennent leur valeur par défaut.
  await db.candidatures.add(
    candidatureSchema.parse({
      id: 'k1',
      entreprise: 'Acme',
      poste: 'Contrôleur de gestion',
      statut: 'envoyee',
      offreId: 'o1',
      cvId: cv.id,
      creeLe: T,
      majLe: T,
    }),
  );
  await db.parametres.bulkAdd([
    { cle: 'langueInterface', valeur: 'fr' },
    { cle: 'divers', valeur: { a: [1, 2, { b: null }], c: true } },
  ]);
}

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('export et import JSON', () => {
  it('aller-retour : un export réimporté redonne exactement le même état', async () => {
    await remplir();
    const avant = await exporterTout(new Date(T));
    const texte = JSON.stringify(avant);

    await db.delete();
    await db.open();
    expect(await db.cvs.count()).toBe(0);

    await importerTout(texte);
    const apres = await exporterTout(new Date(T));
    expect(apres).toEqual(avant);
    expect(JSON.stringify(apres)).toBe(texte);
  });

  it('l’import remplace les données existantes', async () => {
    await remplir();
    const sauvegarde = await exporterTout();
    await db.cvs.add(creerCv('En trop', 'fr'));
    await importerTout(sauvegarde);
    expect(await db.cvs.count()).toBe(2);
  });

  it('refuse un JSON illisible sans rien toucher', async () => {
    await remplir();
    await expect(importerTout('{pas du json')).rejects.toBeInstanceOf(ErreurImport);
    expect(await db.cvs.count()).toBe(2);
  });

  it('refuse une sauvegarde invalide sans rien toucher', async () => {
    await remplir();
    const s = await exporterTout();
    const casse = structuredClone(s) as { tables: { cvs: { format: { taillePolice: number } }[] } };
    const premier = casse.tables.cvs[0];
    if (!premier) throw new Error('CV manquant');
    premier.format.taillePolice = 6;
    await expect(importerTout(casse)).rejects.toThrow(/taillePolice/);
    expect(await db.cvs.count()).toBe(2);
    expect(await db.offres.count()).toBe(1);
  });

  it('refuse un fichier d’une autre application', async () => {
    await expect(importerTout({ app: 'autre', tables: {} })).rejects.toBeInstanceOf(ErreurImport);
  });
});

describe('paramètres secrets', () => {
  it('la clé API n’est jamais exportée et survit à un import', async () => {
    await remplir();
    await db.parametres.add({ cle: 'secret.ia.cle', valeur: 'sk-ant-test' });
    const sauvegarde = await exporterTout();
    const texte = JSON.stringify(sauvegarde);
    expect(texte).not.toContain('secret.');
    expect(texte).not.toContain('sk-ant-test');

    await importerTout(texte);
    expect((await db.parametres.get('secret.ia.cle'))?.valeur).toBe('sk-ant-test');
    expect(await db.parametres.get('langueInterface')).toBeDefined();
  });

  it('un fichier contenant un secret ne remplace pas la clé locale', async () => {
    await remplir();
    await db.parametres.add({ cle: 'secret.ia.cle', valeur: 'locale' });
    const sauvegarde = JSON.parse(JSON.stringify(await exporterTout()));
    sauvegarde.tables.parametres.push({ cle: 'secret.ia.cle', valeur: 'piege' });
    await importerTout(JSON.stringify(sauvegarde));
    expect((await db.parametres.get('secret.ia.cle'))?.valeur).toBe('locale');
  });
});
