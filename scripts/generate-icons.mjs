// Generates placeholder PWA icons (public/icons/*.png) with only Node built-ins.
// Run: node scripts/generate-icons.mjs   (swap in real artwork later; keep the file names).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const BG = [23, 23, 23]; // #171717, matches --primary
const FG = [255, 255, 255];

function crc32(buf) {
  let c;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** A white ring with a dot, centred. `glyph` is the glyph's outer radius as a fraction of the size. */
function png(size, { rounded, glyph }) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  const c = (size - 1) / 2;
  const outer = size * glyph;
  const inner = outer * 0.68;
  const dot = outer * 0.3;
  const corner = size * 0.22;
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      let px = BG;
      if ((d <= outer && d >= inner) || d <= dot) px = FG;
      if (rounded) {
        // Transparent-free rounded corners: fill the outside with white so the icon reads on any launcher.
        const dx = Math.max(Math.abs(x - c) - (size / 2 - corner), 0);
        const dy = Math.max(Math.abs(y - c) - (size / 2 - corner), 0);
        if (Math.hypot(dx, dy) > corner) px = FG;
      }
      raw.set(px, row + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/icons", { recursive: true });
// "any" icons: glyph fills most of the canvas. Maskable: full-bleed background, glyph inside the 80% safe zone.
writeFileSync("public/icons/icon-192.png", png(192, { rounded: false, glyph: 0.4 }));
writeFileSync("public/icons/icon-512.png", png(512, { rounded: false, glyph: 0.4 }));
writeFileSync("public/icons/icon-512-maskable.png", png(512, { rounded: false, glyph: 0.3 }));
writeFileSync("public/icons/apple-touch-icon.png", png(180, { rounded: false, glyph: 0.4 }));
console.log("Icons written to public/icons");
