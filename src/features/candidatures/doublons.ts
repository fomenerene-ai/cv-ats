import type { Candidature } from '../../schema';

const cle = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');

function offre(url: string) {
  if (!url.trim()) return '';
  try {
    const u = new URL(url);
    if (!['https:', 'http:'].includes(u.protocol)) return '';
    const hote = u.hostname.replace(/^www\./, '');
    const chemin = u.pathname.replace(/\/+$/, '');
    if (/(^|\.)linkedin\.com$/.test(hote)) {
      const id =
        u.searchParams.get('currentJobId') || chemin.match(/\/jobs\/view\/(?:[^/]*-)?(\d+)$/)?.[1];
      if (id) return 'linkedin:' + id;
    }
    for (const k of [...u.searchParams.keys()])
      if (/^(utm_.*|trk|trackingId|fbclid|gclid)$/i.test(k)) u.searchParams.delete(k);
    u.searchParams.sort();
    return chemin || u.search ? hote + chemin + u.search : '';
  } catch {
    return '';
  }
}

type Piste = Pick<Candidature, 'poste' | 'entreprise' | 'url'>;
export function doublons(candidatures: Candidature[], saisie: Piste) {
  const poste = cle(saisie.poste),
    entreprise = cle(saisie.entreprise),
    url = offre(saisie.url);
  return candidatures.flatMap((c) => {
    const lien = !!url && url === offre(c.url);
    const memePoste =
      poste && entreprise && poste === cle(c.poste) && entreprise === cle(c.entreprise);
    return lien || memePoste ? [{ c, lien }] : [];
  });
}
