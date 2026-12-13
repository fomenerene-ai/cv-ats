// Mesure Lighthouse (profil mobile par défaut) sur le build servi par vite preview.
// Échoue si un score passe sous le seuil de scripts/lighthouse-seuils.json.
// Usage : npm run build && npm run lighthouse
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const seuils = JSON.parse(await readFile(new URL('./lighthouse-seuils.json', import.meta.url)));
const serveur = await preview({ preview: { port: 4174, strictPort: true } });
const base = 'http://localhost:4174/cv-ats/';
const chrome = await chromeLauncher.launch({
  chromePath: process.env.CHROME_PATH ?? chromium.executablePath(),
  chromeFlags: ['--headless=new', '--no-sandbox'],
});
const echecs = [];
const lignes = [];
try {
  for (const [nom, chemin] of Object.entries(seuils.pages)) {
    const r = await lighthouse(`${base}${chemin}`, {
      port: chrome.port,
      output: 'html',
      onlyCategories: Object.keys(seuils.scores),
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
  chrome.kill();
  await new Promise((ok) => serveur.httpServer.close(ok));
}
console.log(lignes.join('\n'));
if (echecs.length) {
  console.error(`\nSous le seuil :\n${echecs.join('\n')}`);
  process.exit(1);
}
