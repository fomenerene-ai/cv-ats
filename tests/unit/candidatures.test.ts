import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  avecStatut,
  creerCandidature,
  marquerEnvoyee,
  supprimerCandidature,
} from '../../src/db/candidatures';
import { BaseCv, db } from '../../src/db/db';
import { exporterTout, importerTout } from '../../src/db/sauvegarde';
import { devinerOffre } from '../../src/features/candidatures/devinerOffre';
import { creerCv } from '../../src/schema';

const T = new Date('2026-03-02T09:00:00.000Z');

beforeEach(async () => {
  await db.delete();
  await db.open();
});

/** Comparaison octet par octet (IndexedDB simulé rend un Uint8Array d'un autre « realm »). */
function identiques(a: Uint8Array | undefined, b: Uint8Array) {
  return !!a && a.length === b.length && a.every((x, i) => x === b[i]);
}

function octetsPdf(n = 200_000) {
  const o = new Uint8Array(n);
  for (let i = 0; i < n; i++) o[i] = (i * 31 + 7) % 256;
  return o;
}

describe('candidatures', () => {
  it('création : offre enregistrée, statut À postuler, historique daté', async () => {
    const c = await creerCandidature(
      { entreprise: ' Acme ', poste: 'Analyste', url: '', texteOffre: 'Missions…', cvId: null },
      T,
    );
    expect(c.statut).toBe('a_postuler');
    expect(c.entreprise).toBe('Acme');
    expect(c.historique).toEqual([{ statut: 'a_postuler', le: T.toISOString() }]);
    expect((await db.offres.get(c.offreId ?? ""))?.texte).toBe('Missions…');
  });

  it('envoi : PDF stocké à l’octet près, CV figé, relance à J+7', async () => {
    const cv = creerCv('CV', 'fr', T);
    cv.coordonnees.nom = 'Camille';
    await db.cvs.add(cv);
    const c = await creerCandidature(
      { entreprise: 'Acme', poste: 'Analyste', url: '', texteOffre: '', cvId: cv.id },
      T,
    );
    const octets = octetsPdf();
    const e = await marquerEnvoyee(c, { cv, octets, nomFichier: 'Camille_CV.pdf' }, T);
    expect(e.statut).toBe('envoyee');
    expect(e.relanceLe).toBe('2026-03-09');
    expect(e.envoyeeLe).toBe(T.toISOString());

    // Le CV change ensuite : la copie figée et le PDF restent ceux de l'envoi.
    await db.cvs.update(cv.id, { coordonnees: { ...cv.coordonnees, nom: 'Autre' } });
    const piece = await db.pieces.get(e.pieceId ?? "");
    expect(identiques(piece?.octets, octets)).toBe(true);
    expect((await db.versions.get(e.versionId ?? ""))?.cv.coordonnees.nom).toBe('Camille');

    // Un second passage à Envoyée ne remplace pas le PDF d'origine.
    const r = avecStatut(e, 'relance', T);
    const e2 = await marquerEnvoyee(r, { cv, octets: octetsPdf(10), nomFichier: 'x.pdf' }, T);
    expect(e2.pieceId).toBe(e.pieceId);
    expect(await db.pieces.count()).toBe(1);
    expect(e2.historique.map((h) => h.statut)).toEqual([
      'a_postuler',
      'envoyee',
      'relance',
      'envoyee',
    ]);
  });

  it('sauvegarde : le PDF fait l’aller-retour en base64 sans altération', async () => {
    const cv = creerCv('CV', 'fr', T);
    await db.cvs.add(cv);
    const c = await creerCandidature(
      { entreprise: 'Acme', poste: 'Analyste', url: '', texteOffre: '', cvId: cv.id },
      T,
    );
    const octets = octetsPdf();
    const e = await marquerEnvoyee(c, { cv, octets, nomFichier: 'a.pdf' }, T);
    const texte = JSON.stringify(await exporterTout(T));
    await db.delete();
    await db.open();
    await importerTout(texte);
    expect(identiques((await db.pieces.get(e.pieceId ?? ""))?.octets, octets)).toBe(true);
  });

  it('une sauvegarde version 1 (sans pièces) reste importable', async () => {
    const v1 = {
      app: 'cv-ats',
      schemaVersion: 1,
      exporteLe: T.toISOString(),
      tables: {
        cvs: [],
        versions: [],
        offres: [],
        candidatures: [
          {
            id: 'k1',
            entreprise: 'Acme',
            poste: 'Analyste',
            statut: 'envoyee',
            offreId: null,
            cvId: null,
            creeLe: T.toISOString(),
            majLe: T.toISOString(),
          },
        ],
        parametres: [],
      },
    };
    await importerTout(JSON.stringify(v1));
    const k = await db.candidatures.get('k1');
    expect(k?.historique).toEqual([]);
    expect(k?.contact).toEqual({ nom: '', email: '', tel: '' });
  });

  it('suppression : PDF et copie figée partent avec la candidature', async () => {
    const cv = creerCv('CV', 'fr', T);
    const c = await creerCandidature(
      { entreprise: 'Acme', poste: 'A', url: '', texteOffre: '', cvId: cv.id },
      T,
    );
    const e = await marquerEnvoyee(c, { cv, octets: octetsPdf(10), nomFichier: 'a.pdf' }, T);
    await supprimerCandidature(e);
    expect(await db.pieces.count()).toBe(0);
    expect(await db.versions.count()).toBe(0);
    expect(await db.candidatures.count()).toBe(0);
  });
});

describe('migration de la base v2 vers v3', () => {
  it('complète les candidatures existantes sans rien perdre', async () => {
    const nom = 'migration-test';
    const ancienne = new Dexie(nom);
    ancienne.version(2).stores({
      cvs: 'id, majLe',
      versions: 'id, cvId, creeLe',
      offres: 'id, creeLe',
      candidatures: 'id, statut, cvId, offreId, majLe',
      parametres: 'cle',
    });
    await ancienne.open();
    await ancienne.table('candidatures').add({
      id: 'k1',
      entreprise: 'Acme',
      poste: 'Analyste',
      statut: 'entretien',
      offreId: null,
      cvId: null,
      creeLe: T.toISOString(),
      majLe: T.toISOString(),
    });
    ancienne.close();

    const nouvelle = new BaseCv(nom);
    await nouvelle.open();
    const k = await nouvelle.candidatures.get('k1');
    expect(k).toMatchObject({ entreprise: 'Acme', statut: 'entretien', notes: '', pieceId: null });
    expect(await nouvelle.pieces.count()).toBe(0);
    nouvelle.close();
    await Dexie.delete(nom);
  });
});

describe('préremplissage depuis une offre collée', () => {
  it('lit les étiquettes', () => {
    expect(
      devinerOffre('Intitulé du poste : Contrôleur de gestion H/F\nEntreprise : Acme SA\n…'),
    ).toEqual({ poste: 'Contrôleur de gestion H/F', entreprise: 'Acme SA' });
  });
  it('reconnaît « X recrute » et prend la première ligne courte comme poste', () => {
    expect(
      devinerOffre(
        'Groupe Durand recrute\nAuditeur interne (F/H)\nVous rejoindrez une équipe de 12 personnes.',
      ),
    ).toEqual({ poste: 'Auditeur interne (F/H)', entreprise: 'Groupe Durand' });
  });
  it('anglais : « at Company »', () => {
    expect(
      devinerOffre('Senior FP&A Analyst\nJoin our finance team at Northwind Traders.'),
    ).toEqual({ poste: 'Senior FP&A Analyst', entreprise: 'Northwind Traders' });
  });
  it('texte vide', () => {
    expect(devinerOffre('')).toEqual({ poste: '', entreprise: '' });
  });
});
