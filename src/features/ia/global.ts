import { absentesDe } from '../../ai/gardeFou';
import type { EntreeAdaptation } from '../../ai/prompts/cv';
import type { z } from 'zod';
import type { schemaAdaptation } from '../../ai/prompts/cv';
import { TITRES_STANDARDS, type Cv, type Langue } from '../../schema';
import { dupliquerCv, sectionsTriees } from '../editeur/operations';
import { proteger } from './suggestions';

/** Un bloc de la revue : une modification proposée, à accepter ou non. */
export interface BlocRevue {
  cle: string;
  libelle: string;
  avant: string | string[];
  apres: string | string[];
  remplaces: string[];
  absentes: string[];
}

type Item = Record<string, unknown> & { id: string };
const items = (cv: Cv, type: string) =>
  cv.sections.filter((s) => s.type === type).flatMap((s) => s.items as Item[]);

/* ---------- Adaptation à une offre ---------- */

export function entreeAdaptation(
  cv: Cv,
  texte: string,
  offre: string,
  ton: EntreeAdaptation['ton'],
): EntreeAdaptation {
  return {
    langue: cv.langue,
    ton,
    titre: cv.coordonnees.titre,
    profil: (items(cv, 'profil')[0]?.texte as string | undefined) ?? '',
    experiences: items(cv, 'experience').map((i) => ({
      id: i.id,
      intitule: [i.poste, i.employeur].filter(Boolean).join(', '),
      puces: i.puces as string[],
    })),
    competences: items(cv, 'competences').map((i) => ({
      id: i.id,
      categorie: i.categorie as string,
      competences: i.competences as string[],
    })),
    cv: texte,
    offre,
  };
}

const egal = (a: string | string[], b: string | string[]) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Blocs de revue d'une adaptation. Garde-fou : source = le CV seul (un chiffre de l'offre
 * n'est pas un fait du candidat) ; compétences absentes du CV signalées.
 */
export function blocsAdaptation(
  cv: Cv,
  texteCv: string,
  r: z.infer<typeof schemaAdaptation>,
  libelles: { titre: string; profil: string },
): BlocRevue[] {
  const blocs: BlocRevue[] = [];
  const ajouter = (cle: string, libelle: string, avant: string | string[], apres: string[]) => {
    const p = proteger(apres, texteCv);
    const final = Array.isArray(avant) ? p.textes : (p.textes[0] ?? '');
    if (!final.length || egal(avant, final)) return;
    blocs.push({ cle, libelle, avant, apres: final, remplaces: p.remplaces, absentes: [] });
  };
  ajouter('titre', libelles.titre, cv.coordonnees.titre, [r.titre]);
  const profil = items(cv, 'profil')[0];
  if (profil) ajouter(`profil:${profil.id}`, libelles.profil, profil.texte as string, [r.profil]);
  for (const e of r.experiences) {
    const it = items(cv, 'experience').find((i) => i.id === e.id);
    if (!it) continue;
    const avant = it.puces as string[];
    // Même nombre de puces exigé : sinon une puce serait perdue ou inventée.
    if (e.puces.length !== avant.length) continue;
    ajouter(`exp:${it.id}`, [it.poste, it.employeur].filter(Boolean).join(', '), avant, e.puces);
  }
  for (const c of r.competences) {
    const it = items(cv, 'competences').find((i) => i.id === c.id);
    if (!it) continue;
    const avant = it.competences as string[];
    const n = blocs.length;
    ajouter(`comp:${it.id}`, (it.categorie as string) || '', avant, c.competences);
    const b = blocs[n];
    if (b) b.absentes = absentesDe(b.apres as string[], texteCv);
  }
  return blocs;
}

/** Applique les blocs retenus sur une COPIE du CV : l'original reste intact. */
export function appliquerBlocs(cv: Cv, blocs: BlocRevue[], nom: string, offreId: string | null) {
  const copie = dupliquerCv(cv, nom.slice(0, 200));
  copie.offreLiee = offreId;
  for (const b of blocs) {
    const [type, id] = b.cle.split(':');
    if (type === 'titre') copie.coordonnees.titre = b.apres as string;
    for (const s of copie.sections)
      for (const it of s.items as Item[]) {
        if (it.id !== id) continue;
        if (type === 'profil') it.texte = b.apres;
        if (type === 'exp') it.puces = b.apres;
        if (type === 'comp') it.competences = b.apres;
      }
  }
  return copie;
}

/* ---------- Traduction ---------- */

const NON_TRADUITS = new Set([
  'id',
  'debut',
  'fin',
  'date',
  'enCours',
  'lien',
  'employeur',
  'etablissement',
  'organisme',
  'lieu',
]);

/** Textes à traduire, clé = chemin dans le CV. Noms propres et dates exclus. */
export function entreesTraduction(cv: Cv): { k: string; v: string }[] {
  const r: { k: string; v: string }[] = [];
  if (cv.coordonnees.titre) r.push({ k: 'coord.titre', v: cv.coordonnees.titre });
  for (const s of sectionsTriees(cv)) {
    if (s.type === 'custom' && s.titre) r.push({ k: `${s.id}.titre`, v: s.titre });
    for (const it of s.items as Item[])
      for (const [champ, v] of Object.entries(it)) {
        if (NON_TRADUITS.has(champ)) continue;
        if (typeof v === 'string' && v.trim()) r.push({ k: `${s.id}.${it.id}.${champ}`, v });
        else if (Array.isArray(v))
          v.forEach((x, n) => {
            if (typeof x === 'string' && x.trim())
              r.push({ k: `${s.id}.${it.id}.${champ}.${n}`, v: x });
          });
      }
  }
  return r;
}

/** Nouveau CV dans la langue cible ; chaque valeur traduite passe le garde-fou contre son original. */
export function cvTraduit(
  cv: Cv,
  vers: Langue,
  traductions: { k: string; v: string }[],
  nom: string,
): { cv: Cv; blocs: BlocRevue[] } {
  const originaux = new Map(entreesTraduction(cv).map((e) => [e.k, e.v]));
  const copie = dupliquerCv(cv, nom.slice(0, 200));
  copie.langue = vers;
  copie.format = {
    ...copie.format,
    convention: vers,
    // Photo désactivée par défaut pour un CV anglo-saxon.
    photo: vers === 'en' ? false : copie.format.photo,
    page: vers === 'en' ? 'Letter' : 'A4',
    formatDate: vers === 'en' ? 'mois AAAA' : copie.format.formatDate,
  };
  const blocs: BlocRevue[] = [];
  for (const { k, v } of traductions) {
    const avant = originaux.get(k);
    if (avant === undefined) continue; // clé inventée : ignorée
    const p = proteger([v], avant);
    const apres = p.textes[0] ?? avant;
    blocs.push({ cle: k, libelle: '', avant, apres, remplaces: p.remplaces, absentes: [] });
    if (k === 'coord.titre') copie.coordonnees.titre = apres;
    const [sid, iid, champ, n] = k.split('.');
    const s = copie.sections.find((x) => x.id === sid);
    if (!s) continue;
    if (iid === 'titre' && champ === undefined) {
      s.titre = apres;
      continue;
    }
    const it = (s.items as Item[]).find((x) => x.id === iid);
    if (!it || !champ) continue;
    if (n === undefined) it[champ] = apres;
    else (it[champ] as string[])[Number(n)] = apres;
  }
  // Titres de sections standards : ceux que les ATS reconnaissent dans la langue cible.
  for (const s of copie.sections) if (s.type !== 'custom') s.titre = TITRES_STANDARDS[vers][s.type];
  return { cv: copie, blocs };
}
