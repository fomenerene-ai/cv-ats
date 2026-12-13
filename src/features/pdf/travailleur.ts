/// <reference lib="webworker" />
// Web Worker : génère le PDF hors du fil principal pour garder l'interface fluide.
import { genererPdf, type ResultatPdf } from './generer';
import { enregistrerPolices } from './polices';
import type { Cv } from '../../schema';

export interface Demande {
  id: number;
  cv: Cv;
  /** URL absolue du dossier des polices. */
  polices: string;
}

export type Reponse =
  { id: number; ok: true; resultat: ResultatPdf } | { id: number; ok: false; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (e: MessageEvent<Demande>) => {
  const { id, cv, polices } = e.data;
  try {
    enregistrerPolices((f) => new URL(f, polices).href);
    const resultat = await genererPdf(cv);
    ctx.postMessage({ id, ok: true, resultat } satisfies Reponse, [resultat.octets.buffer]);
  } catch (err) {
    ctx.postMessage({
      id,
      ok: false,
      message: err instanceof Error ? err.message : String(err),
    } satisfies Reponse);
  }
};
