import { creerCv, type Cv, type Langue } from '../../src/schema';

const T = new Date('2026-01-15T10:00:00.000Z');

function remplir(cv: Cv, l: Langue): Cv {
  const fr = l === 'fr';
  cv.coordonnees = {
    nom: fr ? 'Ménélik Éloïse Œuvré' : 'Menelik Eloise Oeuvre',
    titre: fr ? 'Contrôleur de gestion senior' : 'Senior Financial Controller',
    email: 'menelik.exemple@exemple.fr',
    tel: '+33 6 12 34 56 78',
    ville: fr ? 'Lyon, France' : 'Lyon, France',
    linkedin: 'linkedin.com/in/menelik-exemple',
    site: '',
    photo: null,
  };
  for (const s of cv.sections) {
    switch (s.type) {
      case 'profil':
        s.items.push({
          id: 'p1',
          texte: fr
            ? "Contrôleur de gestion avec 8 ans d'expérience en industrie et services. Fiabilisation des clôtures, pilotage budgétaire et « business partnering » auprès des opérationnels."
            : 'Financial controller with 8 years of experience in industry and services. Reliable closings, budget management and business partnering.',
        });
        break;
      case 'experience':
        s.items.push(
          {
            id: 'e1',
            poste: fr ? 'Contrôleur de gestion' : 'Financial Controller',
            employeur: fr ? 'Société Générale Équipements' : 'Global Equipment Inc.',
            lieu: 'Lyon',
            debut: '2021-09',
            fin: '',
            enCours: true,
            puces: fr
              ? [
                  'Réduction des délais de clôture mensuelle de 8 à 5 jours (−37 %)',
                  'Pilotage du budget annuel de 12 M€ et des prévisions trimestrielles',
                  'Déploiement de tableaux de bord Power BI pour 4 directions',
                ]
              : [
                  'Cut monthly closing time from 8 to 5 days (-37%)',
                  'Managed the €12M annual budget and quarterly forecasts',
                  'Rolled out Power BI dashboards for 4 departments',
                ],
          },
          {
            id: 'e2',
            poste: fr ? 'Auditeur financier' : 'Financial Auditor',
            employeur: fr ? 'Cabinet Ançaïs & Associés' : 'Ancais & Partners',
            lieu: 'Paris',
            debut: '2017-01',
            fin: '2021-08',
            enCours: false,
            puces: fr
              ? [
                  'Audit légal de 15 PME et ETI, missions de 2 à 6 semaines',
                  'Encadrement de 3 auditeurs juniors',
                ]
              : [
                  'Statutory audits of 15 SMEs, 2 to 6 week engagements',
                  'Supervised 3 junior auditors',
                ],
          },
        );
        break;
      case 'formation':
        s.items.push({
          id: 'f1',
          diplome: fr
            ? 'Master Comptabilité, Contrôle, Audit (CCA)'
            : 'MSc Accounting, Control and Audit',
          etablissement: fr ? 'Université Jean Moulin Lyon 3' : 'Jean Moulin University Lyon 3',
          lieu: 'Lyon',
          debut: '2015',
          fin: '2017',
          details: fr
            ? 'Mémoire : pilotage de la performance en ETI.'
            : 'Thesis: performance management in mid-sized firms.',
        });
        break;
      case 'competences':
        s.items.push(
          {
            id: 'c1',
            categorie: fr ? 'Outils' : 'Tools',
            competences: ['Excel', 'SAP FI/CO', 'Power BI', 'SQL'],
          },
          {
            id: 'c2',
            categorie: fr ? 'Finance' : 'Finance',
            competences: fr
              ? ['Clôtures mensuelles', 'Budget et prévisions', 'Consolidation IFRS']
              : ['Monthly closing', 'Budgeting and forecasting', 'IFRS consolidation'],
          },
        );
        break;
      case 'langues':
        s.items.push(
          {
            id: 'l1',
            langue: fr ? 'Français' : 'French',
            niveau: fr ? 'langue maternelle' : 'native',
          },
          { id: 'l2', langue: fr ? 'Anglais' : 'English', niveau: 'C1 (TOEIC 945)' },
        );
        break;
      case 'certifications':
        s.items.push({
          id: 'k1',
          nom: 'DSCG',
          organisme: fr
            ? 'Ministère de l’Enseignement supérieur'
            : 'French Ministry of Higher Education',
          date: '2019-06',
        });
        break;
      case 'projets':
        s.items.push({
          id: 'pr1',
          nom: fr ? 'Refonte du reporting groupe' : 'Group reporting redesign',
          lien: '',
          debut: '2023-02',
          fin: '2023-11',
          description: fr
            ? 'Projet transverse avec la DSI et la direction financière.'
            : 'Cross-functional project with IT and Finance.',
          puces: [fr ? 'Automatisation de 30 reportings mensuels' : 'Automated 30 monthly reports'],
        });
        break;
      case 'interets':
        s.items.push(
          { id: 'i1', libelle: fr ? 'Course à pied' : 'Running' },
          { id: 'i2', libelle: fr ? 'Échecs' : 'Chess' },
        );
        break;
      default:
        break;
    }
  }
  return cv;
}

/** CV complet de test, avec accents et caractères spéciaux en FR. */
export function cvComplet(langue: Langue): Cv {
  return remplir(creerCv(langue === 'fr' ? 'CV complet FR' : 'Full CV EN', langue, T), langue);
}
