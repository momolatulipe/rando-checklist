// Génère les icônes de l'app (PNG + SVG) sans dépendance : node scripts/make-icons.mjs
// Dessin : sac à dos blanc sur fond bleu, avec une coche sur la poche.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'icons');
mkdirSync(out, { recursive: true });

const BLUE = [31, 95, 139];
const WHITE = [255, 255, 255];
const LIGHT = [190, 215, 232];

// Géométrie en unités 0..1 ; la zone sûre d'une icône « maskable » est le disque central de rayon 0.4.
// Formes de l'arrière vers l'avant : rectangles arrondis.
const shapes = [
  { cx: 0.5, cy: 0.245, w: 0.17, h: 0.13, r: 0.06, color: WHITE }, // poignée
  { cx: 0.5, cy: 0.255, w: 0.09, h: 0.07, r: 0.03, color: BLUE },
  { cx: 0.27, cy: 0.6, w: 0.1, h: 0.2, r: 0.045, color: LIGHT }, // poches de côté
  { cx: 0.73, cy: 0.6, w: 0.1, h: 0.2, r: 0.045, color: LIGHT },
  { cx: 0.5, cy: 0.52, w: 0.42, h: 0.5, r: 0.12, color: WHITE }, // sac
  { cx: 0.5, cy: 0.4, w: 0.26, h: 0.03, r: 0.015, color: BLUE }, // rabat
  { cx: 0.5, cy: 0.6, w: 0.29, h: 0.23, r: 0.05, color: BLUE }, // poche
];
const check = { pts: [[0.43, 0.605], [0.48, 0.655], [0.575, 0.55]], width: 0.035, color: WHITE };

function inRoundRect(x, y, { cx, cy, w, h, r }) {
  const dx = Math.max(Math.abs(x - cx) - (w / 2 - r), 0);
  const dy = Math.max(Math.abs(y - cy) - (h / 2 - r), 0);
  return dx * dx + dy * dy <= r * r;
}


/** Distance d'un point à un segment. */
function distance(x, y, [ax, ay], [bx, by]) {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}

function colorAt(x, y) {
  const [a, b, c] = check.pts;
  if (Math.min(distance(x, y, a, b), distance(x, y, b, c)) <= check.width / 2) return check.color;
  return shapes.findLast((s) => inRoundRect(x, y, s))?.color ?? BLUE;
}

function render(size) {
  const ss = 4; // sur-échantillonnage pour lisser les bords
  const px = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    px[y * (size * 3 + 1)] = 0; // filtre PNG « aucun »
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const c = colorAt((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size);
          acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
        }
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) px[o + k] = Math.round(acc[k] / (ss * ss));
    }
  }
  return png(size, size, px);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8 bits, RVB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) writeFileSync(join(out, `icon-${size}.png`), render(size));
writeFileSync(join(out, 'apple-touch-icon.png'), render(180));

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const s = (v) => +(v * 100).toFixed(2);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="${hex(BLUE)}"/>
${shapes.map((q) => `<rect x="${s(q.cx - q.w / 2)}" y="${s(q.cy - q.h / 2)}" width="${s(q.w)}" height="${s(q.h)}" rx="${s(q.r)}" fill="${hex(q.color)}"/>`).join('\n')}
<polyline points="${check.pts.map(([x, y]) => `${s(x)},${s(y)}`).join(' ')}" fill="none" stroke="${hex(check.color)}" stroke-width="${s(check.width)}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
writeFileSync(join(out, 'icon.svg'), svg);
console.log('icônes écrites dans icons/');
