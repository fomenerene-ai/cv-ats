import type { Cv } from '../../../schema';
import { sectionsTriees } from '../../editeur/operations';
import { CONFIG_ATS } from '../config';
import { creerConstat, type Constat } from '../types';
import type { Gravite } from '../config';

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RE_TEL = /^\+?[\d\s().-]{8,}$/;

export function controlesCompletude(cv: Cv): Constat[] {
  const r: Constat[] = [];
  const add = (...a: Parameters<typeof creerConstat>) => r.push(creerConstat(...a));
  const c = cv.coordonnees;

  const obligatoires: [
    keyof typeof c & ('nom' | 'titre' | 'email' | 'tel' | 'ville' | 'linkedin'),
    Gravite,
  ][] = [
    ['nom', 'critique'],
    ['email', 'critique'],
    ['tel', 'majeur'],
    ['titre', 'majeur'],
    ['ville', 'mineur'],
    ['linkedin', 'mineur'],
  ];
  for (const [champ, gravite] of obligatoires)
    if (!c[champ].trim())
      add('coordonnee-manquante', 'completude', gravite, { type: 'coordonnees', champ }, { champ });
  if (c.email.trim() && !RE_EMAIL.test(c.email.trim()))
    add('email-invalide', 'completude', 'majeur', { type: 'coordonnees', champ: 'email' });
  if (c.tel.trim() && !RE_TEL.test(c.tel.trim()))
    add('tel-invalide', 'completude', 'mineur', { type: 'coordonnees', champ: 'tel' });

  const sections = sectionsTriees(cv).filter((s) => s.visible);
  const presente = (t: string) => sections.some((s) => s.type === t && s.items.length > 0);
  const premiere = (t: string) => sectionsTriees(cv).find((s) => s.type === t);

  for (const s of sections) {
    const item = (itemId: string, champ: string) => ({
      type: 'section' as const,
      sectionId: s.id,
      itemId,
      champ,
    });
    if (s.type === 'experience')
      for (const it of s.items) {
        if (!it.poste.trim())
          add('champ-vide', 'completude', 'majeur', item(it.id, 'poste'), { champ: 'poste' });
        if (!it.employeur.trim())
          add('champ-vide', 'completude', 'majeur', item(it.id, 'employeur'), {
            champ: 'employeur',
          });
        if (!it.debut) add('date-manquante', 'completude', 'majeur', item(it.id, 'debut'));
        else if (!it.fin && !it.enCours)
          add('date-manquante', 'completude', 'mineur', item(it.id, 'fin'));
        if (it.puces.filter((p) => p.trim()).length === 0)
          add('experience-sans-puce', 'completude', 'majeur', item(it.id, 'puces'));
      }
    if (s.type === 'formation')
      for (const it of s.items) {
        if (!it.diplome.trim())
          add('champ-vide', 'completude', 'majeur', item(it.id, 'diplome'), { champ: 'diplome' });
        if (!it.etablissement.trim())
          add('champ-vide', 'completude', 'mineur', item(it.id, 'etablissement'), {
            champ: 'etablissement',
          });
        if (!it.fin && !it.debut) add('date-manquante', 'completude', 'mineur', item(it.id, 'fin'));
      }
    if (s.type === 'competences') {
      const n = s.items.reduce((t, it) => t + it.competences.filter((x) => x.trim()).length, 0);
      if (n < CONFIG_ATS.completude.competencesMin) {
        const it = s.items[0];
        add(
          'competences-peu',
          'completude',
          'majeur',
          it ? item(it.id, 'competences') : { type: 'section', sectionId: s.id, champ: 'ajouter' },
          { n, min: CONFIG_ATS.completude.competencesMin },
        );
      }
    }
  }

  // Sections recommandées absentes ou vides
  const recommandees: [string, Gravite][] = [
    ['profil', 'mineur'],
    ['langues', 'mineur'],
  ];
  for (const [type, gravite] of recommandees) {
    const s = premiere(type);
    if (s && s.visible && !presente(type))
      add(
        'section-vide',
        'completude',
        gravite,
        { type: 'section', sectionId: s.id, champ: 'ajouter' },
        { titre: s.titre },
      );
  }
  return r;
}
