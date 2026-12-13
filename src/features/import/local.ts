import titres from '../ats/dictionnaires/titres.json';
import type { Langue, TypeSection } from '../../schema';
import { elementVide, type CvBrut, type ElementBrut, type SectionBrute } from './brut';
import { trouverPlage } from './dates';

type TypeConnu = Exclude<TypeSection, 'custom'>;

const cle = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Variantes supplémentaires vues dans des CV réels, propres à l'import. */
const AUTRES: Record<Langue, Partial<Record<TypeConnu, string[]>>> = {
  fr: {
    profil: ['Profil', 'Objectif', 'Résumé professionnel'],
    competences: ['Compétences et outils', 'Outils', 'Savoir-faire', 'Informatique'],
    interets: ['Loisirs', "Centres d'intérêt", 'Activités', 'Intérêts'],
    formation: ['Diplômes et formations', 'Cursus'],
    certifications: ['Certificats', 'Habilitations'],
  },
  en: {
    profil: ['Objective', 'Career Summary'],
    competences: ['Skills and Tools', 'Tools', 'Competencies', 'Qualifications'],
    interets: ['Hobbies and Interests'],
    experience: ['Career History'],
  },
};

const TITRES = new Map<string, { type: TypeConnu; langue: Langue }>();
for (const langue of ['fr', 'en'] as const) {
  const dico = titres[langue] as Record<TypeConnu, string[]>;
  for (const type of Object.keys(dico) as TypeConnu[])
    for (const t of [...dico[type], ...(AUTRES[langue][type] ?? [])])
      if (!TITRES.has(cle(t))) TITRES.set(cle(t), { type, langue });
}

const RE_EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const RE_TEL = /(\+?\d[\d\s.()-]{7,}\d)/;
const RE_LINKEDIN = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/[^\s|,]+/i;
const RE_URL =
  /(?:https?:\/\/|www\.)[^\s|,]+|\b[\w-]+\.(?:fr|com|io|dev|net|org|eu)(?:\/[^\s|,]*)?\b/i;
const RE_PUCE = /^\s*(?:[•●▪◦‣∙·*–-]|•||\d+[.)])\s+/;
const SEPARATEURS = /\s*(?:\||•|·|\s[–—-]\s)\s*/;

const estPuce = (l: string) => RE_PUCE.test(l);
const datee = (e: ElementBrut) => !!(e.debut || e.fin || e.enCours);

/**
 * Découpe une ligne d'en-tête d'élément : « Poste | Employeur | Lieu », « Poste – Employeur, Lieu »
 * ou « Diplôme, Établissement ». Dans « Nom, Ville », la ville est séparée.
 */
function morceaux(l: string, virgule = false): string[] {
  const p = l
    .split(SEPARATEURS)
    .map((x) => x.trim())
    .filter(Boolean);
  // « Diplôme, Établissement – 2018 » : seulement sur une ligne datée sans titre au-dessus.
  if (virgule && p.length === 1 && (p[0] ?? '').includes(', ')) {
    const [a, ...b] = (p[0] ?? '').split(', ');
    return [a ?? '', b.join(', ')];
  }
  const dernier = p[p.length - 1] ?? '';
  if (p.length === 2 && dernier.includes(', ')) {
    const i = dernier.lastIndexOf(', ');
    return [p[0] ?? '', dernier.slice(0, i), dernier.slice(i + 2)];
  }
  return p;
}
const sansPuce = (l: string) => l.replace(RE_PUCE, '').trim();

/** Titre de section reconnu ? Ligne courte, identique à un titre connu, ou en capitales. */
function titreDe(ligne: string): { type: TypeSection; langue?: Langue } | null {
  const k = cle(ligne.replace(/[:：]\s*$/, ''));
  const connu = TITRES.get(k);
  if (connu) return connu;
  const lettres = ligne.replace(/[^\p{L}]/gu, '');
  if (
    lettres.length >= 4 &&
    ligne.length <= 40 &&
    lettres === lettres.toUpperCase() &&
    !RE_EMAIL.test(ligne) &&
    !trouverPlage(ligne)
  )
    return { type: 'custom' };
  return null;
}

/**
 * Recolle les lignes coupées par la largeur de page : une ligne qui commence par une minuscule
 * prolonge la précédente (paragraphe ou puce).
 */
function recoller(lignes: string[]): string[] {
  const r: string[] = [];
  for (const brute of lignes) {
    const l = brute.replace(/\s+/g, ' ').trim();
    if (!l) continue;
    const prec = r[r.length - 1];
    const prolonge =
      prec !== undefined &&
      /^[\p{Ll}(«"]/u.test(l) &&
      !titreDe(prec) &&
      !estPuce(l) &&
      // Une ligne de contact ou datée n'est jamais la suite d'un paragraphe.
      !/[|@]|linkedin\.|https?:\/\/|www\./i.test(l) &&
      !trouverPlage(l);
    if (prolonge) r[r.length - 1] = `${prec} ${l}`;
    else r.push(l);
  }
  return r;
}

function coordonnees(entete: string[]): CvBrut['coordonnees'] {
  const k = { nom: '', titre: '', email: '', tel: '', ville: '', linkedin: '', site: '' };
  const libres: string[] = [];
  for (const ligne of entete) {
    const morceaux = ligne
      .split(SEPARATEURS)
      .map((m) => m.trim())
      .filter(Boolean);
    let contact = false;
    for (const m of morceaux) {
      if (!k.email && RE_EMAIL.test(m)) {
        k.email = RE_EMAIL.exec(m)?.[0] ?? '';
        contact = true;
      } else if (!k.linkedin && RE_LINKEDIN.test(m)) {
        k.linkedin = (RE_LINKEDIN.exec(m)?.[0] ?? '').replace(/^https?:\/\/(www\.)?/, '');
        contact = true;
      } else if (!k.tel && RE_TEL.test(m) && m.replace(/\D/g, '').length >= 9) {
        k.tel = RE_TEL.exec(m)?.[0]?.trim() ?? '';
        contact = true;
      } else if (!k.site && RE_URL.test(m)) {
        k.site = RE_URL.exec(m)?.[0] ?? '';
        contact = true;
      } else if (morceaux.length > 1 || contact) {
        // Morceau d'une ligne de contact sans motif reconnu : la ville.
        if (!k.ville) k.ville = m;
        contact = true;
      }
    }
    if (!contact) libres.push(ligne);
  }
  k.nom = libres[0] ?? '';
  k.titre = libres[1] ?? '';
  return k;
}

/** Une ligne « Catégorie : a, b, c » ou une simple liste. */
function competences(lignes: string[]): ElementBrut[] {
  const r: ElementBrut[] = [];
  for (const l of lignes.map(sansPuce)) {
    const m = /^([^:：]{1,60})\s*[:：]\s*(.+)$/.exec(l);
    const e = elementVide();
    e.titre = m ? (m[1] ?? '').trim() : '';
    e.elements = (m ? (m[2] ?? '') : l)
      .split(/\s*[,;•·|]\s*/)
      .map((x) => x.trim())
      .filter(Boolean);
    const sansCategorie = r.find((x) => !x.titre);
    if (!e.titre && sansCategorie) sansCategorie.elements.push(...e.elements);
    else if (e.elements.length) r.push(e);
  }
  return r;
}

function langues(lignes: string[]): ElementBrut[] {
  return lignes
    .flatMap((l) =>
      l.includes(':') || l.includes('(') ? [sansPuce(l)] : sansPuce(l).split(/\s*[,;•·|]\s*/),
    )
    .map((l) => {
      const e = elementVide();
      // « Anglais : C1 (TOEIC 945) », « Anglais – courant » ou « Anglais (courant) ».
      const m = /^([^:(–—-]+?)\s*[:：–—-]\s*(.+)$/.exec(l) ?? /^([^(]+?)\s*\((.+)\)$/.exec(l);
      e.titre = (m ? m[1] : l)?.trim() ?? '';
      e.sousTitre = m ? (m[2] ?? '').trim() : '';
      return e;
    })
    .filter((e) => e.titre);
}

function interets(lignes: string[]): ElementBrut[] {
  return lignes
    .flatMap((l) => sansPuce(l).split(/\s*[,;•·|]\s*/))
    .filter(Boolean)
    .map((t) => ({ ...elementVide(), titre: t }));
}

/**
 * Sections à éléments datés (expérience, formation, projets, certifications, autres).
 * Un élément commence par une ligne de titre ; la ligne datée porte sous-titre et lieu ;
 * les puces et paragraphes suivants complètent l'élément.
 */
function datees(type: TypeSection, lignes: string[]): ElementBrut[] {
  const r: ElementBrut[] = [];
  const etat: { e: ElementBrut | null } = { e: null };
  const nouveau = () => {
    const n = elementVide();
    etat.e = n;
    r.push(n);
    return n;
  };
  for (const l of lignes) {
    if (estPuce(l)) {
      (etat.e ?? nouveau()).puces.push(sansPuce(l));
      continue;
    }
    const plage = trouverPlage(l);
    if (plage) {
      let cur: ElementBrut = etat.e ?? nouveau();
      if (datee(cur) || cur.puces.length || cur.texte) cur = nouveau();
      // Formation : une date seule est celle du diplôme, donc la fin.
      const seule = !plage.fin && !plage.enCours;
      cur.debut = type === 'formation' && seule ? '' : plage.debut;
      cur.fin = type === 'formation' && seule ? plage.debut : plage.fin;
      cur.enCours = plage.enCours;
      const parts = morceaux(plage.reste, !cur.titre);
      // Titre absent : le premier morceau de la ligne datée en tient lieu.
      if (!cur.titre && parts.length) cur.titre = parts.shift() ?? '';
      if (!cur.sousTitre && parts.length) cur.sousTitre = parts.shift() ?? '';
      if (!cur.lieu && parts.length) cur.lieu = parts.join(', ');
      continue;
    }
    const cur = etat.e;
    if (!cur || datee(cur) || cur.puces.length || cur.texte) {
      // Une ligne après des dates ou des puces : description si elle forme une phrase, sinon nouvel élément.
      if (cur && datee(cur) && !cur.puces.length && /[.!?]$/.test(l) && l.length > 30) {
        cur.texte = cur.texte ? `${cur.texte}\n${l}` : l;
        continue;
      }
      const n = nouveau();
      const parts = morceaux(l);
      n.titre = parts.shift() ?? '';
      n.sousTitre = parts.shift() ?? '';
      n.lieu = parts.join(', ');
    } else if (!cur.sousTitre) {
      const parts = morceaux(l);
      cur.sousTitre = parts.shift() ?? '';
      if (!cur.lieu) cur.lieu = parts.join(', ');
    } else cur.texte = cur.texte ? `${cur.texte}\n${l}` : l;
  }
  return r.filter((x) => x.titre || x.sousTitre || x.puces.length || x.texte);
}

/** Langue du CV : titres de sections reconnus, puis mots courants. */
export function langueDe(trouves: (Langue | undefined)[], texte: string): Langue {
  const fr = trouves.filter((l) => l === 'fr').length;
  const en = trouves.filter((l) => l === 'en').length;
  if (fr !== en) return fr > en ? 'fr' : 'en';
  const mots = ` ${cle(texte)} `;
  const compte = (l: string[]) => l.reduce((n, m) => n + mots.split(` ${m} `).length - 1, 0);
  return compte(['de', 'et', 'des', 'du', 'la', 'le', 'les', 'en']) >=
    compte(['the', 'and', 'of', 'to', 'in', 'for', 'with'])
    ? 'fr'
    : 'en';
}

/** Import sans IA : découpage par titres de sections standards. */
export function structurerLocal(lignesBrutes: string[]): CvBrut {
  const lignes = recoller(lignesBrutes);
  const entete: string[] = [];
  const sections: { type: TypeSection; titre: string; lignes: string[]; langue?: Langue }[] = [];
  for (const l of lignes) {
    const t = titreDe(l);
    // Avant la première section, une ligne en capitales est le nom, pas un titre.
    if (t && (t.type !== 'custom' || sections.length))
      sections.push({
        type: t.type,
        titre: l.replace(/[:：]\s*$/, ''),
        lignes: [],
        langue: t.langue,
      });
    else if (sections.length) sections[sections.length - 1]?.lignes.push(l);
    else entete.push(l);
  }
  const brutes: SectionBrute[] = sections.map((s) => {
    let elements: ElementBrut[];
    switch (s.type) {
      case 'profil':
        elements = [{ ...elementVide(), texte: s.lignes.map(sansPuce).join(' ') }];
        break;
      case 'competences':
        elements = competences(s.lignes);
        break;
      case 'langues':
        elements = langues(s.lignes);
        break;
      case 'interets':
        elements = interets(s.lignes);
        break;
      default:
        elements = datees(s.type, s.lignes);
    }
    return { type: s.type, titre: s.titre, elements };
  });
  return {
    langue: langueDe(
      sections.map((s) => s.langue),
      lignes.join(' '),
    ),
    coordonnees: coordonnees(entete),
    sections: brutes,
  };
}
