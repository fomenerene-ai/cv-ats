/**
 * Préremplit poste et entreprise depuis le texte d'une offre collée, sans IA.
 * Résultat indicatif : l'utilisateur le corrige avant de créer la candidature.
 */
const ETIQUETTE_POSTE =
  /^(?:intitul[ée] du poste|poste|titre du poste|job title|position|role|title)\s*[:：]\s*(.+)$/i;
const ETIQUETTE_ENTREPRISE =
  /^(?:entreprise|soci[ée]t[ée]|employeur|company|employer|organisation|organization)\s*[:：]\s*(.+)$/i;
const MOTIFS_ENTREPRISE = [
  /^(.{2,60}?)\s+(?:recrute|recherche|is hiring|is looking for)\b/i,
  /\b(?:rejoignez|rejoindre|join)\s+(?:l['’]équipe\s+(?:de\s+)?|the\s+.*?team\s+at\s+)?([A-Z0-9][\w&'’.-]*(?:\s+[A-Z0-9][\w&'’.-]*){0,3})/,
  /\b(?:chez|at)\s+([A-Z0-9][\w&'’.-]*(?:\s+[A-Z0-9][\w&'’.-]*){0,3})/,
];

const propre = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/[\s,.;:!–-]+$/, '')
    .trim();

export function devinerOffre(texte: string): { poste: string; entreprise: string } {
  const lignes = texte
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  let poste = '';
  let entreprise = '';
  for (const l of lignes.slice(0, 40)) {
    poste ||= ETIQUETTE_POSTE.exec(l)?.[1] ?? '';
    entreprise ||= ETIQUETTE_ENTREPRISE.exec(l)?.[1] ?? '';
  }
  if (!entreprise)
    for (const l of lignes.slice(0, 15)) {
      for (const m of MOTIFS_ENTREPRISE) {
        const r = m.exec(l)?.[1];
        if (r) {
          entreprise = r;
          break;
        }
      }
      if (entreprise) break;
    }
  if (!poste) {
    // Première ligne courte qui n'est ni l'entreprise ni une étiquette : en général l'intitulé.
    const e = propre(entreprise).toLowerCase();
    poste =
      lignes.find(
        (l) =>
          l.length <= 90 &&
          !/[:：]\s*\S/.test(l) &&
          !/\b(recrute|is hiring|recherche)\b/i.test(l) &&
          propre(l).toLowerCase() !== e,
      ) ?? '';
  }
  return { poste: propre(poste).slice(0, 200), entreprise: propre(entreprise).slice(0, 200) };
}
