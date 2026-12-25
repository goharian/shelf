// Writes the list of the site's modules into index.html, so a first visit loads them side by side
// instead of discovering them one level at a time. Run after adding or removing a file: node tools/preload.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const seen = [];
const visit = (file) => {
  if (seen.includes(file)) return;
  seen.push(file);
  for (const [, to] of readFileSync(join(root, file), 'utf8').matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s+'(\.[^']+)'|^\s*import\s+'(\.[^']+)'/gm)) if (to) visit(posix.join(posix.dirname(file), to));
};
visit('js/main.js');

const page = join(root, 'index.html');
const html = readFileSync(page, 'utf8');
const nl = html.includes('\r\n') ? '\r\n' : '\n';
const block = ['  <!-- modules: node tools/preload.mjs -->', ...seen.map((f) => `  <link rel="modulepreload" href="${f}">`), '  <!-- /modules -->'].join(nl);
const next = html.includes('<!-- modules:') ? html.replace(/ *<!-- modules:[\s\S]*?<!-- \/modules -->/, block) : html.replace('</head>', `${block}${nl}</head>`);
if (process.argv.includes('--check')) { if (next !== html) { console.error('index.html: run node tools/preload.mjs'); process.exit(1); } } else writeFileSync(page, next);
console.log(`${seen.length} modules`);
