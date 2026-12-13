// Mesure Lighthouse (profil mobile par défaut) sur le build servi par vite preview.
// Les écrans qui ont besoin d'un CV sont mesurés après import de scripts/lighthouse-demo.json
// (CV fictif) dans le même navigateur, sans vider le stockage.
// Échoue si un score passe sous le seuil de scripts/lighthouse-seuils.json.
// Usage : npm run build && npm run lighthouse
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { preview } from 'vite';

const seuils = JSON.parse(await readFile(new URL('./lighthouse-seuils.json', import.meta.url)));
const demo = new URL('./lighthouse-demo.json', import.meta.url).pathname;
const PORT_CDP = 9333;
const base = 'http://localhost:4174/cv-ats/';
const serveur = await preview({ preview: { port: 4174, strictPort: true } });
const profil = await mkdtemp(join(tmpdir(), 'cv-ats-lh-'));
const navigateur = await chromium.launchPersistentContext(profil, {
  executablePath: process.env.CHROME_PATH || undefined,
  args: [`--remote-debugging-port=${PORT_CDP}`],
  locale: 'fr-FR',
});
const echecs = [];
const lignes = [];
try {
  // Données de démonstration : import par l'écran Paramètres, comme un utilisateur.
  const page = navigateur.pages()[0] ?? (await navigateur.newPage());
  page.on('dialog', (d) => void d.accept());
  await page.goto(`${base}#/parametres`);
  await page.getByLabel('Importer un fichier JSON').setInputFiles(demo);
  await page.getByText(/Import réussi/).waitFor();

  for (const [nom, chemin] of Object.entries(seuils.pages)) {
    const r = await lighthouse(`${base}${chemin}`, {
      port: PORT_CDP,
      output: 'html',
      onlyCategories: Object.keys(seuils.scores),
      disableStorageReset: true,
    });
    await mkdir('lighthouse', { recursive: true });
    await writeFile(`lighthouse/${nom}.html`, r.report);
    for (const [cat, min] of Object.entries(seuils.scores)) {
      const score = Math.round((r.lhr.categories[cat]?.score ?? 0) * 100);
      lignes.push(
        `${nom.padEnd(12)} ${cat.padEnd(15)} ${String(score).padStart(3)} (seuil ${min})`,
      );
      if (score < min) echecs.push(`${nom} ${cat} : ${score} < ${min}`);
    }
  }
} finally {
  await navigateur.close();
  await rm(profil, { recursive: true, force: true });
  await new Promise((ok) => serveur.httpServer.close(ok));
}
console.log(lignes.join('\n'));
if (echecs.length) {
  console.error(`\nSous le seuil :\n${echecs.join('\n')}`);
  process.exit(1);
}
