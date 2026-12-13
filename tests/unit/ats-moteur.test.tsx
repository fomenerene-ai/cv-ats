// @vitest-environment node
import { resolve } from 'node:path';
import { Document, Image, Page, pdf, Text, View } from '@react-pdf/renderer';
import type { ReactElement } from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { analyser } from '../../src/features/ats/analyser';
import { CONFIG_ATS } from '../../src/features/ats/config';
import { comparer } from '../../src/features/ats/correspondance';
import { extraireMotsCles } from '../../src/features/ats/offre';
import { calculerScore, sousScore } from '../../src/features/ats/score';
import { creerConstat, idChamp, type Cible } from '../../src/features/ats/types';
import { genererPdf } from '../../src/features/pdf/generer';
import { enregistrerPolices } from '../../src/features/pdf/polices';
import type { Cv } from '../../src/schema';
import { cvComplet } from '../fixtures/cvs';
import { extraire } from './outilsAts';

beforeAll(() => {
  enregistrerPolices((f) => resolve(__dirname, '../../public/fonts', f));
});

const OFFRE = `Contrôleur de gestion H/F, CDI, Lyon.
Rattaché au DAF, vous pilotez le processus budgétaire et le reporting mensuel.
Missions : élaboration du budget et des prévisions, analyse des écarts, clôtures mensuelles.
Vous construisez les tableaux de bord sous Power BI et animez les revues avec les opérationnels.
Profil : Bac+5 en finance ou école de commerce, 5 ans d'expérience en contrôle de gestion industriel.
Vous maîtrisez Excel, SAP et Power BI. Anglais professionnel. Le reporting mensuel est clé.`;

async function rendre(doc: ReactElement) {
  const blob = await pdf(doc as Parameters<typeof pdf>[0]).toBlob();
  return new Uint8Array(await blob.arrayBuffer());
}

async function analyse(cv: Cv, offre = '') {
  const r = await genererPdf(cv);
  return analyser(cv, await extraire(r.octets), offre);
}

const codes = (a: { constats: { code: string }[] }) => a.constats.map((c) => c.code);

/** PNG 1×1 rouge. */
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
const lignes = (n: number, p: string) =>
  Array.from({ length: n }, (_, i) => (
    <Text key={i} style={{ fontSize: 11 }}>
      {`${p} ligne ${i + 1} contrôle budgétaire`}
    </Text>
  ));

describe('mots-clés de l’offre', () => {
  const mc = extraireMotsCles(OFFRE);
  const libelles = mc.map((m) => m.libelle.toLowerCase());

  it('retient les termes métier, expressions comprises', () => {
    for (const attendu of ['reporting mensuel', 'power bi', 'excel', 'sap', 'tableaux de bord'])
      expect(libelles).toContain(attendu);
  });

  it('écarte mots vides, formules d’offre et verbes à « vous »', () => {
    for (const exclu of ['vous', 'h/f', 'cdi', 'maîtrisez', 'pilotez', 'sous', 'et', 'bac+5'])
      expect(libelles).not.toContain(exclu);
    expect(libelles.some((l) => / et /.test(l))).toBe(false);
  });

  it('classe par poids puis par position, de façon stable', () => {
    for (let i = 1; i < mc.length; i++)
      expect((mc[i - 1] as { poids: number }).poids).toBeGreaterThanOrEqual(
        (mc[i] as { poids: number }).poids,
      );
    expect(extraireMotsCles(OFFRE)).toEqual(mc);
  });

  it('respecte le maximum demandé', () => {
    expect(extraireMotsCles(OFFRE, 5)).toHaveLength(5);
  });
});

describe('correspondance', () => {
  const mc = extraireMotsCles('Power BI. Excel. Reporting mensuel. Python.');

  it('trouve sans tenir compte des accents, de la casse ni du pluriel', () => {
    const c = comparer(mc, 'EXCEL et power bi, reportings mensuels');
    expect(c.trouves.map((m) => m.libelle)).toEqual(
      expect.arrayContaining(['Power BI', 'Excel', 'Reporting mensuel']),
    );
    expect(c.manquants.map((m) => m.libelle)).toEqual(['Python']);
  });

  it('accorde un crédit partiel aux expressions dispersées', () => {
    const c = comparer(
      extraireMotsCles('Reporting mensuel.'),
      'Reporting trimestriel et suivi mensuel',
    );
    expect(c.manquants[0]?.partiel).toBe(true);
    expect(c.taux).toBeCloseTo(CONFIG_ATS.offre.creditPartiel);
  });

  it('signale la sur-optimisation', () => {
    const c = comparer(extraireMotsCles('Excel.'), Array(10).fill('Excel finance').join(' '));
    expect(c.surOptimises.map((m) => m.libelle)).toEqual(['Excel']);
  });
});

describe('score', () => {
  const cible: Cible = { type: 'format', champ: 'modele' };

  it('applique les pénalités par gravité, plancher 0', () => {
    expect(sousScore([])).toBe(100);
    expect(sousScore([creerConstat('a', 'structure', 'critique', cible)])).toBe(60);
    expect(sousScore([creerConstat('a', 'structure', 'majeur', cible)])).toBe(85);
    expect(sousScore([creerConstat('a', 'structure', 'mineur', cible)])).toBe(95);
    const lourds = ['a', 'b', 'c'].map((c) => creerConstat(c, 'structure', 'critique', cible));
    expect(sousScore(lourds)).toBe(0);
  });

  it('pondère 40/30/20/10 avec offre, renormalise sans offre', () => {
    const constats = [creerConstat('a', 'structure', 'critique', cible)];
    const corr = comparer(extraireMotsCles('Excel.'), `Excel ${'finance '.repeat(60)}`);
    const avec = calculerScore(constats, corr);
    expect(avec.global).toBe(Math.round(100 * 0.4 + 60 * 0.3 + 100 * 0.2 + 100 * 0.1));
    const sans = calculerScore(constats, null);
    expect(sans.parCategorie.offre).toBeNull();
    expect(sans.global).toBe(Math.round((60 * 0.3 + 100 * 0.2 + 100 * 0.1) / 0.6));
  });
});

describe('analyse complète', () => {
  it('CV complet FR : aucun constat de structure, score élevé', async () => {
    const a = await analyse(cvComplet('fr'), OFFRE);
    expect(a.constats.filter((c) => c.categorie === 'structure')).toEqual([]);
    expect(a.score.global).toBeGreaterThanOrEqual(80);
    expect(a.texte).toContain('Contrôleur de gestion');
  });

  it('10 analyses identiques donnent le même résultat', async () => {
    const cv = cvComplet('fr');
    const x = await extraire((await genererPdf(cv)).octets);
    const premiere = JSON.stringify(analyser(cv, x, OFFRE));
    for (let i = 0; i < 9; i++) expect(JSON.stringify(analyser(cv, x, OFFRE))).toBe(premiere);
    // Régénération complète du PDF : même résultat aussi
    const autre = await analyse(cv, OFFRE);
    expect(JSON.stringify(autre)).toBe(premiere);
  }, 30_000);

  it('détecte titres non standards, sections vides et coordonnées manquantes', async () => {
    const cv = cvComplet('fr');
    cv.coordonnees.email = '';
    cv.coordonnees.tel = 'abc';
    const exp = cv.sections.find((s) => s.type === 'experience');
    const comp = cv.sections.find((s) => s.type === 'competences');
    if (!exp || !comp) throw new Error('fixture');
    exp.titre = 'Mon parcours';
    comp.items = [];
    const a = await analyse(cv);
    expect(codes(a)).toEqual(
      expect.arrayContaining([
        'titre-non-standard',
        'section-vide',
        'coordonnee-manquante',
        'tel-invalide',
      ]),
    );
    expect(a.constats[0]?.gravite).toBe('critique');
  });

  it('accepte les variantes de titres courantes', async () => {
    const cv = cvComplet('fr');
    const exp = cv.sections.find((s) => s.type === 'experience');
    if (!exp) throw new Error('fixture');
    exp.titre = 'Expériences professionnelles';
    expect(codes(await analyse(cv))).not.toContain('titre-non-standard');
  });

  it('qualité : verbes, chiffres, longueur, pronoms', async () => {
    const cv = cvComplet('fr');
    const exp = cv.sections.find((s) => s.type === 'experience');
    if (exp?.type !== 'experience') throw new Error('fixture');
    const it0 = exp.items[0];
    if (!it0) throw new Error('fixture');
    it0.puces = ['Je gérais les dossiers clients', 'Travail en équipe', 'x'.repeat(300)];
    for (const it of exp.items.slice(1)) it.puces = ['Suivi des dossiers'];
    const a = await analyse(cv);
    expect(codes(a)).toEqual(
      expect.arrayContaining(['puce-sans-verbe', 'puce-longue', 'puces-peu-chiffrees', 'pronoms']),
    );
  });

  it('un repère [X %] compte comme chiffre', async () => {
    const cv = cvComplet('fr');
    for (const s of cv.sections)
      if (s.type === 'experience' || s.type === 'projets')
        for (const it of s.items) it.puces = it.puces.map((p) => `${p.replace(/\d/g, '')} [X %]`);
    expect(codes(await analyse(cv))).not.toContain('puces-peu-chiffrees');
  });

  it('chaque constat cible un champ qui existe dans le CV', async () => {
    const cv = cvComplet('fr');
    cv.coordonnees.nom = '';
    cv.coordonnees.linkedin = '';
    cv.format.formatDate = 'AAAA';
    for (const s of cv.sections) {
      if (s.type === 'experience') {
        const it = s.items[0];
        if (it) Object.assign(it, { poste: '', debut: '', puces: ['Je fais des choses'] });
      }
      if (s.type === 'formation') s.titre = 'Études';
      if (s.type === 'langues') s.items = [];
    }
    const a = await analyse(cv, OFFRE);
    expect(a.constats.length).toBeGreaterThan(5);
    const ids = new Set<string>();
    for (const c of a.constats) {
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(idChamp(c.cible)).toMatch(/^champ-/);
      if (c.cible.type === 'coordonnees') expect(c.cible.champ in cv.coordonnees).toBe(true);
      if (c.cible.type === 'format') expect(c.cible.champ in cv.format).toBe(true);
      if (c.cible.type === 'section') {
        const { sectionId, itemId, champ, index } = c.cible;
        const s = cv.sections.find((x) => x.id === sectionId);
        expect(s, c.id).toBeDefined();
        if (!itemId) expect(['titre', 'visible', 'ajouter']).toContain(champ);
        else {
          const it = (s?.items as Record<string, unknown>[]).find((x) => x.id === itemId);
          expect(it && champ in it, c.id).toBe(true);
          if (index !== undefined) expect(Array.isArray(it?.[champ])).toBe(true);
        }
      }
    }
  });

  it('profils : Taleo demande le format « mois AAAA », sources affichées', async () => {
    const cv = cvComplet('fr');
    cv.format.formatDate = 'MM/AAAA';
    const a = await analyse(cv);
    const taleo = a.profils.find((p) => p.id === 'taleo');
    expect(taleo?.regles.find((r) => r.id === 'dates-mois-annee')?.etat).toBe('ko');
    expect(taleo?.regles.every((r) => r.source.nature === 'tierce')).toBe(true);
    const gh = a.profils.find((p) => p.id === 'greenhouse');
    expect(gh?.conformite).toBe(1);
    expect(gh?.regles.every((r) => r.source.url.startsWith('https://support.greenhouse.io'))).toBe(
      true,
    );
  });
});

describe('PDF piégés', () => {
  it('deux colonnes : remontée détectée, constat critique', async () => {
    const octets = await rendre(
      <Document>
        <Page size="A4" style={{ padding: 40, flexDirection: 'row' }}>
          <View style={{ width: '50%' }}>{lignes(20, 'Gauche')}</View>
          <View style={{ width: '50%' }}>{lignes(20, 'Droite')}</View>
        </Page>
      </Document>,
    );
    const x = await extraire(octets);
    expect(x.remontees).toBeGreaterThan(0);
    const a = analyser(cvComplet('fr'), x);
    expect(a.constats.find((c) => c.code === 'colonnes')?.gravite).toBe('critique');
  });

  it('en-tête et pied répétés sur plusieurs pages', async () => {
    const octets = await rendre(
      <Document>
        <Page size="A4" style={{ padding: 40 }}>
          <Text fixed style={{ position: 'absolute', top: 8, left: 40, fontSize: 10 }}>
            Jean Exemple, jean@exemple.fr
          </Text>
          {lignes(120, 'Corps')}
          <Text fixed style={{ position: 'absolute', bottom: 8, left: 40, fontSize: 10 }}>
            Page de pied
          </Text>
        </Page>
      </Document>,
    );
    const x = await extraire(octets);
    expect(x.pages).toBeGreaterThan(1);
    expect(x.lignesRepetees).toContain('Jean Exemple, jean@exemple.fr');
    expect(x.lignesEnMarge.length).toBeGreaterThan(0);
    expect(codes(analyser(cvComplet('fr'), x))).toContain('entete-pied');
  });

  it('image non prévue et police trop petite', async () => {
    const octets = await rendre(
      <Document>
        <Page size="A4" style={{ padding: 40 }}>
          <Image src={PNG} style={{ width: 20, height: 20 }} />
          <Text style={{ fontSize: 8 }}>Texte minuscule</Text>
          {lignes(5, 'Corps')}
        </Page>
      </Document>,
    );
    const x = await extraire(octets);
    expect(x.images).toBe(1);
    const a = analyser(cvComplet('fr'), x);
    expect(codes(a)).toEqual(expect.arrayContaining(['images', 'police-petite']));
    expect(a.profils.find((p) => p.id === 'workday')?.regles[0]?.etat).toBe('ko');
  });

  it('PDF sans texte : constat critique', async () => {
    const octets = await rendre(
      <Document>
        <Page size="A4">
          <Image src={PNG} style={{ width: 400, height: 600 }} />
        </Page>
      </Document>,
    );
    const a = analyser(cvComplet('fr'), await extraire(octets));
    expect(codes(a)).toContain('pdf-sans-texte');
  });

  it('formats de date mélangés dans le texte', async () => {
    const octets = await rendre(
      <Document>
        <Page size="A4" style={{ padding: 40 }}>
          <Text style={{ fontSize: 11 }}>Comptable, 03/2019 - 05/2021</Text>
          <Text style={{ fontSize: 11 }}>Auditeur, mars 2017 - février 2019</Text>
          {lignes(5, 'Corps')}
        </Page>
      </Document>,
    );
    expect(codes(analyser(cvComplet('fr'), await extraire(octets)))).toContain('dates-heterogenes');
  });
});
