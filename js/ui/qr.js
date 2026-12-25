// A small QR code generator (byte mode, error correction L, versions 1–10: up to 271 bytes).
// Used to hand the sync link to a phone, so the code never leaves this browser.

const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];      // codewords per version
const EC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18];                 // error-correction codewords per block
const BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i += 1) { EXP[i] = x; EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function errorWords(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i += 1) {
    const next = new Array(gen.length + 1).fill(0);
    gen.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= mul(g, EXP[i]); });
    gen = next;
  }
  const rem = [...data, ...new Array(n).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const f = rem[i];
    if (f) gen.forEach((g, j) => { rem[i + j] ^= mul(g, f); });
  }
  return rem.slice(data.length);
}

const MASKS = [
  (r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3),
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2,
];

const bch = (value, poly, bits) => {
  let v = value << bits;
  const top = (n) => 31 - Math.clz32(n);
  while (v && top(v) >= bits) v ^= poly << (top(v) - bits);
  return (value << bits) | v;
};

/** Rows of booleans (true = dark). Throws if the text is too long. */
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const v = TOTAL.findIndex((t, i) => bytes.length + (i >= 9 ? 3 : 2) <= t - EC[i] * BLOCKS[i]) + 1;
  if (!v) throw new Error('Text is too long for a QR code');
  const ecLen = EC[v - 1];
  const blocks = BLOCKS[v - 1];
  const capacity = TOTAL[v - 1] - ecLen * blocks;

  // Data bits: mode 0100, length, bytes, terminator, padding.
  const bits = [];
  const push = (n, len) => { for (let i = len - 1; i >= 0; i -= 1) bits.push((n >> i) & 1); };
  push(4, 4); push(bytes.length, v >= 10 ? 16 : 8); bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; data.length < capacity; i += 1) data.push(i % 2 ? 0x11 : 0xec);

  // Split into blocks (the later ones may be one longer) and interleave.
  const short = Math.floor(capacity / blocks);
  const longFrom = blocks - (capacity % blocks);
  const parts = [];
  for (let i = 0, at = 0; i < blocks; i += 1) { const len = short + (i >= longFrom ? 1 : 0); parts.push(data.slice(at, at + len)); at += len; }
  const ecs = parts.map((p) => errorWords(p, ecLen));
  const words = [];
  for (let i = 0; i <= short; i += 1) parts.forEach((p) => { if (i < p.length) words.push(p[i]); });
  for (let i = 0; i < ecLen; i += 1) ecs.forEach((e) => words.push(e[i]));

  const size = v * 4 + 17;
  const grid = Array.from({ length: size }, () => new Array(size).fill(null)); // null = data goes here
  const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < size && c < size) grid[r][c] = Boolean(on); };
  for (const [r0, c0] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
    for (let r = -1; r <= 7; r += 1) for (let c = -1; c <= 7; c += 1) {
      const d = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(r0 + r, c0 + c, d !== 2 && d !== 4);
    }
  }
  for (const r of ALIGN[v - 1]) for (const c of ALIGN[v - 1]) {
    if (grid[r][c] !== null) continue;
    for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) set(r + y, c + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
  }
  for (let i = 8; i < size - 8; i += 1) { if (grid[6][i] === null) set(6, i, i % 2 === 0); if (grid[i][6] === null) set(i, 6, i % 2 === 0); }

  const format = (g, mask) => {
    const f = bch(0b01000 | mask, 0x537, 10) ^ 0x5412;
    const bit = (i) => Boolean((f >> i) & 1);
    for (let i = 0; i < 15; i += 1) {
      if (i < 6) g[i][8] = bit(i); else if (i < 8) g[i + 1][8] = bit(i); else g[size - 15 + i][8] = bit(i);
      if (i < 8) g[8][size - 1 - i] = bit(i); else if (i === 8) g[8][7] = bit(i); else g[8][14 - i] = bit(i);
    }
    g[size - 8][8] = true;
  };
  format(grid, 0); // reserves the area
  if (v >= 7) {
    const info = bch(v, 0x1f25, 12);
    for (let i = 0; i < 18; i += 1) {
      const on = (info >> i) & 1;
      set(Math.floor(i / 3), size - 11 + (i % 3), on);
      set(size - 11 + (i % 3), Math.floor(i / 3), on);
    }
  }

  const stream = words.flatMap((w) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (w >> i) & 1));
  const cells = [];
  for (let col = size - 1, up = true; col > 0; col -= 2, up = !up) {
    if (col === 6) col -= 1;
    for (let i = 0; i < size; i += 1) for (const c of [col, col - 1]) { const r = up ? size - 1 - i : i; if (grid[r][c] === null) cells.push([r, c]); }
  }

  let best = null;
  MASKS.forEach((mask, m) => {
    const g = grid.map((row) => [...row]);
    cells.forEach(([r, c], i) => { g[r][c] = Boolean((stream[i] ?? 0) ^ (mask(r, c) === 0 ? 1 : 0)); });
    format(g, m);
    // Fewer long runs and solid squares = easier to scan.
    let bad = 0;
    for (let a = 0; a < size; a += 1) for (const at of [(b) => g[a][b], (b) => g[b][a]]) {
      for (let b = 1, run = 1; b < size; b += 1) { run = at(b) === at(b - 1) ? run + 1 : 1; bad += run === 5 ? 3 : run > 5 ? 1 : 0; }
    }
    for (let r = 1; r < size; r += 1) for (let c = 1; c < size; c += 1) if (g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) bad += 3;
    if (!best || bad < best.bad) best = { bad, g };
  });
  return best.g;
}

export function qrSVG(text, label = '') {
  const m = qrMatrix(text);
  const n = m.length + 8; // the quiet border is part of the standard
  const path = m.flatMap((row, r) => row.map((on, c) => (on ? `M${c + 4} ${r + 4}h1v1h-1z` : ''))).join('');
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${path}"/></svg>`;
}
