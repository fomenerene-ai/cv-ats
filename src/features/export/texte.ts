import type { Cv } from '../../schema';
import { preparerContenu, SEPARATEUR } from '../pdf/contenu';

/**
 * Texte brut du CV : exactement le contenu du PDF, dans le même ordre, sans mise en forme.
 * Une ligne vide sépare les sections ; les puces gardent le symbole « • ».
 */
export function cvEnTexteBrut(cv: Cv): string {
  const c = preparerContenu(cv);
  const blocs: string[] = [];
  blocs.push([c.nom, c.titre, c.contacts.join(SEPARATEUR)].filter(Boolean).join('\n'));
  for (const s of c.sections) {
    const l: string[] = [s.titre.toUpperCase()];
    for (const e of s.entrees) {
      if (e.titre) l.push(e.titre);
      if (e.sousTitre) l.push(e.sousTitre);
      if (e.paragraphe) l.push(e.paragraphe);
      for (const p of e.puces ?? []) l.push(`• ${p}`);
      if (e.ligne) l.push(e.ligne);
    }
    blocs.push(l.join('\n'));
  }
  return `${blocs.filter(Boolean).join('\n\n')}\n`;
}
