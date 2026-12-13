import { pdf } from '@react-pdf/renderer';
import type { Cv } from '../../schema';
import { preparerContenu } from './contenu';
import { DocumentCv } from './DocumentCv';
import { etapesAjustement, premierQuiTient, reglagesInitiaux, type Reglages } from './reglages';

export interface ResultatPdf {
  octets: Uint8Array;
  pages: number;
  reglages: Reglages;
  /** Vrai si la mise en page a été resserrée pour tenir sur une page. */
  ajuste: boolean;
  /** Vrai si le CV dépasse une page malgré le réglage le plus compact. */
  depasse: boolean;
}

export async function rendrePdf(cv: Cv, reglages: Reglages): Promise<Uint8Array> {
  const blob = await pdf(
    <DocumentCv
      contenu={preparerContenu(cv)}
      format={cv.format}
      reglages={reglages}
      langue={cv.langue}
    />,
  ).toBlob();
  return new Uint8Array(await blob.arrayBuffer());
}

/** Compte les objets /Type /Page (pas /Pages) : rapide, sans analyser le PDF. */
export function compterPages(octets: Uint8Array): number {
  const texte = new TextDecoder('latin1').decode(octets);
  return (texte.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
}

/** Génère le PDF du CV, resserré au besoin pour tenir sur une page. */
export async function genererPdf(cv: Cv): Promise<ResultatPdf> {
  const initiaux = reglagesInitiaux(cv.format);
  const premier = await rendrePdf(cv, initiaux);
  const pagesInitiales = compterPages(premier);
  if (!cv.format.unePage || pagesInitiales <= 1) {
    return {
      octets: premier,
      pages: pagesInitiales,
      reglages: initiaux,
      ajuste: false,
      depasse: false,
    };
  }

  const etapes = etapesAjustement(cv.format);
  const rendus = new Map<Reglages, Uint8Array>([[etapes[0] as Reglages, premier]]);
  const rendre = async (r: Reglages) => {
    let o = rendus.get(r);
    if (!o) {
      o = await rendrePdf(cv, r);
      rendus.set(r, o);
    }
    return o;
  };
  const i = await premierQuiTient(etapes, async (r) => compterPages(await rendre(r)) <= 1);
  const choisi = (i === -1 ? etapes[etapes.length - 1] : etapes[i]) as Reglages;
  const octets = await rendre(choisi);
  return {
    octets,
    pages: compterPages(octets),
    reglages: choisi,
    ajuste: true,
    depasse: i === -1,
  };
}
