// Génère les icônes de CV ATS et le favicon avec npm run icons.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

// Le système applique son propre contour aux icônes Apple et maskable.
function svg(taille, echelle = 1, coins = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="fond" x2="1" y2="1">
      <stop stop-color="#0024ff"/>
      <stop offset=".46" stop-color="#0508da"/>
      <stop offset="1" stop-color="#02048b"/>
    </linearGradient>
    <linearGradient id="pli" x2=".8" y2="1">
      <stop stop-color="#a8bdff"/>
      <stop offset="1" stop-color="#7895ff"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="${coins ? 26 : 0}" fill="url(#fond)"/>
  <g transform="translate(64 64) scale(${echelle}) translate(-64 -64)">
    <path fill="#fff" d="M38 25H76L91 41V54L64 81L56 73A8.5 8.5 0 0 0 44 85L58 99A8.5 8.5 0 0 0 70 99L91 78V96A8 8 0 0 1 83 104H38A8 8 0 0 1 30 96V33A8 8 0 0 1 38 25Z"/>
    <path fill="url(#pli)" d="M76 25Q77 25 79 27L89 38Q91 40 91 41H81Q76 41 76 36Z"/>
    <path fill="none" stroke="#0413e8" stroke-width="6" stroke-linecap="round" d="M40 43H71M40 55H61"/>
    <path fill="none" stroke="#00f5bd" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round" d="M50 79L64 93L101 56"/>
  </g>
</svg>\n`;
}

const sorties = [
  ['public/icons/icon-192.png', svg(192)],
  ['public/icons/icon-512.png', svg(512)],
  // Tout le symbole reste dans le cercle central de rayon 40 %.
  ['public/icons/icon-maskable-512.png', svg(512, 0.96, false)],
  ['public/icons/apple-touch-icon.png', svg(180, 1, false)],
  ...[16, 32, 48, 128].map((t) => [`extension/public/icons/${t}.png`, svg(t, 1.16)]),
];

await mkdir('public/icons', { recursive: true });
await mkdir('extension/public/icons', { recursive: true });
await writeFile('public/favicon.svg', svg(64, 1.16));
for (const [fichier, contenu] of sorties) {
  await sharp(Buffer.from(contenu)).png().toFile(fichier);
  console.log('écrit', fichier);
}
