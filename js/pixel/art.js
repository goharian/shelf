// Shared procedural pieces for the card dioramas and the page banners.

import { makeRng, rect, px, bayer, circle, ring } from './pixel.js';

export const fr = (W, k) => Math.round(W * k);

function band(stops, x, y, t) {
  let k = 0;
  while (k < stops.length - 2 && t > stops[k + 1][0]) k += 1;
  const [t0, c0] = stops[k];
  const [t1, c1] = stops[k + 1] ?? stops[k];
  const f = (t - t0) / ((t1 - t0) || 1);
  return bayer(x, y) < f ? c1 : c0;
}

function zoneAt(zones, u, blendW) {
  let i = 0;
  while (i < zones.length - 1 && u >= zones[i + 1].at) i += 1;
  const next = zones[i + 1];
  return { z: zones[i], next, mix: next ? Math.max(0, (u - (next.at - blendW)) / blendW) : 0 };
}

/** Sky split into horizontal "worlds"; each has its own banded gradient, dithered at the seams. */
export function skyZones(ctx, W, h, zones, blendW = 0.06) {
  for (let x = 0; x < W; x += 1) {
    const { z, next, mix } = zoneAt(zones, x / W, blendW);
    for (let y = 0; y < h; y += 1) {
      const zz = mix > 0 && bayer(x + 1, y + 2) < mix ? next : z;
      ctx.fillStyle = band(zz.stops, x, y, y / Math.max(1, h - 1));
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function groundZones(ctx, W, G, H, zones, blendW = 0.04) {
  const rng = makeRng(17);
  for (let x = 0; x < W; x += 1) {
    const { z, next, mix } = zoneAt(zones, x / W, blendW);
    for (let y = G; y < H; y += 1) {
      const zz = mix > 0 && bayer(x + 1, y + 2) < mix ? next : z;
      px(ctx, x, y, y === G ? zz.top : rng() < 0.1 ? zz.speck : zz.body);
    }
  }
}

export function stars(ctx, x0, x1, h, seed, n) {
  const rng = makeRng(seed);
  for (let i = 0; i < n; i += 1) {
    const x = x0 + Math.floor(rng() * (x1 - x0));
    const y = Math.floor(rng() * h);
    const r = rng();
    px(ctx, x, y, r < 0.6 ? '#4a4570' : r < 0.9 ? '#9a97c8' : '#fff4d6');
  }
}

export function ridge(ctx, x0, x1, base, amp, freq, phase, color, bottom) {
  for (let x = x0; x < x1; x += 1) {
    const y = Math.round(base + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 2) * amp * 0.35);
    rect(ctx, x, y, 1, bottom - y, color);
  }
}

export function dome(ctx, cx, hw, base, h, color, top) {
  for (let dx = -hw; dx <= hw; dx += 1) {
    const y = Math.round(base - h * (1 - (dx / hw) ** 2));
    rect(ctx, cx + dx, y, 1, base - y + 1, color);
    if (top) px(ctx, cx + dx, y, top);
  }
}

export function pine(ctx, x, base, h, c, snow) {
  for (let k = 0; k < h; k += 1) {
    const w = Math.max(0, Math.floor(((k % 4) + k / 3) * 0.55));
    rect(ctx, x - w, base - h + k, w * 2 + 1, 1, c);
    if (snow && k % 4 === 0) { px(ctx, x - w, base - h + k, snow); px(ctx, x + w, base - h + k, snow); }
  }
  rect(ctx, x, base - 1, 1, 2, '#1a120c');
}

export function flame(ctx, x, base, f, size = 1) {
  const rng = makeRng(f * 13 + x);
  for (let i = -3; i <= 3; i += 1) {
    const h = Math.max(1, Math.round(((4 - Math.abs(i)) * 2 + Math.floor(rng() * 3) - 1) * size));
    for (let k = 0; k < h; k += 1) {
      const t = k / h;
      px(ctx, x + i, base - k, t < 0.3 ? '#fff1b0' : t < 0.6 ? '#ffad42' : t < 0.85 ? '#f2603a' : '#a8302a');
    }
  }
}

/** A ringworld rising from the horizon: bright rim, land and sea on its inner face. */
export function haloArc(ctx, W, cx, hy, rx, ry) {
  const step = 0.5 / Math.max(rx, ry);
  for (let a = Math.PI; a <= Math.PI * 2; a += step) {
    const x = Math.round(cx + Math.cos(a) * rx);
    const y = Math.round(hy + Math.sin(a) * ry);
    if (x < 0 || x >= W || y < 0) continue;
    const t = 1 + Math.round((y / hy) * 4);
    px(ctx, x, y, '#dfe7f2');
    for (let k = 1; k <= t; k += 1) px(ctx, x, y + k, bayer(x, y + k) < 0.45 ? '#6f9a7a' : '#5a86a0');
    px(ctx, x, y + t + 1, '#2f4256');
  }
}

export function blackHole(ctx, x, y, s = 1) {
  const r = (n) => Math.round(n * s);
  ring(ctx, x, y, r(6), r(6), '#7a4a2a', 0.05);
  ring(ctx, x, y, r(11), r(3), '#c97a2e', 0.015);
  ring(ctx, x, y, r(9), r(2), '#ffd27a', 0.015);
  circle(ctx, x, y, r(3), '#040208');
  rect(ctx, x - r(8), y, r(16) + 1, 1, '#ffe7a8');
  circle(ctx, x, y - 1, r(2), '#040208');
}

/** Firework burst, t = 0..24. */
export function burst(ctx, x, y, t, color) {
  if (t < 0 || t > 24) return;
  if (t < 4) { for (let k = 0; k < 4; k += 1) px(ctx, x, y + 12 - t * 3 + k, '#ffe08a'); return; }
  const r = (t - 4) * 1.1;
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    px(ctx, x + Math.round(Math.cos(a) * r), y + Math.round(Math.sin(a) * r + (t - 4) ** 2 * 0.02), t < 16 ? color : '#7a5a4a');
  }
}

/** Jagged lightning bolt from (x, y0) down to y1. */
export function lightning(ctx, x, y0, y1, seed, c = '#e8f4ff') {
  const rng = makeRng(seed);
  let cx = x;
  for (let y = y0; y < y1; y += 1) {
    if (y % 3 === 0) cx += Math.round(rng() * 4 - 2);
    px(ctx, cx, y, c);
    if (rng() < 0.15) px(ctx, cx + 1, y, '#9fd0ff');
  }
  return cx;
}

/** Elongated alien cruiser drifting left. */
export function cruiser(ctx, x, y, f) {
  for (let i = 0; i < 26; i += 1) {
    const h = Math.max(1, Math.round(Math.sin((Math.PI * (i + 3)) / 31) * 3));
    rect(ctx, x + i, y - h, 1, h * 2 + 1, i % 6 === 0 ? '#7a4ab0' : '#5a2f8a');
    px(ctx, x + i, y - h, '#a47ad8');
  }
  if (f % 8 < 4) { px(ctx, x + 7, y + 1, '#ff6af0'); px(ctx, x + 15, y + 1, '#ff6af0'); }
  px(ctx, x + 26, y, '#7af0ff'); px(ctx, x + 27, y, f % 2 ? '#7af0ff' : '#2a8aa0');
}
