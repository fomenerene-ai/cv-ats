import type { Cv } from '../../src/schema';

const norme = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

/** Champs non vides d'un CV, repérés par type de section, rang d'élément et nom de champ. */
export function champs(cv: Cv): Map<string, string> {
  const r = new Map<string, string>();
  for (const [k, v] of Object.entries(cv.coordonnees))
    if (typeof v === 'string' && v) r.set(`coord.${k}`, norme(v));
  const rangs = new Map<string, number>();
  for (const s of cv.sections) {
    for (const it of s.items as Record<string, unknown>[]) {
      const base = `${s.type}.${rangs.get(s.type) ?? 0}`;
      rangs.set(s.type, (rangs.get(s.type) ?? 0) + 1);
      for (const [champ, v] of Object.entries(it)) {
        if (champ === 'id') continue;
        if (typeof v === 'string' && v) r.set(`${base}.${champ}`, norme(v));
        if (typeof v === 'boolean' && v) r.set(`${base}.${champ}`, 'vrai');
        if (Array.isArray(v))
          v.forEach(
            (x, n) => typeof x === 'string' && x && r.set(`${base}.${champ}.${n}`, norme(x)),
          );
      }
    }
  }
  return r;
}

/** Part des champs de la référence retrouvés au même endroit, et la liste des écarts. */
export function precision(reference: Cv, importe: Cv) {
  const a = champs(reference);
  const b = champs(importe);
  const ecarts: string[] = [];
  let ok = 0;
  for (const [k, v] of a) {
    if (b.get(k) === v) ok++;
    else ecarts.push(`${k} : attendu « ${v} », lu « ${b.get(k) ?? ''} »`);
  }
  return { taux: ok / a.size, total: a.size, ecarts };
}
