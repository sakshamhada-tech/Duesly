// Regenerates the app icons from the LekkaLoop mark (saffron-to-orange tile, navy "L").
// Run: node scripts/make-icons.mjs   (uses Playwright's Chromium, a dev dependency)
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * @param {number} size     output pixels
 * @param {object} opts
 * @param {boolean} opts.rounded  rounded tile on a transparent background (else full-bleed)
 * @param {number}  opts.letter   letter height as a share of the tile
 */
function svg(size, { rounded, letter }) {
  const r = rounded ? size * 0.22 : 0;
  const font = size * letter;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs>
  <rect width="${size}" height="${size}" rx="${r}" fill="url(#g)"/>
  <text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-family="Geist, Inter, 'Helvetica Neue', Arial, sans-serif" font-weight="900" font-size="${font}" fill="#1e2a4a">L</text>
</svg>`;
}

const OUTPUTS = [
  { file: "public/icons/icon-192.png", size: 192, rounded: true, letter: 0.58 },
  { file: "public/icons/icon-512.png", size: 512, rounded: true, letter: 0.58 },
  // Maskable: full-bleed, letter inside the central 80% safe zone.
  { file: "public/icons/icon-512-maskable.png", size: 512, rounded: false, letter: 0.42 },
  // iOS rounds the corners itself.
  { file: "public/icons/apple-touch-icon.png", size: 180, rounded: false, letter: 0.55 },
  { file: "src/app/icon.png", size: 64, rounded: true, letter: 0.6 },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const o of OUTPUTS) {
  await page.setViewportSize({ width: o.size, height: o.size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg(o.size, o)}</body></html>`,
  );
  await page.locator("svg").screenshot({ path: path.join(root, o.file), omitBackground: true });
  console.log("wrote", o.file);
}
await browser.close();
