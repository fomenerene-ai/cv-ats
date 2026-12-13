import {
  nouvelId,
  TITRES_STANDARDS,
  type Cv,
  type Langue,
  type Section,
  type TypeSection,
} from '../../schema';

/** Type d'un élément selon le type de section. */
export type ItemDe<T extends TypeSection> = Extract<Section, { type: T }>['items'][number];

export function itemVide<T extends TypeSection>(type: T): ItemDe<T> {
  const id = nouvelId('i');
  const periode = { debut: '', fin: '' };
  const items: { [K in TypeSection]: ItemDe<K> } = {
    profil: { id, texte: '' },
    experience: { id, poste: '', employeur: '', lieu: '', ...periode, enCours: false, puces: [''] },
    formation: { id, diplome: '', etablissement: '', lieu: '', ...periode, details: '' },
    competences: { id, categorie: '', competences: [] },
    langues: { id, langue: '', niveau: '' },
    certifications: { id, nom: '', organisme: '', date: '' },
    projets: { id, nom: '', lien: '', ...periode, description: '', puces: [] },
    interets: { id, libelle: '' },
    custom: { id, titre: '', sousTitre: '', ...periode, description: '', puces: [] },
  };
  return items[type] as ItemDe<T>;
}

/** Sections triées par ordre d'affichage. */
export function sectionsTriees(cv: Cv): Section[] {
  return [...cv.sections].sort((a, b) => a.ordre - b.ordre);
}

const renumeroter = (sections: Section[]): Section[] =>
  sections.map((s, i) => ({ ...s, ordre: i }));

export function deplacer<T>(liste: T[], de: number, vers: number): T[] {
  if (de === vers || de < 0 || vers < 0 || de >= liste.length || vers >= liste.length) return liste;
  const copie = [...liste];
  const [x] = copie.splice(de, 1);
  copie.splice(vers, 0, x as T);
  return copie;
}

export function deplacerSection(cv: Cv, de: number, vers: number): Cv {
  return { ...cv, sections: renumeroter(deplacer(sectionsTriees(cv), de, vers)) };
}

export function majSection(cv: Cv, id: string, maj: (s: Section) => Section): Cv {
  return { ...cv, sections: cv.sections.map((s) => (s.id === id ? maj(s) : s)) };
}

export function ajouterSectionPerso(cv: Cv, titre: string, id = nouvelId('s')): Cv {
  const s: Section = {
    id,
    type: 'custom',
    titre,
    ordre: cv.sections.length,
    visible: true,
    items: [itemVide('custom')],
  };
  return { ...cv, sections: renumeroter([...sectionsTriees(cv), s]) };
}

export function supprimerSection(cv: Cv, id: string): Cv {
  return { ...cv, sections: renumeroter(sectionsTriees(cv).filter((s) => s.id !== id)) };
}

type Items = Section['items'];
const avecItems = (s: Section, items: Items): Section => ({ ...s, items }) as Section;

export function ajouterItem(cv: Cv, sectionId: string): Cv {
  return majSection(cv, sectionId, (s) => avecItems(s, [...s.items, itemVide(s.type)] as Items));
}

export function supprimerItem(cv: Cv, sectionId: string, itemId: string): Cv {
  return majSection(cv, sectionId, (s) =>
    avecItems(s, (s.items as { id: string }[]).filter((i) => i.id !== itemId) as Items),
  );
}

export function dupliquerItem(cv: Cv, sectionId: string, itemId: string): Cv {
  return majSection(cv, sectionId, (s) => {
    const items = [...(s.items as { id: string }[])];
    const i = items.findIndex((x) => x.id === itemId);
    if (i < 0) return s;
    items.splice(i + 1, 0, { ...structuredClone(items[i]), id: nouvelId('i') } as { id: string });
    return avecItems(s, items as Items);
  });
}

export function deplacerItem(cv: Cv, sectionId: string, de: number, vers: number): Cv {
  return majSection(cv, sectionId, (s) =>
    avecItems(s, deplacer(s.items as unknown[], de, vers) as Items),
  );
}

export function majItem<T extends TypeSection>(
  cv: Cv,
  sectionId: string,
  itemId: string,
  patch: Partial<ItemDe<T>>,
): Cv {
  return majSection(cv, sectionId, (s) =>
    avecItems(
      s,
      (s.items as { id: string }[]).map((i) => (i.id === itemId ? { ...i, ...patch } : i)) as Items,
    ),
  );
}

/** Le titre s'écarte-t-il du titre standard reconnu par les ATS ? */
export function titreNonStandard(s: Section, langue: Langue): string | null {
  if (s.type === 'custom') return null;
  const standard = TITRES_STANDARDS[langue][s.type];
  return s.titre.trim().toLowerCase() === standard.toLowerCase() ? null : standard;
}

/** Change la langue du CV et traduit les titres restés standards. */
export function changerLangueCv(cv: Cv, langue: Langue): Cv {
  const ancienne = cv.langue;
  return {
    ...cv,
    langue,
    sections: cv.sections.map((s) => {
      if (s.type === 'custom') return s;
      const etaitStandard = s.titre.trim() === TITRES_STANDARDS[ancienne][s.type];
      return etaitStandard ? { ...s, titre: TITRES_STANDARDS[langue][s.type] } : s;
    }),
  };
}

/** Copie indépendante d'un CV, sous un nouveau nom. */
export function dupliquerCv(cv: Cv, nom: string, maintenant = new Date()): Cv {
  const iso = maintenant.toISOString();
  return {
    ...structuredClone(cv),
    id: nouvelId('cv'),
    nom,
    offreLiee: null,
    creeLe: iso,
    majLe: iso,
  };
}
