// @vitest-environment node
import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { versCv } from '../../src/features/import/brut';
import { ErreurImport } from '../../src/features/import/lecture';
import {
  dateLinkedIn,
  lireArchiveLinkedIn,
  lireCsv,
  structurerLinkedIn,
  TAILLE_MAX_ARCHIVE,
} from '../../src/features/import/linkedin';
import { cvSchema } from '../../src/schema';
import { archive, CSV_LINKEDIN } from '../fixtures/linkedin';

const code = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    return e instanceof ErreurImport ? e.code : 'autre';
  }
  return null;
};

describe('lecteur CSV', () => {
  it('guillemets, guillemets doublés, retours à la ligne et fins de ligne Windows', () => {
    expect(lireCsv('a,b\r\n"x, y","il dit ""oui""\nsuite"\r\n,\r\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'il dit "oui"\nsuite'],
    ]);
  });
});

describe('dates LinkedIn', () => {
  it.each([
    ['2015-09-01', '2015-09'],
    ['Mar 2021', '2021-03'],
    ['janv. 2020', '2020-01'],
    ['2019', '2019'],
    ['', ''],
  ])('%s', (a, b) => expect(dateLinkedIn(a)).toBe(b));
});

describe('import de l’archive LinkedIn', () => {
  const { brut, lus } = structurerLinkedIn(archive());
  const section = (type: string) => brut.sections.find((s) => s.type === type);

  it('coordonnées : nom, titre, email principal, téléphone, ville, site', () => {
    expect(brut.coordonnees).toEqual({
      nom: 'Camille Exemple',
      titre: 'Cheffe de projet digital',
      email: 'camille@exemple.fr',
      tel: '06 00 00 00 00',
      ville: 'Lyon, Auvergne-Rhône-Alpes, France',
      linkedin: '',
      site: 'https://camille-exemple.fr',
    });
    expect(brut.langue).toBe('fr');
  });

  it('postes : dates, poste en cours, puces sans symbole', () => {
    expect(section('experience')?.elements).toMatchObject([
      {
        titre: 'Cheffe de projet',
        sousTitre: 'Agence Fictive',
        lieu: 'Lyon',
        debut: '2021-03',
        fin: '',
        enCours: true,
        puces: [
          'Pilotage de la refonte du site, "client" grand compte',
          'Animation des rituels agiles',
        ],
      },
      { sousTitre: 'Studio Imaginaire', debut: '2017-09', fin: '2021-02', enCours: false },
    ]);
  });

  it('formation, compétences, langues, certifications, projets, profil', () => {
    expect(section('profil')?.elements[0]?.texte).toMatch(/^Pilotage de projets web/);
    expect(section('formation')?.elements[0]).toMatchObject({
      titre: 'Master Management de projet',
      sousTitre: 'Université Exemple',
      debut: '2015-09',
      fin: '2017-06',
      texte: 'Mention bien\nBureau des étudiants',
    });
    expect(section('competences')?.elements[0]?.elements).toEqual([
      'Gestion de projet',
      'Scrum',
      'Figma',
    ]);
    expect(section('langues')?.elements.map((e) => [e.titre, e.sousTitre])).toEqual([
      ['Anglais', 'Full professional proficiency'],
      ['Espagnol', ''],
    ]);
    expect(section('certifications')?.elements[0]).toMatchObject({
      titre: 'Professional Scrum Master I',
      sousTitre: 'Organisme Fictif',
      debut: '2020-06',
    });
    expect(section('projets')?.elements[0]).toMatchObject({
      titre: 'Site associatif',
      debut: '2019-01',
      fin: '2019-04',
    });
    expect(brut.sections.map((s) => s.titre)).toEqual([
      'Profil',
      'Expérience professionnelle',
      'Formation',
      'Compétences',
      'Langues',
      'Certifications',
      'Projets',
    ]);
  });

  it('messages et relations ne sont jamais ouverts', () => {
    expect(lus).not.toContain('messages.csv');
    expect(lus).not.toContain('Connections.csv');
    expect(lus).toContain('Positions.csv');
  });

  it('le CV créé est valide', () => {
    const cv = versCv(brut, 'CV LinkedIn');
    expect(cvSchema.safeParse(cv).success).toBe(true);
    expect(cv.sections.find((s) => s.type === 'experience')?.items).toHaveLength(2);
  });

  it('archive dans un sous-dossier et en-têtes en minuscules', () => {
    const r = structurerLinkedIn(
      archive({
        'Basic_LinkedInDataExport/positions.csv':
          'company name,title,description,started on,finished on\n' +
          'Acme,Developer,Built the tools of the sales team and maintained them,Jan 2020,Dec 2021\n',
      }),
    );
    expect(r.brut.sections[0]?.elements[0]).toMatchObject({
      titre: 'Developer',
      sousTitre: 'Acme',
      debut: '2020-01',
      fin: '2021-12',
    });
    expect(r.brut.langue).toBe('en');
    expect(r.brut.sections[0]?.titre).toBe('Experience');
  });

  it('archive sans profil ni postes : erreur, rien n’est créé', () => {
    expect(code(() => structurerLinkedIn(archive({ 'Skills.csv': 'Name\nScrum\n' })))).toBe(
      'linkedin',
    );
    expect(code(() => structurerLinkedIn(zipSync({})))).toBe('linkedin');
  });

  it('fichier qui n’est pas un ZIP : illisible', () => {
    expect(code(() => structurerLinkedIn(new TextEncoder().encode('pas un zip')))).toBe(
      'illisible',
    );
  });

  it('archive trop lourde : refusée avant lecture', async () => {
    const f = new File([new Uint8Array(1)], 'export.zip');
    Object.defineProperty(f, 'size', { value: TAILLE_MAX_ARCHIVE + 1 });
    await expect(lireArchiveLinkedIn(f)).rejects.toMatchObject({ code: 'tailleArchive' });
  });

  it('les données de test restent fictives', () => {
    expect(Object.values(CSV_LINKEDIN).join()).not.toMatch(/@(gmail|yahoo|hotmail|outlook)\./);
  });
});
