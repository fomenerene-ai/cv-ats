import { creerCv, type Cv } from '../../src/schema';

/** CV tel qu'on le trouve dans un Word quelconque : capitales, tirets, dates en toutes lettres. */
export const TEXTE_WORD = `JEANNE MARTIN
Auditrice financière
jeanne.martin@mail.com • 06 98 76 54 32 • Paris
linkedin.com/in/jeanne-martin

PROFIL PROFESSIONNEL
Auditrice externe depuis six ans, spécialisée dans l'industrie et la distribution. Rigueur et sens du
dialogue avec les directions financières.

EXPÉRIENCES PROFESSIONNELLES
Auditrice senior – Grant & Co, Paris
Sept. 2020 – à ce jour
- Supervision de missions d'audit légal pour 12 clients
- Revue des contrôles internes et rédaction des recommandations
Auditrice junior – Cabinet Durand, Lyon
2018 – 2020
- Participation à 20 missions d'audit

FORMATION
Master CCA, IAE Paris – 2018
DCG, Lycée Turgot – 2016

COMPÉTENCES
Excel, SAP, ACL, IFRS

LANGUES
Anglais – courant
Espagnol – notions

CENTRES D'INTÉRÊT
Tennis • Photographie`;

/** Ce que l'import doit retrouver dans TEXTE_WORD. */
export function cvWordAttendu(): Cv {
  const cv = creerCv('Attendu', 'fr');
  cv.coordonnees = {
    ...cv.coordonnees,
    nom: 'JEANNE MARTIN',
    titre: 'Auditrice financière',
    email: 'jeanne.martin@mail.com',
    tel: '06 98 76 54 32',
    ville: 'Paris',
    linkedin: 'linkedin.com/in/jeanne-martin',
  };
  const s = (t: string) => cv.sections.find((x) => x.type === t)?.items as unknown[];
  s('profil').push({
    id: 'p',
    texte:
      "Auditrice externe depuis six ans, spécialisée dans l'industrie et la distribution. Rigueur et sens du dialogue avec les directions financières.",
  });
  s('experience').push(
    {
      id: 'e1',
      poste: 'Auditrice senior',
      employeur: 'Grant & Co',
      lieu: 'Paris',
      debut: '2020-09',
      fin: '',
      enCours: true,
      puces: [
        "Supervision de missions d'audit légal pour 12 clients",
        'Revue des contrôles internes et rédaction des recommandations',
      ],
    },
    {
      id: 'e2',
      poste: 'Auditrice junior',
      employeur: 'Cabinet Durand',
      lieu: 'Lyon',
      debut: '2018',
      fin: '2020',
      enCours: false,
      puces: ["Participation à 20 missions d'audit"],
    },
  );
  s('formation').push(
    {
      id: 'f1',
      diplome: 'Master CCA',
      etablissement: 'IAE Paris',
      lieu: '',
      debut: '',
      fin: '2018',
      details: '',
    },
    {
      id: 'f2',
      diplome: 'DCG',
      etablissement: 'Lycée Turgot',
      lieu: '',
      debut: '',
      fin: '2016',
      details: '',
    },
  );
  s('competences').push({ id: 'c', categorie: '', competences: ['Excel', 'SAP', 'ACL', 'IFRS'] });
  s('langues').push(
    { id: 'l1', langue: 'Anglais', niveau: 'courant' },
    { id: 'l2', langue: 'Espagnol', niveau: 'notions' },
  );
  s('interets').push({ id: 'i1', libelle: 'Tennis' }, { id: 'i2', libelle: 'Photographie' });
  return cv;
}
