import type { Cv } from '../schema';
import { sectionsTriees } from '../features/editeur/operations';

const periode = (it: Record<string, unknown>) => {
  const d = typeof it.debut === 'string' ? it.debut : '';
  const f = it.enCours ? 'aujourd’hui' : typeof it.fin === 'string' ? it.fin : '';
  return d || f ? ` (${[d, f].filter(Boolean).join(' à ')})` : '';
};

/**
 * Texte du CV envoyé à l'IA. Données minimales : ni nom, ni email, ni téléphone,
 * ni liens, ni photo. Sections masquées exclues.
 */
export function cvEnTexte(cv: Cv): string {
  const l: string[] = [];
  if (cv.coordonnees.titre) l.push(`Titre visé : ${cv.coordonnees.titre}`);
  if (cv.coordonnees.ville) l.push(`Ville : ${cv.coordonnees.ville}`);
  for (const s of sectionsTriees(cv)) {
    if (!s.visible || s.items.length === 0) continue;
    l.push('', `## ${s.titre}`);
    for (const it of s.items as Record<string, unknown>[]) {
      const champs = Object.entries(it).filter(
        ([k, v]) => !['id', 'debut', 'fin', 'enCours', 'lien', 'date'].includes(k) && v,
      );
      const simples = champs
        .filter(([, v]) => typeof v === 'string')
        .map(([, v]) => v as string)
        .filter((v) => !v.includes('\n'));
      const longs = champs
        .filter(([, v]) => typeof v === 'string' && (v as string).includes('\n'))
        .map(([, v]) => v as string);
      const listes = champs.filter(([, v]) => Array.isArray(v)) as [string, string[]][];
      const date = typeof it.date === 'string' && it.date ? ` (${it.date})` : '';
      if (simples.length) l.push(`- ${simples.join(' · ')}${periode(it)}${date}`);
      for (const t of longs) l.push(t);
      for (const [k, v] of listes)
        if (k === 'competences') l.push(`  ${v.join(', ')}`);
        else for (const p of v) l.push(`  • ${p}`);
    }
  }
  return l.join('\n').trim();
}
