import {
  creerCv,
  nouvelId,
  type Cv,
  type Langue,
  type Section,
  type TypeSection,
} from '../../schema';

/**
 * Forme intermédiaire d'un CV importé, commune à l'import local et à l'import par l'IA.
 * Un élément générique couvre tous les types de section ; `versCv` le range dans le schéma.
 */
export interface ElementBrut {
  /** Poste, diplôme, nom du projet, catégorie, langue, certification, intérêt. */
  titre: string;
  /** Employeur, établissement, niveau de langue, organisme. */
  sousTitre: string;
  lieu: string;
  debut: string;
  fin: string;
  enCours: boolean;
  /** Profil, détails de formation, description. */
  texte: string;
  puces: string[];
  /** Compétences d'un groupe. */
  elements: string[];
}

export interface SectionBrute {
  type: TypeSection;
  titre: string;
  elements: ElementBrut[];
}

export interface CoordonneesBrutes {
  nom: string;
  titre: string;
  email: string;
  tel: string;
  ville: string;
  linkedin: string;
  site: string;
}

export interface CvBrut {
  langue: Langue;
  coordonnees: CoordonneesBrutes;
  sections: SectionBrute[];
}

export const elementVide = (): ElementBrut => ({
  titre: '',
  sousTitre: '',
  lieu: '',
  debut: '',
  fin: '',
  enCours: false,
  texte: '',
  puces: [],
  elements: [],
});

const c = (s: string, max = 200) => s.trim().slice(0, max);
const date = (s: string) => (/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(s) ? s : '');
const liste = (l: string[], max: number, n: number) =>
  l
    .map((x) => c(x, max))
    .filter(Boolean)
    .slice(0, n);

/** Range un élément générique selon le type de sa section. */
function item(type: TypeSection, e: ElementBrut): Record<string, unknown> | null {
  const id = nouvelId('i');
  const periode = { debut: date(e.debut), fin: e.enCours ? '' : date(e.fin) };
  switch (type) {
    case 'profil':
      return e.texte.trim() ? { id, texte: c(e.texte, 5000) } : null;
    case 'experience':
      return {
        id,
        poste: c(e.titre),
        employeur: c(e.sousTitre),
        lieu: c(e.lieu),
        ...periode,
        enCours: e.enCours,
        puces: liste(e.texte ? [e.texte, ...e.puces] : e.puces, 1000, 30),
      };
    case 'formation':
      return {
        id,
        diplome: c(e.titre),
        etablissement: c(e.sousTitre),
        lieu: c(e.lieu),
        ...periode,
        details: c([e.texte, ...e.puces].filter(Boolean).join('\n'), 5000),
      };
    case 'competences':
      return { id, categorie: c(e.titre), competences: liste(e.elements, 100, 50) };
    case 'langues':
      return e.titre.trim() ? { id, langue: c(e.titre, 100), niveau: c(e.sousTitre, 100) } : null;
    case 'certifications':
      return { id, nom: c(e.titre), organisme: c(e.sousTitre), date: date(e.debut) };
    case 'projets':
      return {
        id,
        nom: c(e.titre),
        lien: '',
        ...periode,
        description: c(e.texte, 5000),
        puces: liste(e.puces, 1000, 30),
      };
    case 'interets':
      return e.titre.trim() ? { id, libelle: c(e.titre) } : null;
    case 'custom':
      return {
        id,
        titre: c(e.titre),
        sousTitre: c([e.sousTitre, e.lieu].filter(Boolean).join(', ')),
        ...periode,
        description: c(e.texte, 5000),
        puces: liste(e.puces, 1000, 30),
      };
  }
}

/** CV complet et valide à partir de la forme intermédiaire. */
export function versCv(brut: CvBrut, nom: string): Cv {
  const cv = creerCv(c(nom) || 'CV', brut.langue);
  const k = brut.coordonnees;
  cv.coordonnees = {
    ...cv.coordonnees,
    nom: c(k.nom),
    titre: c(k.titre),
    email: c(k.email),
    tel: c(k.tel, 50),
    ville: c(k.ville),
    linkedin: c(k.linkedin, 300),
    site: c(k.site, 300),
  };
  for (const s of brut.sections) {
    const items = s.elements.map((e) => item(s.type, e)).filter((x) => x !== null);
    if (!items.length) continue;
    const existante = s.type === 'custom' ? undefined : cv.sections.find((x) => x.type === s.type);
    if (existante) {
      const max = s.type === 'profil' ? 1 : 100;
      (existante.items as unknown[]).push(...items);
      existante.items.splice(max);
    } else if (cv.sections.length < 30) {
      cv.sections.push({
        id: nouvelId('s'),
        type: 'custom',
        titre: c(s.titre, 100) || 'Autre',
        ordre: cv.sections.length,
        visible: true,
        items,
      } as Section);
    }
  }
  return cv;
}
