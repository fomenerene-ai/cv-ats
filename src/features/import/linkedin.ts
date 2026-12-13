import { unzipSync } from 'fflate';
import titres from '../ats/dictionnaires/titres.json';
import type { Langue, TypeSection } from '../../schema';
import { elementVide, type CvBrut, type ElementBrut, type SectionBrute } from './brut';
import { lireDate } from './dates';
import { ErreurImport } from './lecture';
import { langueDe } from './local';

/**
 * Import de l'archive « Obtenir une copie de vos données » de LinkedIn, sans IA.
 * Seuls les fichiers du profil sont décompressés : messages et relations restent fermés.
 * Les noms de colonnes ne sont pas documentés par LinkedIn : ils sont lus sans casse,
 * et chaque colonne absente donne un champ vide plutôt qu'une erreur.
 */

export const TAILLE_MAX_ARCHIVE = 50 * 1024 * 1024;
/** Garde-fou contre une archive piégée : taille décompressée d'un CSV. */
const TAILLE_MAX_CSV = 5 * 1024 * 1024;

const FICHIERS = [
  'profile.csv',
  'email addresses.csv',
  'phonenumbers.csv',
  'phone numbers.csv',
  'positions.csv',
  'education.csv',
  'skills.csv',
  'languages.csv',
  'certifications.csv',
  'projects.csv',
] as const;

const base = (chemin: string) => (chemin.split('/').pop() ?? '').toLowerCase();

/** Lecteur CSV (RFC 4180) : guillemets, guillemets doublés, retours à la ligne dans un champ. */
export function lireCsv(texte: string): string[][] {
  const t = texte.replace(/^\uFEFF/, '');
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let champ = '';
  let guillemets = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guillemets) {
      if (c === '"' && t[i + 1] === '"') {
        champ += '"';
        i++;
      } else if (c === '"') guillemets = false;
      else champ += c;
    } else if (c === '"') guillemets = true;
    else if (c === ',') {
      ligne.push(champ);
      champ = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      ligne.push(champ);
      lignes.push(ligne);
      ligne = [];
      champ = '';
    } else champ += c;
  }
  if (champ || ligne.length) {
    ligne.push(champ);
    lignes.push(ligne);
  }
  return lignes.filter((l) => l.some((x) => x.trim()));
}

type Ligne = (colonne: string) => string;

/**
 * Lignes d'un CSV sous forme d'accès par nom de colonne. L'en-tête est la première ligne
 * qui contient la colonne attendue : certains exports LinkedIn commencent par des notes.
 */
function enregistrements(texte: string | undefined, colonne: string): Ligne[] {
  if (!texte) return [];
  const lignes = lireCsv(texte);
  const cle = (s: string) => s.trim().toLowerCase();
  const iEntete = lignes.slice(0, 5).findIndex((l) => l.map(cle).includes(cle(colonne)));
  if (iEntete < 0) return [];
  const entete = (lignes[iEntete] ?? []).map(cle);
  return lignes.slice(iEntete + 1).map((l) => (c: string) => {
    const i = entete.indexOf(cle(c));
    return i < 0 ? '' : (l[i] ?? '').trim();
  });
}

/** « 2011-09-01 », « Jan 2015 », « 09/2015 » ou « 2015 » en format interne, ou vide. */
export function dateLinkedIn(s: string): string {
  const m = /^(\d{4})-(\d{2})-\d{2}/.exec(s.trim());
  return m ? `${m[1]}-${m[2]}` : lireDate(s);
}

/** Description en puces : une ligne par puce, sans le symbole de puce. */
function puces(description: string): string[] {
  return description
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[•●▪◦*–-]\s*/, '').trim())
    .filter(Boolean);
}

const titreStandard = (langue: Langue, type: Exclude<TypeSection, 'custom'>) =>
  (titres[langue] as Record<string, string[]>)[type]?.[0] ?? type;

/** Fichiers lus dans l'archive, décodés en texte et indexés par nom en minuscules. */
function ouvrir(octets: Uint8Array): { textes: Map<string, string>; noms: string[] } {
  let fichiers: Record<string, Uint8Array>;
  try {
    fichiers = unzipSync(octets, {
      filter: (f) =>
        (FICHIERS as readonly string[]).includes(base(f.name)) && f.originalSize <= TAILLE_MAX_CSV,
    });
  } catch {
    throw new ErreurImport('illisible');
  }
  const decodeur = new TextDecoder('utf-8');
  const textes = new Map<string, string>();
  for (const [nom, contenu] of Object.entries(fichiers))
    textes.set(base(nom), decodeur.decode(contenu).normalize('NFC'));
  const noms = Object.keys(fichiers).map((n) => n.split('/').pop() ?? n);
  return { textes, noms: noms.sort((a, b) => a.localeCompare(b)) };
}

export interface ImportLinkedIn {
  brut: CvBrut;
  /** Noms des fichiers lus dans l'archive, affichés pour vérification. */
  lus: string[];
}

/** CV intermédiaire à partir des octets de l'archive LinkedIn. */
export function structurerLinkedIn(octets: Uint8Array): ImportLinkedIn {
  const { textes: f, noms } = ouvrir(octets);
  const profil = enregistrements(f.get('profile.csv'), 'First Name')[0];
  const postes = enregistrements(f.get('positions.csv'), 'Company Name');
  if (!profil && postes.length === 0) throw new ErreurImport('linkedin');

  const emails = enregistrements(f.get('email addresses.csv'), 'Email Address');
  const email =
    emails.find((e) => /^yes$/i.test(e('Primary')))?.('Email Address') ??
    emails[0]?.('Email Address') ??
    '';
  const tel = enregistrements(f.get('phonenumbers.csv') ?? f.get('phone numbers.csv'), 'Number');
  const site = /https?:\/\/[^\s,\]]+/.exec(profil?.('Websites') ?? '')?.[0] ?? '';

  const experiences: ElementBrut[] = postes.map((p) => {
    const fin = p('Finished On');
    return {
      ...elementVide(),
      titre: p('Title'),
      sousTitre: p('Company Name'),
      lieu: p('Location'),
      debut: dateLinkedIn(p('Started On')),
      fin: dateLinkedIn(fin),
      enCours: !fin.trim(),
      puces: puces(p('Description')),
    };
  });
  const formations: ElementBrut[] = enregistrements(f.get('education.csv'), 'School Name').map(
    (e) => ({
      ...elementVide(),
      titre: e('Degree Name'),
      sousTitre: e('School Name'),
      debut: dateLinkedIn(e('Start Date')),
      fin: dateLinkedIn(e('End Date')),
      texte: [e('Notes'), e('Activities')].filter(Boolean).join('\n'),
    }),
  );
  const competences = enregistrements(f.get('skills.csv'), 'Name')
    .map((s) => s('Name'))
    .filter(Boolean);
  const langues: ElementBrut[] = enregistrements(f.get('languages.csv'), 'Name').map((l) => ({
    ...elementVide(),
    titre: l('Name'),
    sousTitre: l('Proficiency'),
  }));
  const certifications: ElementBrut[] = enregistrements(f.get('certifications.csv'), 'Name').map(
    (c) => ({
      ...elementVide(),
      titre: c('Name'),
      sousTitre: c('Authority'),
      debut: dateLinkedIn(c('Started On')),
    }),
  );
  const projets: ElementBrut[] = enregistrements(f.get('projects.csv'), 'Title').map((p) => {
    const fin = p('Finished On');
    return {
      ...elementVide(),
      titre: p('Title'),
      debut: dateLinkedIn(p('Started On')),
      fin: dateLinkedIn(fin),
      enCours: Boolean(p('Started On')) && !fin,
      texte: p('Description'),
    };
  });

  const resume = profil?.('Summary') ?? '';
  const langue = langueDe(
    [],
    [profil?.('Headline'), resume, ...postes.map((p) => `${p('Title')} ${p('Description')}`)]
      .filter(Boolean)
      .join(' '),
  );
  const contenu: [Exclude<TypeSection, 'custom'>, ElementBrut[]][] = [
    ['profil', resume ? [{ ...elementVide(), texte: resume }] : []],
    ['experience', experiences],
    ['formation', formations],
    ['competences', competences.length ? [{ ...elementVide(), elements: competences }] : []],
    ['langues', langues],
    ['certifications', certifications],
    ['projets', projets],
  ];
  const sections: SectionBrute[] = contenu
    .map(([type, elements]) => ({
      type,
      titre: titreStandard(langue, type),
      elements: elements.filter((e) => e.titre || e.sousTitre || e.texte || e.elements.length),
    }))
    .filter((s) => s.elements.length > 0);

  return {
    brut: {
      langue,
      coordonnees: {
        nom: [profil?.('First Name'), profil?.('Last Name')].filter(Boolean).join(' '),
        titre: profil?.('Headline') ?? '',
        email,
        tel: tel[0]?.('Number') ?? '',
        ville: profil?.('Geo Location') ?? '',
        linkedin: '',
        site,
      },
      sections,
    },
    lus: noms,
  };
}

/** Lecture d'un fichier .zip choisi par l'utilisateur. Rien ne quitte l'appareil. */
export async function lireArchiveLinkedIn(fichier: File): Promise<ImportLinkedIn> {
  if (fichier.size > TAILLE_MAX_ARCHIVE) throw new ErreurImport('tailleArchive');
  return structurerLinkedIn(new Uint8Array(await fichier.arrayBuffer()));
}
