import type { Cv, Section } from '../../schema';
import { formaterDate, formaterPeriode } from './dates';

/**
 * Contenu linéaire du CV, dans l'ordre exact de lecture.
 * Les modèles PDF ne font que le mettre en forme : ils n'ajoutent ni ne retirent de texte.
 */
export interface Entree {
  /** Ligne principale en gras (poste, diplôme, nom du projet). */
  titre?: string;
  /** Ligne secondaire : organisme, lieu, période, séparés par « | ». */
  sousTitre?: string;
  paragraphe?: string;
  puces?: string[];
  /** Ligne simple (compétences, langues, certifications...). */
  ligne?: string;
}

export interface SectionRendue {
  id: string;
  titre: string;
  entrees: Entree[];
}

export interface ContenuCv {
  nom: string;
  titre: string;
  contacts: string[];
  photo: string | null;
  sections: SectionRendue[];
}

export const SEPARATEUR = ' | ';

const joindre = (parts: (string | undefined)[], sep = SEPARATEUR) =>
  parts
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(sep);

const nettoyerPuces = (p: string[]) => p.map((x) => x.trim()).filter(Boolean);

function entrees(section: Section, cv: Cv): Entree[] {
  const { formatDate } = cv.format;
  const l = cv.langue;
  const deuxPoints = l === 'fr' ? ' : ' : ': ';
  const periode = (d: string, f: string, enCours = false) =>
    formaterPeriode(d, f, enCours, formatDate, l);

  switch (section.type) {
    case 'profil':
      return section.items.map((i) => ({ paragraphe: i.texte.trim() }));
    case 'experience':
      return section.items.map((i) => ({
        titre: i.poste.trim(),
        sousTitre: joindre([i.employeur, i.lieu, periode(i.debut, i.fin, i.enCours)]),
        puces: nettoyerPuces(i.puces),
      }));
    case 'formation':
      return section.items.map((i) => ({
        titre: i.diplome.trim(),
        sousTitre: joindre([i.etablissement, i.lieu, periode(i.debut, i.fin)]),
        paragraphe: i.details.trim(),
      }));
    case 'competences':
      return section.items.map((i) => {
        const liste = i.competences
          .map((c) => c.trim())
          .filter(Boolean)
          .join(', ');
        return {
          ligne: liste && i.categorie.trim() ? `${i.categorie.trim()}${deuxPoints}${liste}` : liste,
        };
      });
    case 'langues':
      return section.items.map((i) => ({ ligne: joindre([i.langue, i.niveau], deuxPoints) }));
    case 'certifications':
      return section.items.map((i) => ({
        ligne: joindre([i.nom, i.organisme, formaterDate(i.date, formatDate, l)]),
      }));
    case 'projets':
      return section.items.map((i) => ({
        titre: i.nom.trim(),
        sousTitre: joindre([i.lien, periode(i.debut, i.fin)]),
        paragraphe: i.description.trim(),
        puces: nettoyerPuces(i.puces),
      }));
    case 'interets': {
      const ligne = section.items
        .map((i) => i.libelle.trim())
        .filter(Boolean)
        .join(', ');
      return [{ ligne }];
    }
    case 'custom':
      return section.items.map((i) => ({
        titre: i.titre.trim(),
        sousTitre: joindre([i.sousTitre, periode(i.debut, i.fin)]),
        paragraphe: i.description.trim(),
        puces: nettoyerPuces(i.puces),
      }));
  }
}

function nettoyerEntree(e: Entree): Entree | null {
  const r: Entree = {};
  if (e.titre) r.titre = e.titre;
  if (e.sousTitre) r.sousTitre = e.sousTitre;
  if (e.paragraphe) r.paragraphe = e.paragraphe;
  if (e.puces?.length) r.puces = e.puces;
  if (e.ligne) r.ligne = e.ligne;
  return Object.keys(r).length ? r : null;
}

export function preparerContenu(cv: Cv): ContenuCv {
  const c = cv.coordonnees;
  const photoAutorisee = cv.format.photo && cv.format.convention === 'fr' && Boolean(c.photo);
  return {
    nom: c.nom.trim(),
    titre: c.titre.trim(),
    contacts: [c.email, c.tel, c.ville, c.linkedin, c.site].map((x) => x.trim()).filter(Boolean),
    photo: photoAutorisee ? c.photo : null,
    sections: [...cv.sections]
      .sort((a, b) => a.ordre - b.ordre)
      .filter((s) => s.visible)
      .map((s) => ({
        id: s.id,
        titre: s.titre.trim(),
        entrees: entrees(s, cv)
          .map(nettoyerEntree)
          .filter((e): e is Entree => e !== null),
      }))
      .filter((s) => s.entrees.length > 0),
  };
}

/** Texte attendu à l'extraction, une ligne logique par élément, dans l'ordre de lecture. */
export function texteLineaire(contenu: ContenuCv): string[] {
  const lignes: string[] = [];
  if (contenu.nom) lignes.push(contenu.nom);
  if (contenu.titre) lignes.push(contenu.titre);
  if (contenu.contacts.length) lignes.push(contenu.contacts.join(SEPARATEUR));
  for (const s of contenu.sections) {
    lignes.push(s.titre);
    for (const e of s.entrees) {
      if (e.titre) lignes.push(e.titre);
      if (e.sousTitre) lignes.push(e.sousTitre);
      if (e.paragraphe) lignes.push(e.paragraphe);
      for (const p of e.puces ?? []) lignes.push(`• ${p}`);
      if (e.ligne) lignes.push(e.ligne);
    }
  }
  return lignes;
}
