// Tiny pixel-art toolkit: low-res canvases, hand-authored sprites, Bayer dithering, a 3×5 font.
// Everything is drawn in "logical" pixels and scaled up with image-rendering: pixelated.

export function makeRng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function setup(canvas, W, H, scale) {
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

export function rect(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export const px = (ctx, x, y, c) => rect(ctx, x, y, 1, 1, c);

/** Draw a sprite given as rows of characters; '.' is transparent, other chars map through `pal`. */
export function sprite(ctx, rows, pal, x, y, { flip = false, mask = null } = {}) {
  const X = Math.round(x);
  const Y = Math.round(y);
  for (let j = 0; j < rows.length; j += 1) {
    const row = rows[j];
    for (let i = 0; i < row.length; i += 1) {
      const c = pal[row[i]];
      if (!c || (mask && !mask(i, j))) continue;
      ctx.fillStyle = c;
      ctx.fillRect(X + (flip ? row.length - 1 - i : i), Y + j, 1, 1);
    }
  }
}

/** Render a sprite to a data URL (for <img> decorations and icons). */
export function spriteURL(rows, pal, scale = 1) {
  const c = document.createElement('canvas');
  const w = Math.max(...rows.map((r) => r.length));
  const ctx = setup(c, w * scale, rows.length * scale, 1);
  ctx.scale(scale, scale);
  sprite(ctx, rows, pal, 0, 0);
  return c.toDataURL();
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

/** Vertical banded "gradient" made of flat colors with ordered dithering between bands. */
export function ditherSky(ctx, x0, y0, W, H, stops) {
  for (let y = 0; y < H; y += 1) {
    const t = y / Math.max(1, H - 1);
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k += 1;
    const [t0, c0] = stops[k];
    const [t1, c1] = stops[k + 1];
    const f = (t - t0) / (t1 - t0 || 1);
    ctx.fillStyle = c0;
    ctx.fillRect(x0, y0 + y, W, 1);
    ctx.fillStyle = c1;
    for (let i = 0; i < Math.min(4, W); i += 1) if (bayer(i, y) < f) for (let x = i; x < W; x += 4) ctx.fillRect(x0 + x, y0 + y, 1, 1);
  }
}

export function circle(ctx, cx, cy, r, c) {
  ctx.fillStyle = c;
  for (let y = -r; y <= r; y += 1) {
    const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}

export function ring(ctx, cx, cy, rx, ry, c, step = 0.04) {
  ctx.fillStyle = c;
  for (let a = 0; a < Math.PI * 2; a += step) {
    ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1);
  }
}

// 3×5 font for the few Latin labels painted into scenes (signs, marquees).
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101',
  L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010',
  W: '101101111111101', Y: '101101010010010', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111',
  3: '110001010001110', 4: '101101111001001', 7: '111001010010010', '/': '001001010100100', ' ': '000000000000000',
  '!': '010010010000010', 5: '111100110001110', 6: '011100110101010', 8: '010101010101010', 9: '010101011001110',
  '?': '110001010000010', J: '001001001101010', Q: '010101101110011', X: '101101010101101', Z: '111001010100111',
  '+': '000010111010000', '-': '000000111000000', '.': '000000000000010', ':': '000010000010000',
};
export function text(ctx, str, x, y, c) {
  ctx.fillStyle = c;
  [...str.toUpperCase()].forEach((ch, n) => {
    const g = FONT[ch] ?? FONT[' '];
    for (let i = 0; i < 15; i += 1) if (g[i] === '1') ctx.fillRect(x + n * 4 + (i % 3), y + Math.floor(i / 3), 1, 1);
  });
}
export const textWidth = (str) => str.length * 4 - 1;

/**
 * Shared animation clock (~10fps). Stops while the tab is hidden; a single frame under reduced motion.
 * Pass `el` to skip frames while that element is off-screen (saves battery on long pages and phones).
 * `lazy`: nothing is drawn, not even once, before it is on the screen.
 */
const tasks = new Set();
let timer = null;
let frame = 0;
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function animate(fn, el = null, { lazy = false } = {}) {
  let visible = !(lazy && el && 'IntersectionObserver' in window);
  let io = null;
  if (el && 'IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      const now = entries[entries.length - 1].isIntersecting;
      if (now && !visible) fn(frame); // catch up immediately when scrolled back into view
      visible = now;
    }, { rootMargin: lazy ? '150px' : '0px' });
    io.observe(el);
  }
  const task = (f) => { if (visible) fn(f); };
  tasks.add(task);
  if (visible) fn(frame);
  if (!timer && !reducedMotion()) {
    timer = setInterval(() => {
      if (document.hidden) return;
      frame += 1;
      tasks.forEach((t) => t(frame));
    }, 100);
  }
  return () => {
    tasks.delete(task);
    io?.disconnect();
    if (!tasks.size && timer) { clearInterval(timer); timer = null; }
  };
}
