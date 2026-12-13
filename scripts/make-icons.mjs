// Génère les icônes PWA à partir d'un SVG : node scripts/make-icons.mjs
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const ACCENT = '#1F3A5F';

/** Feuille de CV stylisée. `marge` en fraction : zone sûre des icônes maskable. */
function svg(taille, marge = 0, coins = true) {
  const s = taille;
  const z = s * (1 - 2 * marge);
  const o = s * marge;
  const u = z / 64;
  const x = (v) => o + v * u;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" ${coins ? `rx="${s * 0.19}"` : ''} fill="${ACCENT}"/>
  <rect x="${x(16)}" y="${x(12)}" width="${32 * u}" height="${40 * u}" rx="${3 * u}" fill="#fff"/>
  <rect x="${x(21)}" y="${x(19)}" width="${22 * u}" height="${3 * u}" rx="${1.5 * u}" fill="${ACCENT}"/>
  <rect x="${x(21)}" y="${x(27)}" width="${18 * u}" height="${2 * u}" rx="${u}" fill="#94A3B8"/>
  <rect x="${x(21)}" y="${x(33)}" width="${22 * u}" height="${2 * u}" rx="${u}" fill="#94A3B8"/>
  <rect x="${x(21)}" y="${x(39)}" width="${14 * u}" height="${2 * u}" rx="${u}" fill="#94A3B8"/>
</svg>`;
}

const sorties = [
  ['public/icons/icon-192.png', svg(192)],
  ['public/icons/icon-512.png', svg(512)],
  ['public/icons/icon-maskable-512.png', svg(512, 0.12, false)],
  ['public/icons/apple-touch-icon.png', svg(180, 0.06, false)],
  // Extension navigateur (Phase 6)
  ...[16, 32, 48, 128].map((t) => [`extension/public/icons/${t}.png`, svg(t)]),
];

await mkdir('public/icons', { recursive: true });
await mkdir('extension/public/icons', { recursive: true });
for (const [fichier, contenu] of sorties) {
  await sharp(Buffer.from(contenu)).png().toFile(fichier);
  console.log('écrit', fichier);
}
