// Draws the icons of the site: the b of the logo with the leaning l, on a shelf. The letter comes from the logo in index.html.
// Run from the project root (needs Chrome; its path can be given in CHROME): node icons/make-icons.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const b = readFileSync(here('../index.html'), 'utf8').match(/id="logo-b"[^>]* d="([^"]+)"/)[1];
const letter = (x, y, k) => `<path fill="#f6eedd" transform="translate(${x} ${y}) scale(${k})" d="${b}"/>`;
const lean = (x, y, w, h) => `<rect fill="#f9a93f" transform="translate(${x} ${y}) rotate(-10)" y="${-h}" width="${w}" height="${h}" rx="1.5"/>`;

const full = `${letter(9.38, 47.5, 0.86)}${lean(42.34, 47.5, 9.5, 37.5)}<rect fill="#f6eedd" x="8" y="51" width="48" height="5.6" rx="2.8"/>`;
const tab = `${letter(3, 56, 1.12)}${lean(44.37, 56, 13, 48.5)}`; // no shelf: at 16 pixels it only blurs
const svg = (inside, round, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${round}" fill="#231b36"/><g transform="translate(${32 - 32 * scale} ${32 - 32 * scale}) scale(${scale})">${inside}</g></svg>\n`;

writeFileSync(here('favicon.svg'), svg(tab, 13));

// Phones cut the corners themselves; the maskable one also needs room around the drawing.
const dir = mkdtempSync(join(tmpdir(), 'baklo-icons-'));
for (const [name, size, art] of [['icon-180', 180, svg(full, 0, 0.94)], ['icon-192', 192, svg(full, 14)], ['icon-512', 512, svg(full, 14)], ['icon-maskable-512', 512, svg(full, 0, 0.74)]]) {
  const page = join(dir, `${name}.html`);
  writeFileSync(page, `<!doctype html><style>body{margin:0;overflow:hidden}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
  execFileSync(CHROME, ['--headless', '--hide-scrollbars', `--user-data-dir=${join(dir, 'profile')}`, '--default-background-color=00000000', `--window-size=${size},${size}`, `--screenshot=${here(`${name}.png`)}`, pathToFileURL(page).href], { stdio: 'ignore' });
}
