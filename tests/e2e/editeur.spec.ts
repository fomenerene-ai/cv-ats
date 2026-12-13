import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { accepterDialogues, creerCv, voirApercu } from './outils';

function section(page: Page, titre: string) {
  return page
    .getByTestId('section')
    .filter({ has: page.getByRole('button', { name: new RegExp(`^${titre}`) }) });
}

async function ouvrir(page: Page, titre: string) {
  const s = section(page, titre);
  await s.getByRole('button', { name: new RegExp(`^${titre}`) }).click();
  return s;
}

async function lirePdf(chemin: string) {
  const doc = await getDocument({ data: new Uint8Array(await readFile(chemin)) }).promise;
  let texte = '';
  let images = 0;
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    for (const it of (await page.getTextContent()).items) if ('str' in it) texte += it.str + ' ';
    const ops = await page.getOperatorList();
    images += ops.fnArray.filter((f) => f === OPS.paintImageXObject).length;
  }
  return { texte: texte.replace(/\s+/g, ' '), pages: doc.numPages, images };
}

test('un CV complet se crée, se réordonne et s’exporte depuis un téléphone', async ({ page }) => {
  test.setTimeout(90_000);
  accepterDialogues(page);
  await page.goto('./');
  await creerCv(page, 'CV contrôle de gestion FR');

  // Coordonnées
  await page.getByLabel('Nom complet').fill('Ménélik Éloïse Œuvré');
  await page.getByLabel('Titre du poste visé').fill('Contrôleur de gestion');
  await page.getByLabel('E-mail').fill('menelik@exemple.fr');
  await page.getByLabel('Téléphone').fill('06 12 34 56 78');
  await page.getByLabel('Ville').fill('Lyon');

  // Profil
  let s = await ouvrir(page, 'Profil');
  await s.getByRole('button', { name: 'Ajouter un résumé' }).click();
  await s
    .getByLabel('Résumé du profil')
    .fill('Contrôleur de gestion, 8 ans d’expérience en industrie.');

  // Expérience
  s = await ouvrir(page, 'Expérience professionnelle');
  await s.getByRole('button', { name: 'Ajouter une expérience' }).click();
  await s.getByLabel('Intitulé du poste').fill('Contrôleur de gestion');
  await s.getByLabel('Employeur').fill('Société Générale Équipements');
  await s.getByRole('group', { name: 'Début' }).getByLabel('Mois').selectOption('09');
  await s.getByRole('group', { name: 'Début' }).getByLabel('Année').fill('2021');
  await s.getByLabel('Poste actuel').check();
  await s
    .getByLabel('Puce 1', { exact: true })
    .fill('Réduction des délais de clôture de 8 à 5 jours');
  await s.getByRole('button', { name: 'Ajouter une puce' }).click();
  await s.getByLabel('Puce 2', { exact: true }).fill('Pilotage d’un budget de 12 M€');

  // Formation
  s = await ouvrir(page, 'Formation');
  await s.getByRole('button', { name: 'Ajouter une formation' }).click();
  await s.getByLabel('Diplôme').fill('Master CCA');
  await s.getByLabel('Établissement').fill('Université Lyon 3');

  // Compétences : saisie libre et suggestion par métier
  s = await ouvrir(page, 'Compétences');
  await s.getByRole('button', { name: 'Ajouter un groupe de compétences' }).click();
  await s.getByLabel('Compétences', { exact: true }).fill('Excel');
  await s.getByLabel('Compétences', { exact: true }).press('Enter');
  await s.getByLabel('Suggestions par métier').selectOption('controle-gestion');
  await s.getByRole('button', { name: 'Ajouter Power BI' }).click();

  // Langues
  s = await ouvrir(page, 'Langues');
  await s.getByRole('button', { name: 'Ajouter une langue' }).click();
  await s.getByLabel('Langue', { exact: true }).fill('Anglais');
  await s.getByLabel('Niveau').fill('C1');

  // Section personnalisée
  await page.getByRole('button', { name: 'Ajouter une section personnalisée' }).click();
  s = section(page, 'Projets personnels');
  await s.getByLabel('Intitulé').fill('Refonte du reporting');

  // Masquer Centres d'intérêt, remonter Compétences au-dessus de Formation
  await page.getByLabel("Afficher la section Centres d'intérêt dans le CV").uncheck();
  await page.getByRole('button', { name: 'Monter Compétences' }).click();

  // Réordonner au clavier : Langues remonte d'un cran
  const poignee = page.getByRole('button', { name: 'Déplacer la section Langues' });
  await poignee.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('section').nth(3)).toContainText('Langues');

  await expect(page.getByTestId('etat')).toHaveText('Enregistré');

  // Aperçu
  await voirApercu(page);
  await expect(page.getByTestId('etat-apercu')).toHaveText(/1 page/, { timeout: 20_000 });
  await expect(page.getByRole('img', { name: 'Aperçu, page 1' })).toBeVisible();

  // Export
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter en PDF' }).click(),
  ]);
  expect(dl.suggestedFilename()).toBe('Menelik_Eloise_OEuvre_CV_Controleur_de_gestion.pdf');
  const pdf = await lirePdf(await dl.path());

  expect(pdf.pages).toBe(1);
  expect(pdf.images).toBe(0);
  const ordre = [
    'Ménélik Éloïse Œuvré',
    'Contrôleur de gestion',
    'menelik@exemple.fr | 06 12 34 56 78 | Lyon',
    'Profil',
    'Contrôleur de gestion, 8 ans d’expérience en industrie.',
    'Expérience professionnelle',
    "Société Générale Équipements | 09/2021 - Aujourd'hui",
    '• Réduction des délais de clôture de 8 à 5 jours',
    'Pilotage d’un budget de 12 M€',
    'Compétences',
    'Excel, Power BI',
    'Langues',
    'Anglais : C1',
    'Formation',
    'Master CCA',
    'Projets personnels',
    'Refonte du reporting',
  ];
  let pos = -1;
  const sansBlancs = (x: string) => x.replace(/\s+/g, '');
  const t = sansBlancs(pdf.texte);
  for (const morceau of ordre) {
    const i = t.indexOf(sansBlancs(morceau), pos + 1);
    expect(i, `« ${morceau} » après la position ${pos}`).toBeGreaterThan(pos);
    pos = i;
  }
  expect(pdf.texte).not.toContain("Centres d'intérêt");
});

test('un CV trop long affiche l’alerte de dépassement', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./');
  await creerCv(page, 'Long');
  const s = await ouvrir(page, 'Expérience professionnelle');
  await s.getByRole('button', { name: 'Ajouter une expérience' }).click();
  const long =
    'Pilotage de la performance financière et opérationnelle du site de production. '.repeat(6);
  for (let i = 1; i <= 8; i++) {
    if (i > 1) await s.getByRole('button', { name: 'Ajouter une puce' }).click();
    await s.getByLabel(`Puce ${i}`, { exact: true }).fill(long);
  }
  await s.getByRole('button', { name: /^Dupliquer/ }).click();
  await s
    .getByRole('button', { name: /^Dupliquer/ })
    .first()
    .click();
  await voirApercu(page);
  await expect(page.getByTestId('alerte-depassement')).toContainText(/Coupez environ \d+ lignes/, {
    timeout: 40_000,
  });
});

test('dupliquer et renommer un CV depuis l’accueil', async ({ page }) => {
  page.on('dialog', (d) => void d.accept(d.type() === 'prompt' ? 'CV renommé' : undefined));
  await page.goto('./');
  await creerCv(page, 'Original');
  await page.goto('./');
  await page.getByTestId('cv-ligne').getByText('Actions').click();
  await page.getByRole('button', { name: 'Dupliquer' }).click();
  await expect(page.getByTestId('cv-ligne')).toHaveCount(2);
  await expect(page.getByTestId('cv-ligne').filter({ hasText: 'Original (copie)' })).toHaveCount(1);
  await page
    .getByTestId('cv-ligne')
    .filter({ hasText: 'Original (copie)' })
    .getByText('Actions')
    .click();
  await page.getByRole('button', { name: 'Renommer' }).click();
  await expect(page.getByTestId('cv-ligne').filter({ hasText: 'CV renommé' })).toHaveCount(1);
});
