import { expect, test, type Page } from '@playwright/test';
import { creerCv } from './outils';
import { activerIa, simulerApi, type AppelSimule } from './outilsIa';

const PUCE = 'Réduction des délais de clôture de 8 à 5 jours';
const OFFRE =
  'Contrôleur de gestion industriel. Maîtrise de Power BI et SAP exigée. 7 ans d’expérience. Clôtures mensuelles.';

function section(page: Page, titre: RegExp) {
  return page.getByTestId('section').filter({ has: page.getByRole('button', { name: titre }) });
}

async function preparer(page: Page, repondre: (a: AppelSimule) => unknown) {
  const appels = await simulerApi(page, repondre);
  await activerIa(page);
  // Consentement donné une fois pour toutes.
  await page.goto('./');
  await creerCv(page, 'CV base');
  await page.getByLabel('Titre du poste visé').fill('Contrôleur de gestion');
  const s = section(page, /^Expérience professionnelle/);
  await s.getByRole('button', { name: /^Expérience professionnelle/ }).click();
  await s.getByRole('button', { name: 'Ajouter une expérience' }).click();
  await s.getByLabel('Intitulé du poste').fill('Contrôleur de gestion');
  await s.getByLabel('Employeur').fill('Acme');
  await s.getByLabel('Puce 1', { exact: true }).fill(PUCE);
  await expect(page.getByTestId('etat')).toHaveText('Enregistré');
  return appels;
}

async function consentir(page: Page) {
  const b = page.getByRole('button', { name: /J'ai compris/ });
  if (await b.isVisible().catch(() => false)) await b.click();
}

async function ouvrirOffre(page: Page) {
  const onglet = page.getByRole('tab', { name: 'Analyse' });
  if (await onglet.isVisible()) await onglet.click();
  const offre = page.getByLabel(/Texte de l.offre/);
  if (!(await offre.isVisible())) await page.getByText("Offre d'emploi").click();
  await offre.fill(OFFRE);
}

test('adaptation : revue section par section, nouvelle version, original intact', async ({
  page,
}) => {
  const appels = await preparer(page, (a) => {
    expect(a.message).toContain('<offre>');
    expect(a.model).toBe('claude-opus-5-5');
    return {
      titre: 'Contrôleur de gestion industriel',
      profil: '',
      experiences: [
        {
          id: /"id": "([^"]+)"/.exec(a.message)?.[1] ?? '',
          puces: ['Clôtures mensuelles réduites de 8 à 5 jours, 7 ans de pratique'],
        },
      ],
      competences: [],
      remarques: ['SAP demandé par l’offre, absent du CV.'],
    };
  });
  await ouvrirOffre(page);
  await page.getByRole('button', { name: /Adapter le CV à cette offre/ }).click();
  await consentir(page);

  const dlg = page.getByRole('dialog');
  await expect(dlg.getByTestId('bloc-revue')).toHaveCount(2);
  await expect(dlg.getByTestId('suggestion-avant').nth(1)).toContainText(PUCE);
  // « 7 ans » vient de l'offre, pas du CV : remplacé.
  await expect(dlg.getByTestId('suggestion-apres').nth(1)).toContainText('[X] ans de pratique');
  await expect(dlg.getByTestId('suggestion-notes')).toContainText('SAP');
  // On ne garde que les puces.
  await dlg.getByRole('checkbox').first().uncheck();
  await dlg.getByRole('button', { name: 'Créer la version adaptée' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toContainText('CV base ·');
  await page.goto('./');
  await expect(page.getByTestId('cv-ligne')).toHaveCount(2);
  // Original intact
  await page
    .getByTestId('cv-ligne')
    .filter({ hasText: /^CV base(?! ·)/ })
    .getByRole('link')
    .first()
    .click();
  const s = section(page, /^Expérience professionnelle/);
  await s.getByRole('button', { name: /^Expérience professionnelle/ }).click();
  await expect(s.getByLabel('Puce 1', { exact: true })).toHaveValue(PUCE);
  expect(appels).toHaveLength(1);
});

test('traduction : nouveau CV en anglais, titres standards, original intact', async ({ page }) => {
  await preparer(page, (a) => {
    const entrees = JSON.parse(/<texte>\n([\s\S]*)\n<\/texte>/.exec(a.message)?.[1] ?? '[]') as {
      k: string;
      v: string;
    }[];
    return {
      traductions: entrees.map((e) => ({
        k: e.k,
        v: e.v === PUCE ? 'Cut closing time from 8 to 5 days' : 'Financial Controller',
      })),
      remarques: [],
    };
  });
  await page.getByRole('button', { name: 'Traduire en anglais' }).click();
  await consentir(page);
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByTestId('suggestion-apres').filter({ hasText: 'Cut closing' })).toHaveCount(
    1,
  );
  await dlg.getByRole('button', { name: 'Créer le CV traduit' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CV base (EN)');
  await expect(page.getByRole('button', { name: /^Experience/ })).toBeVisible();
  await page.goto('./');
  await expect(page.getByTestId('cv-ligne')).toHaveCount(2);
});

test('compétences par métier : rien n’est ajouté sans case cochée', async ({ page }) => {
  await preparer(page, () => ({
    suggestions: [
      { competence: 'SAP', raison: 'ERP courant' },
      { competence: 'VBA', raison: 'Automatisation' },
    ],
    remarques: [],
  }));
  const s = section(page, /^Compétences/);
  await s.getByRole('button', { name: /^Compétences/ }).click();
  await s.getByRole('button', { name: 'Ajouter un groupe de compétences' }).click();
  await s.getByRole('button', { name: 'Compétences par métier' }).click();
  await consentir(page);
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByRole('checkbox', { name: /SAP/ })).not.toBeChecked();
  await expect(dlg.getByRole('button', { name: 'Appliquer' })).toBeDisabled();
  await dlg.getByRole('checkbox', { name: /VBA/ }).check();
  await expect(dlg.getByTestId('suggestion-apres')).toContainText('VBA');
  await dlg.getByRole('button', { name: 'Appliquer' }).click();
  await expect(s.getByRole('listitem').filter({ hasText: 'VBA' })).toHaveCount(1);
  await expect(s.getByText('SAP', { exact: true })).toHaveCount(0);
});

test('mots-clés enrichis : utilisés par l’analyse seulement si la case est cochée', async ({
  page,
}) => {
  await preparer(page, () => ({
    motsCles: [
      { terme: 'Power BI', synonymes: ['PowerBI'], importance: 'haute' },
      { terme: 'clôtures', synonymes: ['clôture'], importance: 'moyenne' },
    ],
    remarques: [],
  }));
  await ouvrirOffre(page);
  await page.getByRole('button', { name: 'Mots-clés enrichis' }).click();
  await consentir(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Appliquer' }).click();
  const caseIa = page.getByRole('checkbox', { name: /mots-clés enrichis/ });
  await expect(caseIa).toBeChecked();
  await expect(page.getByText('Présents dans le CV (1)')).toBeVisible();
  await caseIa.uncheck();
  await expect(caseIa).not.toBeChecked();
});

test('coach : réponse en flux, nombre inventé masqué, CV inchangé', async ({ page }) => {
  const appels = await preparer(
    page,
    () => 'Votre première puce est solide. Ajoutez le gain : par exemple 37 % de temps gagné.',
  );
  await page.getByRole('button', { name: 'Coach CV' }).click();
  await consentir(page);
  await page.getByLabel('Votre question au coach').fill('Que penses-tu de mes puces ?');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  const rep = page.getByTestId('coach-reponse');
  await expect(rep).toContainText('Votre première puce est solide');
  await expect(rep).toContainText('[X] % de temps gagné');
  await expect(rep).not.toContainText('37');
  expect(appels[0]?.system).toContain("N'invente rien");
  expect(appels[0]?.system).toContain(PUCE);
  await page.getByRole('button', { name: 'Fermer' }).click();
  await page.goto('./#/parametres');
  await expect(page.getByTestId('compteur-ia')).toContainText('Coach');
});
