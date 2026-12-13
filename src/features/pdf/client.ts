import type { Cv } from '../../schema';
import type { ResultatPdf } from './generer';
import type { Demande, Reponse } from './travailleur';

export const dossierPolices = () =>
  new URL(`${import.meta.env.BASE_URL}fonts/`, window.location.origin).href;

let travailleur: Worker | null = null;
let travailleurEnPanne = false;
let compteur = 0;
const enAttente = new Map<number, { ok: (r: ResultatPdf) => void; ko: (e: Error) => void }>();

function obtenirTravailleur(): Worker | null {
  if (travailleurEnPanne || typeof Worker === 'undefined') return null;
  if (!travailleur) {
    try {
      travailleur = new Worker(new URL('./travailleur.ts', import.meta.url), { type: 'module' });
      travailleur.onmessage = (e: MessageEvent<Reponse>) => {
        const p = enAttente.get(e.data.id);
        if (!p) return;
        enAttente.delete(e.data.id);
        if (e.data.ok) p.ok(e.data.resultat);
        else p.ko(new Error(e.data.message));
      };
      travailleur.onerror = () => {
        // Le worker ne démarre pas (navigateur ancien) : repli sur le fil principal.
        travailleurEnPanne = true;
        travailleur?.terminate();
        travailleur = null;
        for (const [, p] of enAttente) p.ko(new Error('worker'));
        enAttente.clear();
      };
    } catch {
      travailleurEnPanne = true;
      return null;
    }
  }
  return travailleur;
}

async function genererSurFilPrincipal(cv: Cv): Promise<ResultatPdf> {
  const [{ genererPdf }, { enregistrerPolices }] = await Promise.all([
    import('./generer'),
    import('./polices'),
  ]);
  const base = dossierPolices();
  enregistrerPolices((f) => new URL(f, base).href);
  return genererPdf(cv);
}

/** Génère le PDF du CV : dans un Web Worker si possible, sinon sur le fil principal. */
export async function genererPdfCv(cv: Cv): Promise<ResultatPdf> {
  const w = obtenirTravailleur();
  if (!w) return genererSurFilPrincipal(cv);
  const id = ++compteur;
  try {
    return await new Promise<ResultatPdf>((ok, ko) => {
      enAttente.set(id, { ok, ko });
      w.postMessage({ id, cv, polices: dossierPolices() } satisfies Demande);
    });
  } catch (e) {
    if (travailleurEnPanne) return genererSurFilPrincipal(cv);
    throw e;
  }
}
