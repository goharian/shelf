// Middle-earth: green hills with round doors, a white city under the mountains, and a volcano at the end of the road.
// Original pixel art; shapes and colours only.

import { makeRng, rect, px, circle, bayer } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, dome, flame, burst, lightning } from './art.js';

/** A cone with a lit side, a dark side and a notched crater. */
function volcano(ctx, cx, base, h, half, top = 5) {
  const rng = makeRng(23);
  for (let y = 0; y < h; y += 1) {
    const t = y / h;
    const w = Math.round(top + (half - top) * t ** 1.35);
    const jag = Math.round(rng() * 1.4);
    for (let x = -w - jag; x <= w; x += 1) {
      const lit = x > w * 0.25 ? 0.75 : x > -w * 0.2 ? 0.3 : 0.05;
      px(ctx, cx + x, base - h + y, bayer(cx + x, y) < lit * (1 - t * 0.5) ? '#4a2a30' : '#21131c');
    }
  }
}

/** A small house in a hill: round door, round window. */
function hole(ctx, x, G, r, door) {
  circle(ctx, x, G - r, r + 1, '#7a4e2a'); rect(ctx, x - r - 1, G - r, r * 2 + 3, r + 1, '#7a4e2a');
  circle(ctx, x, G - r, r, door); rect(ctx, x - r, G - r, r * 2 + 1, r + 1, door);
  rect(ctx, x, G - r * 2, 1, r * 2 + 1, '#00000030');
  px(ctx, x + 1, G - r, '#f2c14e');
}

function tree(ctx, x, G, h) {
  rect(ctx, x, G - h, 2, h, '#4a3222');
  circle(ctx, x + 1, G - h - 4, 6, '#3f7a34'); circle(ctx, x - 3, G - h - 1, 4, '#356a2c'); circle(ctx, x + 5, G - h - 1, 4, '#356a2c');
  circle(ctx, x + 2, G - h - 6, 3, '#6aa848');
}

const eagle = (ctx, x, y, up, c = '#2a2030') => {
  rect(ctx, x - 1, y, 4, 1, c); px(ctx, x - 2, y, '#d8b46a');
  for (let k = 1; k <= 4; k += 1) { const d = up ? -Math.ceil(k * 0.7) : Math.floor(k * 0.6); px(ctx, x - k, y + d, c); px(ctx, x + 1 + k, y + d, c); }
};

// Nine who set out together: height, cloak, extra.
const NINE = [
  [8, '#8f8a86', 'hat'], [5, '#3f6a34', ''], [5, '#7a5a2e', ''], [5, '#5a6a3a', ''], [5, '#8a4a34', ''],
  [8, '#33402e', 'sword'], [8, '#7a2f2f', 'shield'], [8, '#5f8a5a', 'bow'], [6, '#6a4a30', 'axe'],
];

function walker(ctx, x, y, [h, cloak, extra], step, glow) {
  px(ctx, x, y - 1, '#1a1410'); px(ctx, x + (step ? 2 : 1), y - 1, '#1a1410');
  rect(ctx, x, y - h + 2, 3, h - 3, cloak);
  rect(ctx, x, y - h, 2, 2, '#e0ab84');
  if (extra === 'hat') {
    rect(ctx, x - 1, y - h - 1, 5, 1, '#6a6670'); rect(ctx, x, y - h - 3, 3, 2, '#6a6670'); px(ctx, x + 2, y - h - 4, '#6a6670');
    px(ctx, x, y - h + 2, '#e8e4dc'); rect(ctx, x - 2, y - h - 2, 1, h + 1, '#8a6a42');
    if (glow) { circle(ctx, x - 2, y - h - 4, 2, '#cfe6ff'); px(ctx, x - 2, y - h - 4, '#ffffff'); } else px(ctx, x - 2, y - h - 3, '#e8f2ff');
  } else {
    rect(ctx, x + 1, y - h, 2, 1, extra === 'bow' ? '#e8d08a' : extra === 'axe' ? '#a8522a' : '#4a3020');
    if (extra === 'sword') rect(ctx, x + 3, y - h + 3, 1, 4, '#c3ccd6');
    if (extra === 'shield') circle(ctx, x + 3, y - 4, 1, '#d8b46a');
    if (extra === 'bow') { px(ctx, x + 3, y - h + 1, '#8a5a2e'); px(ctx, x + 4, y - h + 2, '#8a5a2e'); px(ctx, x + 4, y - h + 3, '#8a5a2e'); px(ctx, x + 3, y - h + 4, '#8a5a2e'); }
    if (extra === 'axe') { rect(ctx, x + 3, y - h, 1, 5, '#8a6a42'); px(ctx, x + 4, y - h, '#c3ccd6'); px(ctx, x + 4, y - h + 1, '#c3ccd6'); }
  }
}

function lava(ctx, cx, top, h, f, strong) {
  for (let k = 0; k < h; k += 1) {
    const x = cx + Math.round(Math.sin(k * 0.5) * 1.6 + k * 0.12);
    const hot = (k + f) % 7 < (strong ? 6 : 3);
    px(ctx, x, top + k, hot ? '#ffb347' : '#d8482a');
    if (strong || k % 3 === 0) px(ctx, x + 1, top + k, '#a8302a');
  }
}

/** Smoke rising from (x, y) and bending with the wind. */
function smoke(ctx, x, y, f, n, c, wind = 0.5) {
  for (let k = 0; k < n; k += 1) {
    const t = (f * 0.35 + k * 4) % (n * 4);
    const sx = Math.round(x + t * wind + Math.sin((t + k) / 4) * 1.5);
    const r = t > n * 2 ? 2 : 1;
    if (y - t > -3) rect(ctx, sx, y - t, r + 1, r, c);
  }
}

export const MIDDLE_EARTH_SCENE = {
  place: 'מהגבעה הירוקה ועד הר האש',
  h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14);
    skyZones(ctx, W, G + 1, [
      { at: 0, stops: [[0, '#0d070d'], [0.5, '#35121a'], [0.85, '#8a2f22'], [1, '#c8582e']] },
      { at: 0.34, stops: [[0, '#131633'], [0.55, '#3a3a66'], [0.85, '#8a6a86'], [1, '#c89a94']] },
      { at: 0.66, stops: [[0, '#2f4a78'], [0.45, '#7a86a8'], [0.75, '#f0b878'], [1, '#ffe0a0']] },
    ], 0.12);
    stars(ctx, 0, fr(W, 0.66), Math.round(G * 0.45), 31, Math.round(W * 0.2));

    // The dark land: jagged peaks, the volcano, the tower.
    const dark = fr(W, 0.33);
    ridge(ctx, 0, dark, G - 22, 7, 0.21, 2, '#2a1620', G + 1);
    g.vol = [fr(W, 0.12), G - 56];
    volcano(ctx, g.vol[0], G + 1, 57, Math.max(26, fr(W, 0.12)), 5);
    ridge(ctx, 0, dark, G - 7, 4, 0.3, 1, '#170d15', G + 1);
    const t = (g.tower = [fr(W, 0.27), G - 52]);
    rect(ctx, t[0] - 4, t[1] + 10, 9, 43, '#0c0810'); rect(ctx, t[0] - 6, t[1] + 26, 13, 27, '#0c0810'); rect(ctx, t[0] - 8, t[1] + 40, 17, 13, '#0c0810');
    for (const [dx, dy, h] of [[-5, 6, 6], [5, 6, 6], [-7, 20, 7], [7, 20, 7], [-9, 35, 6], [9, 35, 6]]) rect(ctx, t[0] + dx, t[1] + dy, 1, h, '#0c0810');
    rect(ctx, t[0] - 4, t[1], 2, 11, '#0c0810'); rect(ctx, t[0] + 3, t[1], 2, 11, '#0c0810');
    for (let y = t[1] + 12; y < G; y += 5) rect(ctx, t[0] + 4, y, 1, 3, '#3a1a20');
    for (const [dx, dy] of [[-1, 18], [1, 27], [-3, 33], [2, 38], [-5, 45], [5, 47]]) px(ctx, t[0] + dx, t[1] + dy, '#d8482a');

    // Snowy mountains, a line of beacons, and a white city in seven steps.
    g.peaks = [];
    const from = fr(W, 0.36); const to = fr(W, 0.7);
    [[0.03, 44, 26], [0.24, 58, 32], [0.5, 50, 28], [0.78, 40, 26], [0.98, 26, 18]].forEach(([k, h, half]) => {
      const cx = Math.round(from + (to - from) * k);
      const rng = makeRng(cx + 5);
      for (let y = 0; y < h; y += 1) {
        const w = Math.round((y / h) * half);
        for (let x = -w; x <= w; x += 1) {
          const snow = y < h * 0.34 + rng() * 5;
          const shade = x < 0;
          px(ctx, cx + x, G - h + y, snow ? (shade ? '#9aa6cc' : '#eef2fa') : bayer(cx + x, y) < 0.35 ? '#4a4a72' : shade ? '#33335a' : '#40406a');
        }
      }
      g.peaks.push([cx, G - h]);
    });
    const c = (g.city = fr(W, 0.61));
    for (let k = 0; k < 7; k += 1) {
      const half = 21 - k * 3; const y = G - 4 - k * 5;
      rect(ctx, c - half, y - 4, half * 2 + 1, 6, k % 2 ? '#d8d4dc' : '#efebe6');
      rect(ctx, c - half, y - 4, half, 6, k % 2 ? '#b4aec0' : '#c8c2cc');
      for (let x = c - half; x <= c + half; x += 2) px(ctx, x, y - 5, '#efebe6');
      for (let x = c - half + 3; x < c + half - 1; x += 5) px(ctx, x + (k % 2), y - 2, '#f2b24a');
    }
    rect(ctx, c - 1, G - 52, 3, 14, '#f6f2ec'); rect(ctx, c - 1, G - 52, 1, 14, '#c8c2cc'); px(ctx, c, G - 54, '#f6f2ec'); px(ctx, c, G - 53, '#f6f2ec');
    g.flag = [c, G - 57]; rect(ctx, c, G - 57, 1, 5, '#8a8296');

    // Green hills at sunset.
    const hill = fr(W, 0.86);
    circle(ctx, fr(W, 0.79), G - 24, 6, '#fff1b0');
    dome(ctx, fr(W, 0.73), fr(W, 0.1), G, 14, '#4a7a3a', '#7aa84a');
    dome(ctx, fr(W, 0.98), fr(W, 0.13), G, 20, '#3f7034', '#6a9a42');
    dome(ctx, hill, fr(W, 0.11) + 5, G, 30, '#4f9038', '#9acb52');
    const rng = makeRng(9);
    for (let k = 0; k < 60; k += 1) { const x = hill - fr(W, 0.1) + Math.floor(rng() * fr(W, 0.2)); const d = (x - hill) / (fr(W, 0.11) + 5); px(ctx, x, G - 1 - Math.floor(rng() * 28 * (1 - d * d)), k % 3 ? '#437c30' : '#7fb84a'); }
    tree(ctx, hill, G - 29, 7);
    rect(ctx, hill + 11, G - 31, 3, 6, '#8a6248'); rect(ctx, hill + 10, G - 32, 5, 1, '#5a3e2e');
    g.chimney = [hill + 12, G - 34];
    g.door = hill - 2;
    hole(ctx, g.door, G, 6, '#2f7a3a');
    for (const dx of [-15, 13]) { circle(ctx, g.door + dx, G - 9, 3, '#7a4e2a'); circle(ctx, g.door + dx, G - 9, 2, '#ffe08a'); px(ctx, g.door + dx, G - 9, '#a87a3a'); }
    if (W > 200) { hole(ctx, fr(W, 0.96), G, 4, '#c8902e'); hole(ctx, fr(W, 0.75), G, 4, '#3a6a9a'); }

    groundZones(ctx, W, G, H, [
      { at: 0, top: '#3a1a1c', body: '#150b10', speck: '#5a241e' },
      { at: 0.33, top: '#7a7a52', body: '#3a3a2e', speck: '#55543e' },
      { at: 0.67, top: '#8ac04a', body: '#2f5224', speck: '#4a7a32' },
    ], 0.08);
    // One road from the round door to the mountain.
    for (let x = fr(W, 0.1); x < g.door + 4; x += 1) { const y = G + 5 + Math.round(Math.sin(x * 0.05) * 2); rect(ctx, x, y, 1, 3, x < W * 0.33 ? '#4a2a26' : '#a88a5a'); if (x % 7 === 0) px(ctx, x, y + 1, x < W * 0.33 ? '#6a3a2e' : '#c8aa72'); }
    for (let k = 0; k < 26; k += 1) px(ctx, fr(W, 0.7) + Math.floor(rng() * fr(W, 0.3)), G + (rng() < 0.6 ? 1 : 11), ['#e85a7a', '#f2d24a', '#ffffff', '#b48af0'][k % 4]);
    // A river of fire at the foot of the mountain.
    for (let x = 0; x < fr(W, 0.24); x += 1) if ((x * 7) % 11 < 8) px(ctx, x, G + 11 + (x % 9 < 4 ? 1 : 0), x % 3 ? '#a8302a' : '#ffad42');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G;
    // Volcano.
    const [vx, vy] = g.vol;
    const mad = st.erupt > 0;
    smoke(ctx, vx, vy - 2, f, mad ? 14 : 9, mad ? '#6a2e2a' : '#3a2028', 0.7);
    for (let x = -4; x <= 4; x += 1) px(ctx, vx + x, vy + (Math.abs(x) > 2 ? 0 : 1), (x + f) % 3 ? '#ffb347' : '#fff1b0');
    lava(ctx, vx, vy + 1, mad ? 48 : 22, f, mad);
    if (mad) {
      for (let k = 0; k < 16; k += 1) {
        const age = (f + k * 3) % 26; const dir = ((k * 5) % 9) - 4;
        const y = vy - age * 2.4 + age * age * 0.12;
        px(ctx, vx + dir * age * 0.28, y, age < 9 ? '#fff1b0' : age < 17 ? '#ffad42' : '#d8482a');
      }
      st.erupt -= 1;
    } else for (let k = 0; k < 4; k += 1) { const a = (f + k * 9) % 34; px(ctx, vx - 3 + k * 2 + Math.round(Math.sin(a / 4)), vy - a * 0.7, a < 16 ? '#ffad42' : '#a8302a'); }
    if (f % 90 < 3) lightning(ctx, fr(W, 0.2), 0, 26, Math.floor(f / 90) + 3, '#ffb0a0');

    // The watcher on the tower: a slit of fire that looks around, and stares when poked.
    const [tx, ty] = g.tower;
    const look = st.stare > 0 ? 0 : Math.round(Math.sin(f / 17) * 1.4);
    if (st.stare > 0) st.stare -= 1;
    for (let y = -4; y <= 4; y += 1) { const w = 2 - Math.floor(Math.abs(y) / 2); for (let x = -w; x <= w; x += 1) px(ctx, tx + x, ty + 4 + y, Math.abs(x) + Math.abs(y) > 3 || (f + x + y) % 5 === 0 ? '#d8482a' : '#ffb347'); }
    rect(ctx, tx + look, ty + 2, 1, 5, '#120608');
    if (st.stare > 0) for (let k = 0; k < 60; k += 1) if (k % 2 === f % 2) { px(ctx, tx + 3 + k, ty + 4 + k * 0.7, '#ff7a3a'); px(ctx, tx + 3 + k, ty + 5 + k * 0.7, '#a8302a'); }

    // Beacons, lit one after another.
    if (st.beacons > 0) {
      const on = Math.floor((90 - st.beacons) / 7);
      [...g.peaks].reverse().forEach(([x, y], i) => { if (i <= on) flame(ctx, x, y - 1, f + i * 3, 0.7); });
      st.beacons -= 1;
    }
    const [fx, fy] = g.flag;
    for (let k = 0; k < 6; k += 1) rect(ctx, fx + 1 + k, fy + Math.round(Math.sin((f + k * 3) / 4) * 0.8), 1, 3, k === 2 ? '#e8e4dc' : '#2a2a4a');

    // Eagles over the mountains.
    const p = (f * 0.8) % (W + 120);
    for (const [dx, dy] of [[0, 0], [13, 5], [25, -2]]) eagle(ctx, Math.round(W + 30 - p + dx), 17 + dy + Math.round(Math.sin((p + dx) / 14) * 3), Math.floor((f + dx) / 4) % 2 === 0);

    // The company on the road.
    const len = NINE.length * 8;
    const x0 = Math.round(fr(W, 0.47) - len / 2 + Math.sin(f / 60) * fr(W, 0.03));
    g.company = x0;
    NINE.forEach((who, i) => walker(ctx, x0 + i * 8, G + 6 + ((f + i * 3) % 8 < 4 ? 0 : -1), who, (f + i * 2) % 6 < 3, i === 0 && st.light > 0));
    if (st.light > 0) {
      const r = Math.min(26, 52 - st.light);
      for (let a = 0; a < 6.28; a += 0.12) if (Math.floor(a * 50 + f) % 3) px(ctx, x0 - 2 + Math.cos(a) * r, G - 5 + Math.sin(a) * r * 0.7, '#cfe6ff');
      st.light -= 1;
    }

    // Home: smoke from the chimney, fireflies, and a party now and then.
    smoke(ctx, g.chimney[0], g.chimney[1], f, 6, '#f3ecdc', -0.3);
    for (let k = 0; k < 7; k += 1) if ((f + k * 13) % 30 < 14) px(ctx, fr(W, 0.74) + ((k * 23) % fr(W, 0.24)) + Math.round(Math.sin((f + k * 9) / 8) * 2), G - 5 - ((k * 11) % 24), '#ffe98a');
    if (st.party > 0) {
      circle(ctx, g.door, G - 6, 5, '#ffe08a'); rect(ctx, g.door - 5, G - 6, 11, 7, '#ffe08a');
      const e = 110 - st.party;
      [[-0.09, 0, '#ff8a9a'], [0.05, 16, '#ffe08a'], [-0.02, 34, '#8ad0ff'], [0.1, 50, '#b48af0'], [-0.07, 66, '#8ae08a']].forEach(([dx, at, c], i) => burst(ctx, g.door + fr(W, dx), 20 + (i % 3) * 8, e - at, c));
      st.party -= 1;
    }
  },
  eggs: [
    { label: 'הר האש', rect: (g) => [g.vol[0] - 14, g.vol[1] - 4, 28, 40], hit: (st) => { st.erupt = 70; return ['משהו קטן ועגול נפל פנימה. עכשיו אפשר לחזור הביתה.', 'הר האש']; } },
    { label: 'המגדל', rect: (g) => [g.tower[0] - 8, g.tower[1] - 2, 17, 50], hit: (st) => { st.stare = 34; return ['ראו אותך. להתנהג כרגיל.', 'המגדל']; } },
    { label: 'החבורה', rect: (g, W) => [fr(W, 0.47) - 42, g.G - 8, 84, 16], hit: (st) => { st.light = 52; return ['תשעה יצאו לדרך. אף אחד לא הביא מפה.', 'החבורה']; } },
    { label: 'העיר הלבנה', rect: (g) => [g.city - 20, g.G - 56, 41, 46], hit: (st) => { st.beacons = 90; return ['המשואות דולקות! מישהו מבקש עזרה.', 'שומר החומה']; } },
    { label: 'דלת עגולה', rect: (g) => [g.door - 8, g.G - 15, 17, 16], hit: (st) => { st.party = 110; return ['יום הולדת בגבעה. כולם מוזמנים, גם מי שלא הוזמן.', 'הגבעה']; } },
  ],
};

/** The card: home in front, the mountain far away. */
export function middleEarthDiorama(ctx, W, H, f) {
  const G = H - 7;
  skyZones(ctx, W, G + 1, [
    { at: 0, stops: [[0, '#1a0d16'], [0.7, '#7a2a24'], [1, '#d8703a']] },
    { at: 0.45, stops: [[0, '#2f4a78'], [0.6, '#c89a80'], [1, '#ffe0a0']] },
  ], 0.3);
  const vx = Math.round(W * 0.2);
  volcano(ctx, vx, G + 1, 28, 20, 3);
  smoke(ctx, vx, G - 30, f, 6, '#4a2a2e', 0.6);
  for (let x = -2; x <= 2; x += 1) px(ctx, vx + x, G - 27, (x + f) % 3 ? '#ffb347' : '#fff1b0');
  lava(ctx, vx, G - 26, 12, f, false);
  ridge(ctx, 0, Math.round(W * 0.6), G - 4, 3, 0.16, 1, '#3a3040', G + 1);
  const hx = Math.round(W * 0.74);
  dome(ctx, Math.round(W * 0.48), 16, G, 9, '#3f7034', '#6a9a42');
  dome(ctx, hx, 24, G, 24, '#4f9038', '#9acb52');
  tree(ctx, hx + 2, G - 22, 4);
  hole(ctx, hx - 4, G, 5, '#2f7a3a');
  circle(ctx, hx + 9, G - 7, 2, '#7a4e2a'); circle(ctx, hx + 9, G - 7, 1, f % 40 < 38 ? '#ffe08a' : '#a87a3a');
  rect(ctx, 0, G, W, 1, '#8ac04a'); rect(ctx, 0, G + 1, W, H - G - 1, '#2f5224');
  for (let x = 0; x < W; x += 1) { if ((x * 13) % 17 === 0) px(ctx, x, G + 2, '#f2d24a'); if (x < hx - 1) px(ctx, x, G + 4 + Math.round(Math.sin(x * 0.08)), '#a88a5a'); }
  const wx = Math.round(W * 0.42 - ((f * 0.12) % (W * 0.18)));
  walker(ctx, wx, G + 4, NINE[0], f % 6 < 3, f % 80 < 20);
  walker(ctx, wx + 7, G + 4, NINE[1], f % 6 > 2, false);
  walker(ctx, wx + 13, G + 4, NINE[2], f % 6 < 3, false);
}
