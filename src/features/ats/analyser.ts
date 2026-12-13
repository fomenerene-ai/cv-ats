import type { Cv } from '../../schema';
import { CONFIG_ATS } from './config';
import { controlesCompletude } from './controles/completude';
import { controlesQualite } from './controles/qualite';
import { controlesStructure } from './controles/structure';
import { comparer, type Correspondance } from './correspondance';
import type { ExtractionPdf } from './extraction';
import { extraireMotsCles, type MotCle } from './offre';
import { evaluerProfils, type ResultatProfil } from './profils';
import { calculerScore, type Score } from './score';
import { ORDRE_GRAVITE, creerConstat, type Constat } from './types';

export interface Analyse {
  score: Score;
  constats: Constat[];
  correspondance: Correspondance | null;
  profils: ResultatProfil[];
  /** Texte brut extrait du PDF, tel qu'un ATS le lit. */
  texte: string;
  extraction: Pick<ExtractionPdf, 'pages' | 'octets' | 'polices'>;
}

/**
 * Point d'entrée unique de l'analyse. Fonction pure et déterministe :
 * mêmes entrées, même résultat, sans IA ni réseau.
 */
/** `enrichis` : mots-clés de l'IA, utilisés à la place de l'extraction automatique. */
export function analyser(
  cv: Cv,
  extraction: ExtractionPdf,
  offre = '',
  enrichis?: MotCle[],
): Analyse {
  const constats = [
    ...controlesStructure(cv, extraction),
    ...controlesQualite(cv),
    ...controlesCompletude(cv),
  ];

  let correspondance: Correspondance | null = null;
  if (offre.trim()) {
    correspondance = comparer(enrichis ?? extraireMotsCles(offre), extraction.texte);
    const C = CONFIG_ATS.offre;
    const ciblePlus = competencesCible(cv);
    if (correspondance.manquants.length)
      constats.push(
        creerConstat(
          'mots-cles-manquants',
          'offre',
          correspondance.taux < C.tauxAlerte ? 'majeur' : 'mineur',
          ciblePlus,
          {
            n: correspondance.manquants.length,
            liste: correspondance.manquants
              .slice(0, 8)
              .map((m) => m.libelle)
              .join(', '),
          },
        ),
      );
    for (const m of correspondance.surOptimises)
      constats.push(
        creerConstat('sur-optimisation', 'offre', 'mineur', ciblePlus, {
          mot: m.libelle,
          n: m.occurrences,
          densite: m.densite,
        }),
      );
  }

  // Doublons d'identifiant possibles (même code, même champ) : on garde le premier.
  const vus = new Set<string>();
  const uniques = constats.filter((c) => (vus.has(c.id) ? false : (vus.add(c.id), true)));
  uniques.sort(
    (a, b) =>
      ORDRE_GRAVITE[a.gravite] - ORDRE_GRAVITE[b.gravite] ||
      a.categorie.localeCompare(b.categorie) ||
      a.id.localeCompare(b.id),
  );

  return {
    score: calculerScore(
      uniques.filter((c) => c.categorie !== 'offre'),
      correspondance,
    ),
    constats: uniques,
    correspondance,
    profils: evaluerProfils({ cv, extraction, constats: uniques }),
    texte: extraction.texte,
    extraction: {
      pages: extraction.pages,
      octets: extraction.octets,
      polices: extraction.polices,
    },
  };
}

function competencesCible(cv: Cv): Constat['cible'] {
  const s = cv.sections.find((x) => x.type === 'competences');
  if (!s) return { type: 'coordonnees', champ: 'titre' };
  const it = s.items[0];
  return it
    ? { type: 'section', sectionId: s.id, itemId: it.id, champ: 'competences' }
    : { type: 'section', sectionId: s.id, champ: 'ajouter' };
}
