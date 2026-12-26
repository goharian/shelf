// Small pieces the franchise scenes share: timers for the easter eggs, people, towers, clouds, water, windows.

import { makeRng, rect, px, circle, bayer } from './pixel.js';

/** Frames left of a running effect: 0 when it isn't running. Counts down by one on every call. */
export function left(st, key) {
  if (!(st[key] > 0)) return 0;
  st[key] -= 1;
  return st[key] + 1;
}
/** An easter egg: where it is, what it starts and for how long, and what is said. */
export const egg = (label, place, key, frames, line, who = label) => ({ label, rect: place, hit: (st) => { st[key] = frames; return [line, who]; } });

/** Somebody 11 pixels tall, standing on `G`. c = { hair, skin, top, legs, cape }. */
export function person(ctx, x, G, c, f = 0, walking = false) {
  const step = walking && f % 6 < 3;
  if (c.cape) for (let k = 0; k < 6; k += 1) rect(ctx, x - 1 - Math.round(Math.sin((f + k) / 5) + 1) * (k > 3 ? 1 : 0), G - 7 + k, 2, 1, c.cape);
  rect(ctx, x, G - 11, 4, 2, c.hair); rect(ctx, x, G - 10, 1, 2, c.hair); rect(ctx, x + 1, G - 9, 3, 2, c.skin);
  rect(ctx, x, G - 7, 4, 4, c.top); px(ctx, x + 4, G - 6, c.top); px(ctx, x + 4, G - 5, c.skin);
  rect(ctx, x + (step ? -1 : 0), G - 3, 1, 3, c.legs); rect(ctx, x + (step ? 4 : 3), G - 3, 1, 3, c.legs);
  if (!step) rect(ctx, x + 1, G - 3, 1, 1, c.legs);
}

/** A straight building with lit windows. */
export function block(ctx, x, G, w, h, c, rng, { edge = null, lights = ['#f2c14e'], chance = 0.4, dx = 3, dy = 4 } = {}) {
  rect(ctx, x, G - h, w, h + 1, c);
  if (edge) { rect(ctx, x + w - 1, G - h, 1, h, edge); rect(ctx, x, G - h, w, 1, edge); }
  for (let y = G - h + 3; y < G - 2; y += dy) for (let q = x + 1; q < x + w - 1; q += dx) if (rng() < chance) rect(ctx, q, y, 1, 2, lights[Math.floor(rng() * lights.length)]);
}

/** A round tower with a pointed roof. */
export function turret(ctx, x, G, w, h, wall, shade, roof, light = '#ffd27a') {
  rect(ctx, x, G - h, w, h + 1, wall); rect(ctx, x + w - Math.ceil(w / 3), G - h, Math.ceil(w / 3), h + 1, shade);
  const c = x + w / 2; const top = Math.round(w * 1.3);
  for (let k = 0; k < top; k += 1) { const q = (k / top) * (w / 2 + 1); rect(ctx, c - q, G - h - top + k, q * 2, 1, roof); }
  if (light) for (let y = G - h + 3; y < G - 4; y += 7) rect(ctx, c - 1, y, 1, 2, light);
}

export function cloud(ctx, x, y, r, c, low = null) {
  for (let q = -2; q <= 2; q += 1) circle(ctx, x + q * r, y + Math.abs(q), Math.max(1, r - Math.abs(q)), c);
  if (low) rect(ctx, x - r * 2, y + r, r * 4 + 1, 1, low);
}

/** Moving water from x0 to x1. */
export function water(ctx, x0, x1, y, H, f, c, light) {
  rect(ctx, x0, y, x1 - x0, H - y, c);
  for (let q = y; q < H; q += 3) for (let x = x0 + ((q * 7 + Math.floor(f / 4)) % 11); x < x1 - 2; x += 11) rect(ctx, x, q, 3, 1, light);
}

/** A see-through glow around a point. */
export function glow(ctx, x, y, r, c, power = 0.7) {
  for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const d = Math.hypot(i, j) / r; if (d < 1 && bayer(x + i, y + j) < (1 - d) * power) px(ctx, x + i, y + j, c); }
}

export function rain(ctx, x0, x1, y1, f, n, c) {
  for (let k = 0; k < n; k += 1) { const y = (f * 3 + k * 19) % y1; const x = x0 + ((k * 37 + 400 - Math.round(y * 0.3)) % Math.max(1, x1 - x0)); rect(ctx, x, y, 1, 2, c); }
}

/** A rock pillar: narrow foot, flat top. */
export function mesa(ctx, x, G, w, h, c, light, dark) {
  for (let k = 0; k < h; k += 1) { const q = Math.round((w / 2) * (0.72 + 0.28 * Math.abs(Math.cos(k * 0.35)) + (k > h - 5 ? (k - h + 5) * 0.1 : 0))); rect(ctx, x - q, G - h + k, q * 2, 1, k % 5 === 4 ? dark : c); rect(ctx, x + q - 2, G - h + k, 2, 1, dark); }
  rect(ctx, x - w / 2, G - h, w, 1, light);
}

export function scatter(seed, n, draw) { const r = makeRng(seed); for (let k = 0; k < n; k += 1) draw(r(), r(), r(), k); }
