// Marvel: a golden city in space, a night skyline with a hole in the sky, and a hidden city in the jungle.
// Original pixel art; shapes and colours only.

import { makeRng, rect, px, sprite, circle, ring } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, dome, lightning } from './art.js';
import { SPIDER_HERO, ARMOR_FLYER } from './sprites.js';

const BRIDGE = ['#e8505a', '#f29a42', '#f2dc5a', '#6ad07a', '#5aa8f0', '#a06af0'];
const STONES = ['#5a9af8', '#f2d24a', '#e8404a', '#a45af0', '#5ad06a', '#f28a32'];

/** A pointed golden hall. */
function spire(ctx, x, base, h, half) {
  for (let y = 0; y < h; y += 1) {
    const w = Math.round(half * Math.min(1, (y / h) * 1.5));
    rect(ctx, x - w, base - h + y, w + 1, 1, '#a8742a'); rect(ctx, x + 1, base - h + y, w, 1, '#f2c860');
  }
  px(ctx, x, base - h - 1, '#fff1b0');
  for (let y = base - Math.round(h * 0.5); y < base - 1; y += 4) px(ctx, x + 1, y, '#7a4a1a');
}

function palm(ctx, x, G, h) {
  for (let k = 0; k < h; k += 1) px(ctx, x + Math.round(k * 0.15), G - k, k % 3 ? '#3a2a30' : '#5a4038');
  const tx = x + Math.round(h * 0.15);
  for (const [sx, s] of [[-1, 0.5], [-1, 0.12], [1, 0.5], [1, 0.12]]) for (let k = 0; k < 7; k += 1) px(ctx, tx + sx * k, G - h - 1 + Math.round(k * k * 0.09 + k * s - 1), k % 2 ? '#2f7a5a' : '#4aa878');
}

/** The hole in the sky, `open` = 0..1. */
function portal(ctx, x, y, f, open) {
  const rx = Math.round(9 + open * 15); const ry = Math.round(3 + open * 5);
  for (let j = -ry; j <= ry; j += 1) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); rect(ctx, x - w, y + j, w * 2 + 1, 1, '#05040e'); }
  for (let k = 0; k < 7; k += 1) px(ctx, x - rx + 5 + ((k * 13) % Math.max(1, rx * 2 - 9)), y - 1 + (k % 3), '#9a97c8');
  ring(ctx, x, y, rx, ry, '#3a6ae0', 0.03); ring(ctx, x, y, rx + 1, ry + 1, '#2a3a8a', 0.03);
  for (let k = 0; k < 16; k += 1) { const a = k * 0.39 + f / 9; px(ctx, x + Math.round(Math.cos(a) * rx), y + Math.round(Math.sin(a) * ry), k % 3 ? '#7ab8ff' : '#ffffff'); }
}

export const MARVEL_SCENE = {
  place: 'העיר שאף פעם לא נחה',
  h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14);
    skyZones(ctx, W, G + 1, [
      { at: 0, stops: [[0, '#0c0820'], [0.5, '#2a1450'], [0.85, '#6a2a7a'], [1, '#a8508a']] },
      { at: 0.32, stops: [[0, '#090b1e'], [0.55, '#1a1c42'], [0.85, '#4a2a52'], [1, '#8a3f56']] },
      { at: 0.78, stops: [[0, '#1a1440'], [0.5, '#4a2a6a'], [0.8, '#c05a72'], [1, '#f2a860']] },
    ], 0.12);
    stars(ctx, 0, fr(W, 0.34), Math.round(G * 0.75), 12, Math.round(W * 0.2));
    stars(ctx, fr(W, 0.3), W, Math.round(G * 0.35), 44, Math.round(W * 0.14));

    // Space: a ringed planet, a golden city on a floating rock, and a bridge of light.
    const pX = fr(W, 0.05) + 4;
    circle(ctx, pX, 18, 7, '#5a4a9a'); circle(ctx, pX - 2, 16, 4, '#7a6ac0'); ring(ctx, pX, 18, 13, 3, '#c8a0e0', 0.03);
    const c = (g.gold = fr(W, 0.13)); const y = G - 28;
    const half = Math.max(20, Math.min(34, fr(W, 0.09)));
    for (let k = 0; k < 17; k += 1) { const w = Math.round(half * (1 - (k / 17) ** 1.4)); rect(ctx, c - w, y + k, w * 2 + 1, 1, k < 2 ? '#8a6a5a' : k % 4 ? '#3a2a48' : '#4a3658'); }
    [[-0.72, 14], [0.72, 15], [-0.42, 24], [0.42, 26], [0, 40]].forEach(([k, h]) => spire(ctx, c + Math.round(half * k), y, h, h > 30 ? 6 : 4));
    rect(ctx, c - half, y - 2, half * 2 + 1, 2, '#d8a040');
    g.bridge = [c + half, y];
    const end = fr(W, 0.3);
    for (let x = c + half; x < end + 14; x += 1) { const t = (x - c - half) / (end + 14 - c - half); BRIDGE.forEach((col, i) => { if (t < 0.75 || (x + i) % 3) px(ctx, x, y + i + Math.round(t * t * 20), col); }); }

    // The skyline.
    const from = fr(W, 0.31); const to = fr(W, 0.79);
    ridge(ctx, from, to, G - 20, 5, 0.2, 1, '#1c1a3a', G + 1);
    const rng = makeRng(61);
    g.windows = [];
    g.tower = Math.round((from + to) / 2);
    for (let x = from; x < to;) {
      const w = 7 + Math.floor(rng() * 8); const h = 16 + Math.floor(rng() * 34);
      const dark = x % 2 ? '#0f0e22' : '#141230';
      rect(ctx, x, G - h, w, h + 1, dark); rect(ctx, x + w - 1, G - h, 1, h, '#262348');
      const top = rng();
      if (top < 0.3) { rect(ctx, x + 2, G - h - 4, 3, 4, dark); px(ctx, x + 3, G - h - 5, dark); } else if (top < 0.55) { rect(ctx, x + Math.floor(w / 2), G - h - 7, 1, 7, dark); px(ctx, x + Math.floor(w / 2), G - h - 8, '#e8505a'); }
      for (let wy = G - h + 3; wy < G - 2; wy += 3) for (let wx = x + 1; wx < x + w - 2; wx += 2) if (rng() < 0.4) { const col = ['#f2c14e', '#ffe08a', '#8ab8e8'][Math.floor(rng() * 3)]; if (Math.abs(wx - g.tower) > 9) g.windows.push([wx, wy, dark]); px(ctx, wx, wy, col); }
      x += w + (rng() < 0.3 ? 2 : 0);
    }
    // The tall one, with a curved crown and a landing deck.
    const t = g.tower;
    for (let k = 0; k < 66; k += 1) { const w = k < 14 ? Math.round(2 + k * 0.42) : 8; rect(ctx, t - (k < 14 ? w - 2 : w), G - 66 + k, (k < 14 ? w - 2 : w) + w + 1, 1, '#2a3560'); rect(ctx, t + w - 2, G - 66 + k, 2, 1, '#5a78b0'); }
    for (let wy = G - 48; wy < G - 2; wy += 4) rect(ctx, t - 6, wy, 11, 1, wy % 8 < 4 ? '#8ac8f0' : '#4a6a9a');
    rect(ctx, t - 17, G - 50, 12, 2, '#5a78b0'); rect(ctx, t - 17, G - 51, 12, 1, '#9ab8e0'); px(ctx, t - 12, G - 48, '#2a3560');
    g.portal = [t + Math.min(26, fr(W, 0.1)), 13];

    // The hidden city: violet lights between the trees, and a great stone cat.
    const j = fr(W, 0.79);
    circle(ctx, fr(W, 0.96), G - 40, 7, '#ffd890');
    ridge(ctx, j, W, G - 24, 6, 0.09, 2, '#4a2a52', G + 1);
    g.jungle = [];
    for (const [k, h] of [[0.81, 30], [0.845, 40], [0.96, 34], [0.985, 26]]) {
      const x = fr(W, k);
      for (let q = 0; q < h; q += 1) { const w = q < 7 ? Math.round(q * 0.5) : 3; rect(ctx, x - w, G - h + q, w * 2 + 1, 1, '#2a1e44'); px(ctx, x + w, G - h + q, '#6a4a90'); }
      for (let q = 9; q < h - 4; q += 5) rect(ctx, x - 2, G - h + q, 4, 1, '#b48af8');
      g.jungle.push([x, G - h]);
    }
    const cat = (g.cat = fr(W, 0.905));
    rect(ctx, cat - 11, G - 9, 23, 10, '#2a2238'); rect(ctx, cat - 11, G - 9, 23, 1, '#5a4a70');
    for (let k = 0; k < 20; k += 1) rect(ctx, cat - 4 - Math.round(k * 0.18), G - 29 + k, 9 + Math.round(k * 0.36), 1, k % 5 ? '#17121f' : '#1f1829');
    circle(ctx, cat, G - 32, 5, '#17121f'); rect(ctx, cat - 5, G - 40, 3, 5, '#17121f'); rect(ctx, cat + 3, G - 40, 3, 5, '#17121f');
    rect(ctx, cat - 2, G - 29, 5, 3, '#241c30'); px(ctx, cat, G - 29, '#5a4a70');
    for (let k = 0; k < 9; k += 1) px(ctx, cat - 4 + k, G - 24 + Math.round(Math.sin((k / 8) * Math.PI) * 2), '#c8b4e8');
    dome(ctx, fr(W, 0.86), fr(W, 0.035), G, 8, '#1f5a44', '#3f9a70'); dome(ctx, fr(W, 0.97), fr(W, 0.045), G, 10, '#1a4c3c', '#358a64');
    palm(ctx, fr(W, 0.875), G, 17); palm(ctx, fr(W, 0.945), G, 14);

    groundZones(ctx, W, G, H, [
      { at: 0, top: '#7a5a9a', body: '#1e1430', speck: '#3a2850' },
      { at: 0.31, top: '#5a5a72', body: '#17172a', speck: '#242440' },
      { at: 0.79, top: '#4aa070', body: '#143428', speck: '#24604a' },
    ], 0.04);
    for (let x = fr(W, 0.32); x < fr(W, 0.78); x += 1) if (x % 9 < 5) px(ctx, x, G + 8, '#c8a84a');
    // A hammer nobody can lift.
    const h = (g.hammer = fr(W, 0.26));
    circle(ctx, h, G + 1, 6, '#4a3a5a'); rect(ctx, h - 6, G + 1, 13, 5, '#35284a');
    rect(ctx, h - 5, G - 9, 11, 6, '#8a94a4'); rect(ctx, h - 5, G - 9, 11, 1, '#d0d8e4'); rect(ctx, h - 5, G - 4, 11, 1, '#5a6474'); rect(ctx, h, G - 18, 1, 9, '#7a5030'); px(ctx, h, G - 19, '#d0d8e4');
    // A round shield against a hydrant.
    const s = (g.shield = fr(W, 0.4));
    circle(ctx, s, G + 2, 6, '#c0303a'); circle(ctx, s, G + 2, 5, '#e9e4da'); circle(ctx, s, G + 2, 3, '#c0303a'); circle(ctx, s, G + 2, 2, '#2a4aa0');
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1]]) px(ctx, s + dx, G + 2 + dy, '#ffffff');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const t = g.tower;
    // Half the lights go out, and come back.
    if (st.snap > 0) {
      const age = 90 - st.snap; const part = Math.min(1, age / 25, st.snap / 20);
      g.windows.forEach(([x, y, c], i) => { if (i % 2 && ((i * 37) % 100) / 100 < part) { px(ctx, x, y, c); if (age < 34 && (i + f) % 3 === 0) px(ctx, x + age * 0.4, y - age * 0.5, '#a88a7a'); } });
      st.snap -= 1;
    } else for (let k = 0; k < 5; k += 1) { const w = g.windows[(Math.floor(f / 22) * 7 + k * 41) % g.windows.length]; if (w) px(ctx, w[0], w[1], w[2]); }

    // The hole in the sky and whatever falls out of it.
    const open = st.portal > 0 ? Math.min(1, (100 - st.portal) / 12, st.portal / 12) : 0;
    const [ox, oy] = g.portal;
    portal(ctx, ox, oy, f, open);
    if (st.portal > 0) {
      for (let y = oy + 6; y < G - 66; y += 1) px(ctx, t + Math.round(((ox - t) * (G - 66 - y)) / (G - 66 - oy)), y, '#9ad0ff');
      for (let k = 0; k < 9; k += 1) {
        const a = 100 - st.portal - k * 6; if (a < 0) continue;
        const x = ox + (k % 2 ? 1 : -1) * a * (0.5 + (k % 3) * 0.35); const y = oy + a * (0.35 + (k % 4) * 0.12);
        if (y < G - 6) { rect(ctx, x, y, 4, 1, '#8a8aa0'); px(ctx, x + 1, y - 1, '#c8a0e0'); if ((f + k) % 9 < 2) for (let q = 0; q < 5; q += 1) px(ctx, x + 1, y + 2 + q, '#7ab8ff'); }
      }
      st.portal -= 1;
    }

    // Six stones circling over the golden city.
    const cx = g.gold; const cy = G - 78;
    STONES.forEach((c, i) => {
      const a = f / 40 + (i * Math.PI) / 3; const r = st.snap > 0 ? 6 + (st.snap % 8) / 4 : 12;
      const x = Math.round(cx + Math.cos(a) * r); const y = Math.round(cy + Math.sin(a) * r * 0.4);
      rect(ctx, x, y - 1, 2, 3, c); px(ctx, x, y - 1, '#ffffff');
      if ((f + i * 9) % 54 < 5) { px(ctx, x - 1, y, c); px(ctx, x + 2, y, c); }
    });
    const [bx, by] = g.bridge; const run = (f * 1.4) % 70;
    for (let k = 0; k < 6; k += 1) { const x = bx + run - k; if (run - k > 0 && x < g.hammer + 6) px(ctx, x, by + k, '#ffffff'); }

    // Lightning, for whoever tries the hammer.
    if (st.thunder > 0) {
      if (st.thunder % 9 > 3) { lightning(ctx, g.hammer + 2, 0, G - 19, Math.floor(st.thunder / 9) + 5); lightning(ctx, g.hammer - 7, 0, G - 14, Math.floor(st.thunder / 9) + 15, '#8ac0ff'); }
      for (let k = 0; k < 10; k += 1) px(ctx, g.hammer + Math.round(Math.cos(k * 2.4 + f) * (4 + (f + k) % 6)), G - 8 + Math.round(Math.sin(k * 2.4 + f) * 5), '#cfe6ff');
      st.thunder -= 1;
    } else if (f % 110 < 4) lightning(ctx, g.hammer, 30, G - 19, Math.floor(f / 110) + 2);

    // The armoured one circles the tower.
    const p = (f * 1.3) % (W + 160);
    const fx = Math.round(W + 20 - p); const fy = 34 + Math.round(Math.sin(p / 26) * 9);
    for (let k = 0; k < 16; k += 1) if ((k + f) % 3) px(ctx, fx + 8 + k, fy + 2 + Math.round(Math.sin((p - k) / 26) - Math.sin(p / 26)), k < 5 ? '#fff1b0' : k < 10 ? '#ffad42' : '#a8502a');
    sprite(ctx, ARMOR_FLYER.rows, ARMOR_FLYER.pal, fx, fy);

    // The wall-crawler swings between the roofs.
    const mid = fr(W, 0.66); const reach = Math.max(16, fr(W, 0.07));
    const a = Math.sin(f / (st.swing > 0 ? 7 : 20)); if (st.swing > 0) st.swing -= 1;
    const len = 34; const hx = Math.round(mid + a * reach); const hy = Math.round(8 + len - Math.abs(a) * 7);
    for (let k = 0; k < hy; k += 1) px(ctx, mid + Math.round(((hx - mid) * k) / hy), k, k % 4 ? '#c8c8d8' : '#8a8aa8');
    sprite(ctx, SPIDER_HERO.rows, SPIDER_HERO.pal, hx - 3, hy, { flip: a > 0 });
    g.spider = [mid, reach];

    // Shield: a glint, or a flight there and back.
    if (st.throw > 0) {
      const q = (60 - st.throw) / 60; const x = g.shield + Math.sin(q * Math.PI) * fr(W, 0.2); const y = G - 6 - Math.sin(q * Math.PI * 2) * 9;
      rect(ctx, x - 5, y, 11, 3, '#c0303a'); rect(ctx, x - 3, y, 7, 2, '#e9e4da'); rect(ctx, x - 1, y, 3, 1, '#2a4aa0');
      for (let k = 0; k < 5; k += 1) px(ctx, x - (q < 0.5 ? 8 + k * 2 : -8 - k * 2), y + 1, '#e9e4da');
      st.throw -= 1;
    } else if (f % 70 < 8) { px(ctx, g.shield - 5 + (f % 70), G - 1 + (f % 70 > 4 ? 1 : 0), '#ffffff'); }

    // The stone cat keeps watch.
    const awake = st.cat > 0;
    const eye = awake ? '#ffffff' : f % 90 < 6 ? '#17121f' : '#c89aff';
    rect(ctx, g.cat - 3, G - 33, 2, 1, eye); rect(ctx, g.cat + 2, G - 33, 2, 1, eye);
    for (const [x, y] of g.jungle) if ((f + x) % 40 < 28) px(ctx, x, y - 1, '#d8b0ff');
    if (awake) {
      const r = Math.min(1, (80 - st.cat) / 18); const rx = fr(W, 0.115) * r;
      for (let q = Math.PI; q < Math.PI * 2; q += 0.02) if (Math.floor(q * 60 + f / 2) % 4) px(ctx, g.cat + Math.cos(q) * rx, G + Math.sin(q) * 56 * r, Math.floor(q * 9 + f / 4) % 3 ? '#8a5af0' : '#d8c0ff');
      st.cat -= 1;
    }
    // Traffic.
    for (let k = 0; k < 6; k += 1) {
      const span = fr(W, 0.46); const right = k % 2; const d = (f * (0.5 + (k % 3) * 0.15) + k * 37) % span;
      const x = fr(W, 0.32) + (right ? d : span - d); const y = G + (right ? 10 : 5);
      rect(ctx, x, y, 6, 2, k % 3 === 0 ? '#e0b030' : '#4a5078'); rect(ctx, x + 1, y - 1, 3, 1, '#8ab8e8'); px(ctx, right ? x + 6 : x - 1, y, '#fff1b0');
    }
  },
  eggs: [
    { label: 'שש אבנים', rect: (g) => [g.gold - 16, g.G - 86, 33, 17], hit: (st) => { st.snap = 90; return ['חצי מהאורות כבו. רגע, הם כבר חוזרים.', 'נקישת אצבע']; } },
    { label: 'הפטיש', rect: (g) => [g.hammer - 8, g.G - 20, 17, 26], hit: (st) => { st.thunder = 40; return ['לא זז. אולי מחר.', 'הפטיש']; } },
    { label: 'המגן', rect: (g) => [g.shield - 8, g.G - 6, 17, 16], hit: (st) => { st.throw = 60; return ['הוא תמיד חוזר. לא לשאול איך.', 'המגן']; } },
    { label: 'המגדל', rect: (g) => [g.tower - 10, g.G - 66, 20, 60], hit: (st) => { st.portal = 100; return ['נפתח חור בשמיים. שוב.', 'המגדל']; } },
    { label: 'מטפס הקירות', rect: (g, W) => [fr(W, 0.66) - 18, 20, 36, 34], hit: (st) => { st.swing = 70; return ['שכונה ידידותית במיוחד.', 'מטפס הקירות']; } },
    { label: 'פסל החתול', rect: (g) => [g.cat - 11, g.G - 41, 23, 42], hit: (st) => { st.cat = 80; return ['הכיפה הורמה. אין פה שום עיר, תמשיכו.', 'העיר הנסתרת']; } },
  ],
};
