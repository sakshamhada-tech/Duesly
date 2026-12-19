// Regenerates the app icons from the Duesly brand files in public/brand
// (saffron bubble D with a midnight tick, on midnight).
// Run: node scripts/make-icons.mjs   (uses sharp, which Next.js already installs)
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brand = (f) => readFile(path.join(root, "public/brand", f), "utf8");

const icon = await brand("duesly-icon.svg");
const maskable = await brand("duesly-icon-maskable.svg");
// iOS rounds the corners itself, so its icon is a full square.
const square = icon.replace('rx="27"', 'rx="0"');

const OUTPUTS = [
  { file: "public/icons/icon-192.png", svg: icon, size: 192 },
  { file: "public/icons/icon-512.png", svg: icon, size: 512 },
  // Maskable: full-bleed, mark inside the central safe zone.
  { file: "public/icons/icon-512-maskable.png", svg: maskable, size: 512 },
  { file: "public/icons/apple-touch-icon.png", svg: square, size: 180 },
  { file: "src/app/icon.png", svg: icon, size: 64 },
];

for (const o of OUTPUTS) {
  await sharp(Buffer.from(o.svg), { density: 1200 }).resize(o.size, o.size).png().toFile(path.join(root, o.file));
  console.log("wrote", o.file);
}
