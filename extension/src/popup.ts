import type { Diagnostic } from './diagnostic';
import { lienApp } from './format';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const en = !navigator.language.toLowerCase().startsWith('fr');

const TEXTES = {
  lecture: en ? 'Reading the job ad…' : "Lecture de l'offre…",
  interdit: en
    ? 'This page cannot be read (browser page or store). Open a job ad and try again.'
    : 'Cette page ne peut pas être lue (page du navigateur ou boutique). Ouvrez une offre et réessayez.',
  vide: en
    ? 'No job ad found. Select the ad text on the page, then click the icon again.'
    : "Aucune offre trouvée. Sélectionnez le texte de l'offre dans la page, puis cliquez à nouveau sur l'icône.",
  trouve: en ? 'Check the fields, then send.' : 'Vérifiez les champs, puis envoyez.',
  copie: en ? 'Diagnostic copied.' : 'Diagnostic copié.',
  source: {
    jsonld: en
      ? 'Read from the page’s structured data.'
      : 'Lu dans les données structurées de la page.',
    site: en ? 'Read from the site layout.' : 'Lu dans la mise en page du site.',
    selection: en ? 'Taken from your selection.' : 'Pris dans votre sélection.',
    page: en
      ? 'Taken from the main block of the page: check it.'
      : 'Pris dans le bloc principal de la page : à vérifier.',
  },
};

async function capturer(): Promise<Diagnostic | null> {
  const [onglet] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!onglet?.id) return null;
  await chrome.scripting.executeScript({ target: { tabId: onglet.id }, files: ['capture.js'] });
  const [r] = await chrome.scripting.executeScript({
    target: { tabId: onglet.id },
    func: () => (window as unknown as { __cvAtsOffre?: unknown }).__cvAtsOffre ?? null,
  });
  return (r?.result as Diagnostic | null | undefined) ?? null;
}

/** Bouton « Copier le diagnostic », pour signaler un champ faux ou vide. */
function proposerDiagnostic(rapport: string) {
  const bouton = $<HTMLButtonElement>('diagnostic');
  bouton.hidden = false;
  bouton.addEventListener('click', () => {
    void navigator.clipboard.writeText(rapport).then(() => {
      $('diagnostic-etat').textContent = TEXTES.copie;
    });
  });
}

async function demarrer() {
  const etat = $<HTMLParagraphElement>('etat');
  etat.textContent = TEXTES.lecture;
  let capture: Diagnostic | null;
  try {
    capture = await capturer();
  } catch {
    etat.textContent = TEXTES.interdit;
    etat.className = 'erreur';
    return;
  }
  if (capture) proposerDiagnostic(capture.rapport);
  const offre = capture?.offre;
  if (!offre?.description) {
    etat.textContent = TEXTES.vide;
    etat.className = 'erreur';
    return;
  }
  etat.textContent = TEXTES.trouve;
  const champs = {
    titre: $<HTMLInputElement>('f-titre'),
    entreprise: $<HTMLInputElement>('f-entreprise'),
    lieu: $<HTMLInputElement>('f-lieu'),
    description: $<HTMLTextAreaElement>('f-description'),
  };
  for (const k of Object.keys(champs) as (keyof typeof champs)[]) champs[k].value = offre[k];
  if (offre.source) $('source').textContent = TEXTES.source[offre.source];
  const form = $<HTMLFormElement>('formulaire');
  form.hidden = false;
  const url = offre.url;
  const rapport = capture?.rapport ?? '';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void chrome.tabs.create({
      url: lienApp(
        {
          titre: champs.titre.value,
          entreprise: champs.entreprise.value,
          lieu: champs.lieu.value,
          description: champs.description.value,
          url,
        },
        undefined,
        rapport,
      ),
    });
    window.close();
  });
}

if (en) {
  document.documentElement.lang = 'en';
  $('envoyer').textContent = 'Send to CV ATS';
  $('diagnostic').textContent = 'Copy the capture diagnostic';
  $('confidentialite').textContent =
    'Reads this tab only. Nothing is stored. The ad is sent only to the CV ATS app, in the link that opens.';
  for (const [id, t] of [
    ['f-titre', 'Job title'],
    ['f-entreprise', 'Company'],
    ['f-lieu', 'Location'],
    ['f-description', 'Description'],
  ] as const) {
    const label = $(id).parentElement;
    if (label?.firstChild) label.firstChild.textContent = `${t} `;
  }
}
void demarrer();
