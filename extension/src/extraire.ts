/**
 * Capture d'une offre d'emploi dans la page ouverte. Aucune requête réseau :
 * lecture du DOM seulement, du plus fiable au plus général.
 * 1. Données structurées schema.org JobPosting (JSON-LD).
 * 2. Sélecteurs propres au site (LinkedIn, Indeed, Welcome to the Jungle, APEC).
 * 3. Texte sélectionné par l'utilisateur.
 * 4. Bloc principal de la page.
 * Un champ manquant à une étape est complété par la suivante.
 */
export type Source = 'jsonld' | 'site' | 'selection' | 'page';

export interface OffreCapturee {
  titre: string;
  entreprise: string;
  lieu: string;
  description: string;
  url: string;
  source: Source | null;
}

type Champs = Omit<OffreCapturee, 'url' | 'source'>;
const VIDE: Champs = { titre: '', entreprise: '', lieu: '', description: '' };
export const LIMITES = { titre: 200, entreprise: 200, lieu: 200, description: 50_000 } as const;

const BLOCS = /^(P|DIV|LI|UL|OL|H[1-6]|BR|TR|SECTION|ARTICLE|HEADER|FOOTER|BLOCKQUOTE|PRE|DT|DD)$/;
const IGNORES = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|BUTTON|NAV|IFRAME)$/;

/** Texte lisible d'un nœud : sauts de ligne aux blocs, puces conservées, espaces réduits. */
export function texteDe(n: Node): string {
  let s = '';
  const visiter = (x: Node) => {
    if (x.nodeType === 3) {
      s += x.textContent ?? '';
      return;
    }
    if (x.nodeType !== 1) return;
    const el = x as Element;
    const tag = el.tagName.toUpperCase();
    if (IGNORES.test(tag) || el.getAttribute('aria-hidden') === 'true') return;
    const bloc = BLOCS.test(tag);
    if (bloc) s += '\n';
    if (tag === 'LI') s += '• ';
    for (const c of Array.from(el.childNodes)) visiter(c);
    if (bloc) s += '\n';
  };
  visiter(n);
  return nettoyer(s);
}

export function nettoyer(s: string): string {
  return s
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((l) => l.replace(/[ \t\f\v\r]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** HTML d'une description JSON-LD vers texte, sans l'injecter dans la page. */
function htmlEnTexte(doc: Document, html: string): string {
  // Document détaché : rien n'est exécuté ni chargé (images, scripts).
  const d = doc.implementation.createHTMLDocument('');
  let h = html;
  // Certains sites (LinkedIn) publient le HTML de la description échappé : &lt;p&gt;…
  if (/&lt;\/?[a-z]/i.test(h)) {
    const t = d.createElement('textarea');
    t.innerHTML = h;
    h = t.value;
  }
  const conteneur = d.createElement('div');
  conteneur.innerHTML = h;
  return texteDe(conteneur);
}

function chaine(v: unknown): string {
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(chaine).filter(Boolean).join(', ');
  if (v && typeof v === 'object' && 'name' in v) return chaine((v as { name: unknown }).name);
  return '';
}

function lieuJsonLd(v: unknown): string {
  const lieux = Array.isArray(v) ? v : [v];
  const textes = lieux.map((l) => {
    if (!l || typeof l !== 'object') return chaine(l);
    const a = (l as { address?: unknown }).address;
    if (!a || typeof a !== 'object') return chaine(l);
    const adr = a as Record<string, unknown>;
    return [adr.addressLocality, adr.addressRegion, adr.addressCountry]
      .map(chaine)
      .filter(Boolean)
      .join(', ');
  });
  return [...new Set(textes.filter(Boolean))].join(' ; ');
}

function postes(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v.flatMap(postes);
  if (!v || typeof v !== 'object') return [];
  const o = v as Record<string, unknown>;
  const type = o['@type'];
  const estPoste = type === 'JobPosting' || (Array.isArray(type) && type.includes('JobPosting'));
  return [...(estPoste ? [o] : []), ...postes(o['@graph'])];
}

export function depuisJsonLd(doc: Document): Champs {
  for (const s of Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))) {
    let donnees: unknown;
    try {
      donnees = JSON.parse(s.textContent ?? '');
    } catch {
      continue;
    }
    const p = postes(donnees)[0];
    if (!p) continue;
    return {
      titre: nettoyer(chaine(p.title)),
      entreprise: nettoyer(chaine(p.hiringOrganization)),
      lieu: nettoyer(lieuJsonLd(p.jobLocation)),
      description: htmlEnTexte(doc, chaine(p.description)),
    };
  }
  return VIDE;
}

interface ReglesSite {
  hote: RegExp;
  titre: string[];
  entreprise: string[];
  lieu: string[];
  description: string[];
  suffixeTitre?: RegExp;
}

/**
 * Sélecteurs connus des sites pris en charge. Ils suivent la mise en page de chaque site
 * et peuvent casser quand elle change : le JSON-LD et le repli général prennent alors le relais.
 */
export const SITES: ReglesSite[] = [
  {
    hote: /(^|\.)linkedin\.com$/,
    titre: [
      '.job-details-jobs-unified-top-card__job-title',
      '.jobs-unified-top-card__job-title',
      '.top-card-layout__title',
      'h1',
    ],
    entreprise: [
      '.job-details-jobs-unified-top-card__company-name',
      '.jobs-unified-top-card__company-name',
      '.topcard__org-name-link',
    ],
    lieu: [
      '.job-details-jobs-unified-top-card__primary-description-container .tvm__text',
      '.jobs-unified-top-card__bullet',
      '.topcard__flavor--bullet',
    ],
    description: [
      '#job-details',
      '.jobs-description__content',
      '.jobs-box__html-content',
      '.show-more-less-html__markup',
      '.description__text',
    ],
  },
  {
    hote: /(^|\.)indeed\.[a-z.]+$/,
    titre: [
      '[data-testid="jobsearch-JobInfoHeader-title"]',
      '.jobsearch-JobInfoHeader-title',
      'h1',
    ],
    entreprise: ['[data-testid="inlineHeader-companyName"]', '[data-company-name="true"]'],
    lieu: ['[data-testid="inlineHeader-companyLocation"]', '[data-testid="job-location"]'],
    description: ['#jobDescriptionText', '.jobsearch-jobDescriptionText'],
    // Texte caché pour lecteurs d'écran, ajouté au titre par Indeed.
    suffixeTitre: /\s*-\s*(job post|offre d'emploi)$/i,
  },
  {
    hote: /(^|\.)welcometothejungle\.com$/,
    titre: ['[data-testid="job-header-title"]', 'h2[class*="Title"]', 'h1'],
    entreprise: ['[data-testid="job-header-organization-title"]', 'a[href*="/companies/"] span'],
    lieu: ['[data-testid="job-header-location"]', 'i[name="location"] + span'],
    description: ['[data-testid="job-section-description"]', '#the-position-section'],
  },
  {
    hote: /(^|\.)apec\.fr$/,
    titre: ['.card-offer__text h1', 'apec-detail-offre h1', 'h1'],
    entreprise: ['.card-offer__company', '.card-offer__text .card-offer__company'],
    lieu: [
      '.card-offer__text ul.details-offer li:nth-child(2)',
      '.details-offer-list li:last-child',
    ],
    description: ['.details-post', 'apec-poste-informations', '.col-lg-8'],
  },
];

function premier(doc: Document, selecteurs: string[]): string {
  for (const s of selecteurs) {
    const el = doc.querySelector(s);
    const t = el ? texteDe(el) : '';
    if (t) return t;
  }
  return '';
}

/** Première ligne d'un champ court, sans puce. */
const ligne = (t: string) => (t.split('\n')[0] ?? '').replace(/^•\s*/, '');

export function depuisSite(doc: Document, hote: string): Champs {
  const r = SITES.find((x) => x.hote.test(hote));
  if (!r) return VIDE;
  return {
    titre: ligne(premier(doc, r.titre)).replace(r.suffixeTitre ?? /$^/, ''),
    entreprise: ligne(premier(doc, r.entreprise)),
    lieu: ligne(premier(doc, r.lieu)),
    description: premier(doc, r.description),
  };
}

/** Bloc principal : <main> ou <article>, sinon le bloc qui porte le plus de texte. */
export function depuisPage(doc: Document): Champs {
  const candidats = Array.from(doc.querySelectorAll('main, article, [role="main"]'));
  let meilleur = '';
  for (const el of candidats) {
    const t = texteDe(el);
    if (t.length > meilleur.length) meilleur = t;
  }
  if (meilleur.length < 200 && doc.body) meilleur = texteDe(doc.body);
  const h1 = doc.querySelector('h1');
  return { ...VIDE, titre: h1 ? (texteDe(h1).split('\n')[0] ?? '') : '', description: meilleur };
}

const limiter = (c: Champs): Champs => ({
  titre: c.titre.slice(0, LIMITES.titre),
  entreprise: c.entreprise.slice(0, LIMITES.entreprise),
  lieu: c.lieu.slice(0, LIMITES.lieu),
  description: c.description.slice(0, LIMITES.description),
});

/**
 * Longueur minimale d'une description retenue. Les données structurées et les sélecteurs
 * du site visent l'offre elle-même ; une sélection ou un bloc de page doit être assez long.
 */
const MIN_DESCRIPTION = 200;
const MINIMUM: Record<Source, number> = {
  jsonld: 1,
  site: 1,
  selection: MIN_DESCRIPTION,
  page: MIN_DESCRIPTION,
};

/** Source retenue pour chaque champ, pour le diagnostic. */
export type Provenance = Record<keyof Champs, Source | null>;

export function extraireOffre(doc: Document, url: string, selection = ''): OffreCapturee {
  return extraireAvecProvenance(doc, url, selection).offre;
}

export function extraireAvecProvenance(
  doc: Document,
  url: string,
  selection = '',
): { offre: OffreCapturee; provenance: Provenance } {
  let hote = '';
  try {
    hote = new URL(url).hostname;
  } catch {
    /* URL invalide : pas de règles de site */
  }
  const sel = nettoyer(selection);
  const etapes: [Source, Champs][] = [
    ['jsonld', depuisJsonLd(doc)],
    ['site', depuisSite(doc, hote)],
    ['page', depuisPage(doc)],
  ];
  // Une sélection volontaire l'emporte sur toute description détectée.
  if (sel.length >= MIN_DESCRIPTION) etapes.unshift(['selection', { ...VIDE, description: sel }]);
  const r: Champs = { ...VIDE };
  const provenance: Provenance = { titre: null, entreprise: null, lieu: null, description: null };
  for (const [nom, c] of etapes) {
    for (const k of ['titre', 'entreprise', 'lieu'] as const)
      if (!r[k] && c[k]) {
        r[k] = c[k];
        provenance[k] = nom;
      }
    if (!r.description && c.description.length >= MINIMUM[nom]) {
      r.description = c.description;
      provenance.description = nom;
    }
  }
  return {
    offre: { ...limiter(r), url: url.slice(0, 2000), source: provenance.description },
    provenance,
  };
}
