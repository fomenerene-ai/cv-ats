// Construit l'extension (extension/dist) et le favori du téléphone (public/favori.js).
// node scripts/build-extension.mjs
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const SORTIE = 'extension/dist';

async function iife(entree, nom, sortie, minifier = false) {
  await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    build: {
      outDir: sortie,
      emptyOutDir: false,
      minify: minifier,
      target: 'es2020',
      lib: { entry: entree, formats: ['iife'], name: nom, fileName: () => `${nom}.js` },
    },
  });
}

await rm(SORTIE, { recursive: true, force: true });
await mkdir(SORTIE, { recursive: true });
await cp('extension/public', SORTIE, { recursive: true });
await iife('extension/src/capture.ts', 'capture', SORTIE);
await iife('extension/src/popup.ts', 'popup', SORTIE);

// Favori : script minifié, servi par la PWA qui le présente à copier.
const temp = 'node_modules/.tmp/favori';
await iife('extension/src/favori.ts', 'favori', temp, true);
const code = (await readFile(`${temp}/favori.js`, 'utf8')).trim();
await writeFile('public/favori.js', `${code}\n`);
console.log(`extension : ${SORTIE} ; favori : ${code.length} caractères`);
