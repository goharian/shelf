// Draws the app icons from the pixel chest sprite. Run from the project root: node icons/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { HUD } from '../js/pixel/sprites.js';

const { rows, pal } = HUD.chest;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const BG = rgb('#1d1829');

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function png(size, fill) {
  const cell = Math.floor((size * fill) / 10); // the chest itself is 10 cells wide and 9 tall
  const x0 = Math.floor((size - cell * 10) / 2) - cell;
  const y0 = Math.floor((size - cell * 9) / 2) - cell;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const c = pal[rows[Math.floor((y - y0) / cell)]?.[Math.floor((x - x0) / cell)]];
      raw.set(c ? rgb(c) : BG, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

for (const [name, size, fill] of [['icon-180', 180, 0.72], ['icon-192', 192, 0.78], ['icon-512', 512, 0.78], ['icon-maskable-512', 512, 0.56]]) {
  writeFileSync(new URL(`${name}.png`, import.meta.url), png(size, fill));
}
