import type { Cv } from '../../../schema';
import { sectionsTriees } from '../../editeur/operations';
import { CONFIG_ATS } from '../config';
import titres from '../dictionnaires/titres.json';
import type { ExtractionPdf } from '../extraction';
import { normaliser } from '../texte';
import { creerConstat, type Constat } from '../types';

const MOIS =
  '(?:janv|fevr|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec|janvier|fevrier|avril|juillet|septembre|octobre|novembre|decembre|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december)\\.?';

/** Formats de date repérés dans le texte extrait (les années seules sont compatibles avec tous). */
export function formatsDeDate(texte: string): string[] {
  const t = normaliser(texte);
  const formats: string[] = [];
  if (/\b(0[1-9]|1[0-2])\/(19|20)\d{2}\b/.test(t)) formats.push('MM/AAAA');
  if (/\b(0[1-9]|1[0-2])[.-](19|20)\d{2}\b/.test(t)) formats.push('MM.AAAA');
  if (/\b(19|20)\d{2}-(0[1-9]|1[0-2])\b/.test(t)) formats.push('AAAA-MM');
  if (new RegExp(`\\b${MOIS}\\s+(19|20)\\d{2}\\b`).test(t)) formats.push('mois AAAA');
  return formats;
}

export function titreReconnu(
  titre: string,
  type: keyof (typeof titres)['fr'],
  langue: 'fr' | 'en',
) {
  const t = normaliser(titre.trim());
  return (titres[langue][type] as string[]).some((v) => normaliser(v) === t);
}

export function controlesStructure(cv: Cv, x: ExtractionPdf): Constat[] {
  const r: Constat[] = [];
  const C = CONFIG_ATS.structure;
  const modele = { type: 'format' as const, champ: 'modele' as const };
  const add = (...a: Parameters<typeof creerConstat>) => r.push(creerConstat(...a));

  if (x.texte.trim() === '') add('pdf-sans-texte', 'structure', 'critique', modele);
  if (x.caracteresIllisibles > 0)
    add('caracteres-illisibles', 'structure', 'majeur', modele, { n: x.caracteresIllisibles });
  if (x.remontees > 0) add('colonnes', 'structure', 'critique', modele, { n: x.remontees });
  if (x.formes > C.formesMax) add('tableaux', 'structure', 'majeur', modele, { n: x.formes });

  // Même règle que le rendu PDF : la photo n'est imprimée qu'en convention française.
  const photoAttendue =
    cv.format.photo && cv.format.convention === 'fr' && cv.coordonnees.photo ? 1 : 0;
  if (x.images > photoAttendue)
    add('images', 'structure', 'majeur', modele, { n: x.images - photoAttendue });
  if (photoAttendue && cv.langue === 'en')
    add('photo-cv-anglais', 'structure', 'mineur', { type: 'format', champ: 'photo' });

  if (x.lignesEnMarge.length || x.lignesRepetees.length)
    add(
      'entete-pied',
      'structure',
      'majeur',
      { type: 'format', champ: 'marges' },
      {
        exemple: (x.lignesEnMarge[0] ?? x.lignesRepetees[0] ?? '').slice(0, 60),
      },
    );

  const formats = formatsDeDate(x.texte);
  if (formats.length > 1)
    add(
      'dates-heterogenes',
      'structure',
      'majeur',
      { type: 'format', champ: 'formatDate' },
      {
        formats: formats.join(', '),
      },
    );

  if (x.pages > 2)
    add('pages-trop', 'structure', 'majeur', { type: 'format', champ: 'unePage' }, { n: x.pages });
  else if (x.pages === 2)
    add('pages-deux', 'structure', 'mineur', { type: 'format', champ: 'unePage' }, { n: x.pages });

  if (x.polices.length) {
    const familles = new Set(x.polices.map((p) => p.split('-')[0]));
    if (familles.size > C.famillesPolicesMax)
      add('polices-multiples', 'structure', 'mineur', modele, { n: familles.size });
  }
  const tailleMin = Math.min(...x.fragments.filter((f) => f.texte.trim()).map((f) => f.taille));
  if (Number.isFinite(tailleMin) && tailleMin < C.taillePoliceMin - 0.01)
    add(
      'police-petite',
      'structure',
      'majeur',
      { type: 'format', champ: 'taillePolice' },
      {
        taille: Math.round(tailleMin * 10) / 10,
      },
    );

  const mots = x.texte.split(/\s+/).filter(Boolean).length;
  const L = CONFIG_ATS.longueur;
  const exp = sectionsTriees(cv).find((s) => s.type === 'experience');
  const cibleLongueur = exp
    ? { type: 'section' as const, sectionId: exp.id, champ: 'ajouter' }
    : { type: 'coordonnees' as const, champ: 'titre' as const };
  if (mots < L.motsMin)
    add('cv-court', 'structure', 'majeur', cibleLongueur, { n: mots, min: L.motsMin });
  if (mots > L.motsMax)
    add(
      'cv-long',
      'structure',
      'mineur',
      { type: 'format', champ: 'unePage' },
      { n: mots, max: L.motsMax },
    );

  // Titres de sections : standards et sections clés présentes
  for (const s of sectionsTriees(cv)) {
    if (!s.visible || s.type === 'custom') continue;
    if (!titreReconnu(s.titre, s.type, cv.langue))
      add(
        'titre-non-standard',
        'structure',
        'majeur',
        { type: 'section', sectionId: s.id, champ: 'titre' },
        {
          titre: s.titre,
          standard: (titres[cv.langue][s.type] as string[])[0] ?? '',
        },
      );
  }
  const cles = [
    ['experience', 'critique'],
    ['formation', 'majeur'],
    ['competences', 'majeur'],
  ] as const;
  for (const [type, gravite] of cles) {
    const s = sectionsTriees(cv).find((x) => x.type === type);
    if (!s) continue;
    if (!s.visible)
      add(
        'section-masquee',
        'structure',
        gravite,
        { type: 'section', sectionId: s.id, champ: 'visible' },
        {
          titre: s.titre,
        },
      );
    else if (s.items.length === 0)
      add(
        'section-vide',
        'structure',
        gravite,
        { type: 'section', sectionId: s.id, champ: 'ajouter' },
        {
          titre: s.titre,
        },
      );
  }
  return r;
}
