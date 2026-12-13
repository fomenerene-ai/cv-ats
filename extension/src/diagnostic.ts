import { extraireAvecProvenance, SITES, texteDe, type OffreCapturee } from './extraire';

/**
 * Diagnostic de capture : décrit la structure de la page pour corriger un champ faux ou vide.
 * Il ne contient pas l'offre elle-même : longueurs, sources, sélecteurs trouvés, et au plus
 * 80 caractères par champ. Rien n'est envoyé : l'utilisateur le copie s'il le souhaite.
 */
export const VERSION_DIAGNOSTIC = 1;
const EXTRAIT = 80;
const MAX_INDICES = 25;

const CHAMPS = ['titre', 'entreprise', 'lieu', 'description'] as const;

const extrait = (t: string) => {
  const l = t.replace(/\s+/g, ' ').trim();
  return l.length > EXTRAIT ? `${l.slice(0, EXTRAIT)}…` : l;
};

/** Types et champs présents dans les blocs JSON-LD, sans leurs valeurs. */
function jsonLd(doc: Document): string[] {
  const r: string[] = [];
  for (const s of Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))) {
    try {
      const d: unknown = JSON.parse(s.textContent ?? '');
      const objets = (Array.isArray(d) ? d : [d]).flatMap((o: unknown) => {
        const g = (o as { '@graph'?: unknown })?.['@graph'];
        return Array.isArray(g) ? g : [o];
      });
      for (const o of objets) {
        if (!o || typeof o !== 'object') continue;
        const type = JSON.stringify((o as Record<string, unknown>)['@type'] ?? '?');
        r.push(`${type} : ${Object.keys(o).slice(0, 20).join(', ')}`);
      }
    } catch {
      r.push('bloc illisible');
    }
  }
  return r;
}

/**
 * Repères pour écrire un sélecteur : attributs data-testid et classes dont le nom évoque
 * un champ d'offre. Ce sont des noms de la mise en page du site, pas du contenu.
 */
function indices(doc: Document): string[] {
  const motif = /title|titre|company|entreprise|organi[sz]ation|location|lieu|description|job/i;
  const vus = new Set<string>();
  for (const el of Array.from(doc.querySelectorAll('[data-testid], [class]'))) {
    if (vus.size >= MAX_INDICES) break;
    const testid = el.getAttribute('data-testid');
    if (testid && motif.test(testid)) vus.add(`[data-testid="${testid.slice(0, 60)}"]`);
    for (const c of Array.from(el.classList))
      if (vus.size < MAX_INDICES && motif.test(c) && c.length <= 60) vus.add(`.${c}`);
  }
  return [...vus];
}

export interface Diagnostic {
  offre: OffreCapturee;
  rapport: string;
}

export function diagnostiquer(doc: Document, url: string, selection = ''): Diagnostic {
  const { offre, provenance } = extraireAvecProvenance(doc, url, selection);
  let hote = '';
  let chemin = '';
  try {
    const u = new URL(url);
    hote = u.hostname;
    // Sans les paramètres : ils peuvent contenir une recherche ou un identifiant de session.
    chemin = u.pathname.slice(0, 100);
  } catch {
    /* URL invalide */
  }
  const regles = SITES.find((s) => s.hote.test(hote));
  const ld = jsonLd(doc);
  const lignes = [
    `CV ATS diagnostic v${VERSION_DIAGNOSTIC}`,
    `Site : ${hote || '?'}${chemin}`,
    `Règles du site : ${regles ? regles.hote.source : 'aucune'}`,
    `Sélection : ${selection.trim().length} car.`,
    '',
    'Résultat :',
    ...CHAMPS.map((k) => {
      const v = offre[k];
      return `  ${k} : ${provenance[k] ?? 'vide'}, ${v.length} car.${v ? ` « ${extrait(v)} »` : ''}`;
    }),
    '',
    'JSON-LD :',
    ...(ld.length ? ld.slice(0, 10).map((l) => `  ${l}`) : ['  aucun']),
  ];
  if (regles) {
    lignes.push('', 'Sélecteurs du site :');
    for (const k of CHAMPS)
      for (const s of regles[k]) {
        let el: Element | null = null;
        try {
          el = doc.querySelector(s);
        } catch {
          /* sélecteur refusé par ce navigateur */
        }
        const n = el ? texteDe(el).length : 0;
        lignes.push(`  ${k} ${s} : ${el ? `trouvé, ${n} car.` : 'absent'}`);
      }
  }
  const compte = (s: string) => doc.querySelectorAll(s).length;
  lignes.push(
    '',
    `Repères : h1 ${compte('h1')}, h2 ${compte('h2')}, main ${compte('main')}, article ${compte('article')}`,
    'Indices de mise en page :',
    ...indices(doc).map((i) => `  ${i}`),
  );
  return { offre, rapport: lignes.join('\n') };
}
