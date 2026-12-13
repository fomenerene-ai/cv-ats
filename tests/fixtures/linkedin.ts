import { strToU8, zipSync } from 'fflate';

/** Archive LinkedIn fictive : mêmes noms de fichiers et de colonnes que l'export réel. */
export const CSV_LINKEDIN: Record<string, string> = {
  'Profile.csv':
    'First Name,Last Name,Maiden Name,Address,Birth Date,Headline,Summary,Industry,Zip Code,Geo Location,Twitter Handles,Websites,Instant Messengers\r\n' +
    'Camille,Exemple,,,,Cheffe de projet digital,"Pilotage de projets web, de la conception à la mise en ligne. Équipes de 5 à 8 personnes.",Internet,,"Lyon, Auvergne-Rhône-Alpes, France",,[PORTFOLIO:https://camille-exemple.fr],\r\n',
  'Email Addresses.csv':
    'Email Address,Confirmed,Primary,Updated On\r\n' +
    'ancienne@exemple.fr,Yes,No,1/2/18\r\n' +
    'camille@exemple.fr,Yes,Yes,3/4/22\r\n',
  'PhoneNumbers.csv': 'Extension,Number,Type\r\n,06 00 00 00 00,Mobile\r\n',
  'Positions.csv':
    'Company Name,Title,Description,Location,Started On,Finished On\r\n' +
    'Agence Fictive,Cheffe de projet,"• Pilotage de la refonte du site, ""client"" grand compte\n• Animation des rituels agiles",Lyon,Mar 2021,\r\n' +
    'Studio Imaginaire,Chargée de projet web,Suivi de production des sites vitrines.,Paris,Sep 2017,Feb 2021\r\n',
  'Education.csv':
    'School Name,Start Date,End Date,Notes,Degree Name,Activities\r\n' +
    'Université Exemple,2015-09-01,2017-06-30,Mention bien,Master Management de projet,Bureau des étudiants\r\n',
  'Skills.csv': 'Name\r\nGestion de projet\r\nScrum\r\nFigma\r\n',
  'Languages.csv': 'Name,Proficiency\r\nAnglais,Full professional proficiency\r\nEspagnol,\r\n',
  'Certifications.csv':
    'Name,Url,Authority,Started On,Finished On,License Number\r\n' +
    'Professional Scrum Master I,,Organisme Fictif,Jun 2020,,\r\n',
  'Projects.csv':
    'Title,Description,Url,Started On,Finished On\r\n' +
    'Site associatif,Refonte bénévole du site d’une association.,,Jan 2019,Apr 2019\r\n',
  // Non lus : ne doivent jamais être décompressés.
  'messages.csv': 'CONVERSATION ID,FROM,CONTENT\r\n1,Quelqu’un,Message privé\r\n',
  'Connections.csv': 'Notes:\r\n"Relations"\r\n\r\nFirst Name,Last Name\r\nA,B\r\n',
};

/** Octets d'une archive ZIP contenant les fichiers donnés, avec un BOM UTF-8 en tête. */
export function archive(fichiers: Record<string, string> = CSV_LINKEDIN): Uint8Array {
  const contenu: Record<string, Uint8Array> = {};
  for (const [nom, texte] of Object.entries(fichiers)) contenu[nom] = strToU8(`\uFEFF${texte}`);
  return zipSync(contenu);
}
