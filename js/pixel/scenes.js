// Page banners: one wide living scene per category, a collage of the genre's most iconic worlds.
// Everything is an original pixel homage (silhouettes, colours, shapes): no copied sprites or logos.
// Each scene: bg(ctx, W, H, g) draws the static layer once and records positions in g;
// fx(ctx, W, H, f, g, st) draws the moving layer each frame; eggs are clickable easter eggs.

import { makeRng, rect, px, sprite, circle, ring, text, textWidth, bayer } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, dome, pine, flame, haloArc, blackHole, burst, lightning, cruiser } from './art.js';
import * as S from './sprites.js';

const centerText = (ctx, W, str, y, c, bg = '#0b0a10') => {
  const w = textWidth(str); const x = Math.round((W - w) / 2);
  rect(ctx, x - 3, y - 2, w + 6, 9, bg);
  text(ctx, str, x, y, c);
};

function snow(ctx, x0, x1, G, f, n, heavy = false) {
  for (let i = 0; i < n; i += 1) {
    const x = x0 + ((i * 37 + Math.round(Math.sin((f + i * 11) / 9) * 2)) % Math.max(1, x1 - x0));
    const y = Math.round((f * (heavy ? 1.2 : 0.6) + i * 13) % G);
    px(ctx, x, y, i % 3 ? '#e8eef6' : '#9aa8bc');
  }
}

export const SCENES = {
  // =====================================================================================
  games: {
    place: 'עולם הטבעת · אזור משחק פתוח',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [{ at: 0, stops: [[0, '#0b1222'], [0.5, '#18294a'], [0.85, '#35566e'], [1, '#5f7f7a']] }]);
      stars(ctx, 0, W, Math.round(G * 0.55), 31, Math.round(W * 0.35));
      haloArc(ctx, W, fr(W, 0.42), G - 4, W * 0.5, G - 20);
      ridge(ctx, 0, W, G - 16, 5, 0.045, 1, '#22364a', G + 1);
      ridge(ctx, 0, W, G - 8, 3, 0.09, 3, '#1f3a2a', G + 1);
      groundZones(ctx, W, G, H, [{ at: 0, top: '#5a9a3e', body: '#1a2816', speck: '#2a3d22' }]);
      const rng = makeRng(8);
      for (let x = 0; x < W; x += 1) if (rng() < 0.25) px(ctx, x, G - 1, '#4a8a36');
      g.sp = fr(W, 0.88);
      for (let k = 0; k < 6; k += 1) rect(ctx, g.sp - 8 + k, G - 1 - k, 16 - k * 2, 1, k === 5 ? '#7a808c' : '#4a4f5a');
      g.bf = fr(W, 0.68);
      rect(ctx, g.bf - 4, G - 1, 9, 1, '#3a3640'); rect(ctx, g.bf - 3, G - 2, 7, 1, '#4a4652');
      rect(ctx, g.bf, G - 12, 1, 10, '#aab3be'); rect(ctx, g.bf - 1, G - 13, 3, 1, '#6b4a2e'); px(ctx, g.bf, G - 14, '#6b4a2e');
      g.hero = fr(W, 0.5);
      g.ball = fr(W, 0.31);
      const a = (g.arc = fr(W, 0.1));
      rect(ctx, a - 6, G - 25, 12, 25, '#2a1f4a');
      rect(ctx, a - 6, G - 25, 12, 4, '#f2c14e'); rect(ctx, a - 5, G - 24, 10, 2, '#e8743a');
      rect(ctx, a - 5, G - 20, 10, 7, '#0a0a12');
      rect(ctx, a - 7, G - 12, 14, 3, '#3a2f5a');
      px(ctx, a - 3, G - 14, '#e0404a'); px(ctx, a - 3, G - 13, '#8a8a96');
      px(ctx, a + 1, G - 12, '#39d5ff'); px(ctx, a + 3, G - 12, '#e84a8a');
      rect(ctx, a - 5, G - 9, 10, 9, '#221a3c'); rect(ctx, a - 1, G - 7, 2, 3, '#f2c14e');
      rect(ctx, a - 7, G - 25, 1, 25, '#4a3a7a'); rect(ctx, a + 6, G - 25, 1, 25, '#1a1430');
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      const step = Math.floor(f / 5);
      const dx = step % 16 < 8 ? step % 8 : 8 - (step % 8);
      for (let i = 0; i < (W > 260 ? 4 : 2); i += 1) sprite(ctx, S.INVADER[step % 2], { k: '#8fd0a0' }, fr(W, 0.03) + dx + i * 15, 6);
      cruiser(ctx, Math.round(W + 30 - ((f * 0.3) % (W + 90))), 36, f);
      const sp = st.shield > 0 && st.shield % 2 ? S.SPARTAN_FLASH : S.SPARTAN;
      sprite(ctx, sp.rows, sp.pal, g.sp - 6, G - 22);
      if (st.shield > 0) st.shield -= 1;
      flame(ctx, g.bf, G - 3, f, 0.9);
      sprite(ctx, S.KNIGHT.rows, S.KNIGHT.pal, g.bf + 5, G - 11);
      if (st.lit > 0) { centerText(ctx, W, 'BONFIRE LIT', 46, st.lit % 6 < 5 ? '#f2c14e' : '#8a6a2a'); st.lit -= 1; }
      sprite(ctx, S.HERO.rows, S.HERO.pal, g.hero - 5, G - 13);
      const hx = g.hero + 5;
      if (Math.floor(f / 25) % 3 === 0) {
        rect(ctx, hx, G - 21, 1, 9, '#d8e6f2'); rect(ctx, hx - 1, G - 12, 3, 1, '#3a5ab0');
        if (f % 4 < 2) { px(ctx, hx, G - 23, '#ffffff'); px(ctx, hx - 1, G - 22, '#9fd0ff'); px(ctx, hx + 1, G - 22, '#9fd0ff'); }
      } else { rect(ctx, hx + 1, G - 9, 1, 8, '#d8e6f2'); px(ctx, hx + 1, G - 10, '#3a5ab0'); }
      const b = g.ball;
      const rustle = f % 50 < 6;
      for (let i = -8; i <= 8; i += 2) {
        const h = 4 + (((i + 8) * 7) % 3);
        for (let k = 0; k < h; k += 1) px(ctx, b + i + (rustle && k > 2 && f % 2 ? 1 : 0), G - 1 - k, k % 2 ? '#3e7a30' : '#5a9a3e');
      }
      let bx = b + 12;
      if (st.catch > 0) {
        if (st.catch > 10) bx += [0, -1, 0, 1][Math.floor(st.catch / 2) % 4];
        else for (const [sx, sy] of [[-4, -10], [0, -12], [4, -10]]) px(ctx, bx + sx, G + sy, '#ffe08a');
        st.catch -= 1;
      }
      sprite(ctx, S.BALL.rows, S.BALL.pal, bx - 3, G - 7);
      const a = g.arc; const p = Math.floor(f / 3) % 8;
      px(ctx, a - 4 + p, G - 19, '#8fd0a0'); px(ctx, a - 3 + p, G - 19, '#8fd0a0');
      px(ctx, a - 1, G - 14, '#39d5ff');
      if (f % 10 < 5) px(ctx, a - 1, G - 15 - (f % 5), '#ffffff');
      if (st.coin > 0) {
        if (st.coin % 8 < 5) { const t = 'INSERT COIN'; const x = Math.max(4, a - Math.round(textWidth(t) / 2)); rect(ctx, x - 2, G - 36, textWidth(t) + 4, 9, '#0b0a10'); text(ctx, t, x, G - 34, '#f2c14e'); }
        st.coin -= 1;
      }
    },
    eggs: [
      { label: 'חייל משוריין', rect: (g) => [g.sp - 8, g.G - 24, 16, 24], hit: (st) => { st.shield = 16; return ['המגן נטען מחדש. בוא נסיים את הקרב.', 'ספרטני']; } },
      { label: 'מדורה', rect: (g) => [g.bf - 5, g.G - 16, 18, 16], hit: (st) => { st.lit = 40; return ['המדורה הודלקה. כל האויבים קמו לתחייה.', 'מדורה']; } },
      { label: 'גיבור', rect: (g) => [g.hero - 6, g.G - 24, 14, 24], hit: () => ['מסוכן ללכת לבד. קח את זה.', 'זקן במערה'] },
      { label: 'כדור', rect: (g) => [g.ball - 9, g.G - 12, 26, 12], hit: (st) => { st.catch = 34; return ['אחת... שתיים... שלוש... נתפס!', 'עשב גבוה']; } },
      { label: 'ארקייד', rect: (g) => [g.arc - 7, g.G - 26, 14, 26], hit: (st) => { st.coin = 50; return ['הכנס מטבע. נשארו לך 3 חיים.', 'ארקייד']; } },
    ],
  },

  // =====================================================================================
  tv: {
    place: 'ערוצים 1 עד 99 · לילה של בינג׳',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [
        { at: 0, stops: [[0, '#14050a'], [0.6, '#3a0c14'], [1, '#6a1a1e']] },
        { at: 0.3, stops: [[0, '#0a0f20'], [0.7, '#1c2742'], [1, '#34466a']] },
        { at: 0.55, stops: [[0, '#090b1c'], [1, '#232548']] },
        { at: 0.73, stops: [[0, '#24183a'], [0.45, '#7a344a'], [0.8, '#d8703a'], [1, '#f2b24a']] },
      ]);
      stars(ctx, fr(W, 0.3), fr(W, 0.8), Math.round(G * 0.45), 12, Math.round(W * 0.22));
      // New Mexico mesas.
      for (const [c, w, h] of [[0.8, 18, 16], [0.97, 12, 10]]) {
        const x = fr(W, c);
        rect(ctx, x - w / 2, G - h, w, h + 1, '#5a2a34'); rect(ctx, x - w / 2 - 2, G - h + 4, w + 4, h - 3, '#5a2a34');
        rect(ctx, x - w / 2, G - h, w, 1, '#7a3a3e');
      }
      // The wall of ice in the north, snowy pines in front of it.
      const w0 = fr(W, 0.31); const w1 = fr(W, 0.54);
      for (let x = w0; x < w1; x += 1) for (let y = G - 34; y < G; y += 1) px(ctx, x, y, bayer(x, y) < 0.25 + (y - (G - 34)) / 90 ? '#6a86a8' : '#a8c0dc');
      rect(ctx, w0, G - 34, w1 - w0, 1, '#e8f2fc');
      for (let x = w0 + 2; x < w1; x += 6) pine(ctx, x, G, 10 + ((x * 7) % 6), '#14241e', '#e8eef6');
      // London street.
      const l0 = fr(W, 0.56); const l1 = fr(W, 0.73);
      const r = makeRng(4);
      for (let x = l0; x < l1;) {
        const w = 6 + Math.floor(r() * 6); const h = 16 + Math.floor(r() * 14);
        rect(ctx, x, G - h, w, h, '#151838');
        for (let y = G - h + 3; y < G - 3; y += 4) for (let wx = x + 1; wx < x + w - 1; wx += 3) if (r() < 0.35) px(ctx, wx, y, '#e8c06a');
        x += w;
      }
      g.tb = fr(W, 0.63);
      const lx = g.tb + 11;
      rect(ctx, lx, G - 18, 1, 18, '#2a2a3a'); rect(ctx, lx - 1, G - 20, 3, 2, '#f2c14e');
      for (let y = G - 17; y < G; y += 1) for (let x = lx - 5; x <= lx + 5; x += 1) if (Math.abs(x - lx) < (y - (G - 18)) / 2.5 && bayer(x, y) < 0.18) px(ctx, x, y, '#6a5a3a');
      // Stranger town: a house with one lit window and dead trees.
      g.house = fr(W, 0.15);
      const hx = g.house;
      rect(ctx, hx - 10, G - 12, 20, 12, '#0c0406');
      for (let k = 0; k < 7; k += 1) rect(ctx, hx - 11 + k, G - 13 - k, 22 - k * 2, 1, '#0c0406');
      rect(ctx, hx + 3, G - 9, 3, 3, '#f2c14e'); rect(ctx, hx - 5, G - 7, 3, 7, '#1c0c0e');
      for (const tx of [fr(W, 0.03), fr(W, 0.26)]) {
        rect(ctx, tx, G - 22, 1, 22, '#0a0304');
        for (let k = 0; k < 5; k += 1) { px(ctx, tx - k, G - 18 - k, '#0a0304'); px(ctx, tx + k, G - 15 - k, '#0a0304'); }
      }
      groundZones(ctx, W, G, H, [
        { at: 0, top: '#3a1a1c', body: '#140a0c', speck: '#2a1214' },
        { at: 0.3, top: '#f2f6fc', body: '#9aa8bc', speck: '#c8d4e4' },
        { at: 0.55, top: '#5a5a66', body: '#2a2a34', speck: '#3a3a46' },
        { at: 0.73, top: '#c89a5a', body: '#8a5a3a', speck: '#a8784a' },
      ]);
      // The RV, parked in the desert.
      g.rv = fr(W, 0.9);
      const x = g.rv - 16;
      rect(ctx, x + 6, G - 16, 26, 13, '#e6dcc0'); rect(ctx, x, G - 11, 7, 8, '#e6dcc0');
      rect(ctx, x + 1, G - 10, 4, 3, '#3a4a5a'); rect(ctx, x, G - 7, 32, 2, '#8a5a2e');
      rect(ctx, x + 10, G - 13, 4, 3, '#3a4a5a'); rect(ctx, x + 18, G - 13, 4, 3, '#3a4a5a');
      rect(ctx, x + 25, G - 13, 4, 8, '#cfc3a6'); rect(ctx, x + 14, G - 18, 4, 2, '#bfb39a');
      rect(ctx, x, G - 4, 32, 1, '#a89a7a');
      for (const wx of [x + 5, x + 26]) { circle(ctx, wx, G - 2, 2, '#1a1a1a'); px(ctx, wx, G - 2, '#8a8a96'); }
      g.walt = fr(W, 0.775);
      // Iron throne in the snow.
      g.th = fr(W, 0.43);
      const tr = makeRng(77);
      for (let i = -9; i <= 9; i += 1) {
        const h = 14 + Math.round((9 - Math.abs(i)) * 1.3) + Math.floor(tr() * 4);
        rect(ctx, g.th + i, G - h, 1, h - 6, i % 2 ? '#6a707c' : '#8a909c');
        px(ctx, g.th + i, G - h - 1, '#d8dee8');
        if (tr() < 0.4) px(ctx, g.th + i, G - h + 4, '#3a3f4a');
      }
      rect(ctx, g.th - 6, G - 10, 12, 4, '#3a3f4a'); rect(ctx, g.th - 5, G - 9, 10, 1, '#5a1a1e');
      rect(ctx, g.th - 8, G - 6, 16, 3, '#4a4f5a'); rect(ctx, g.th - 10, G - 3, 20, 3, '#5a606c');
      g.l0 = fr(W, 0.02); g.l1 = fr(W, 0.28);
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      // Upside-down: red lightning, spores drifting up, alphabet lights on a wire.
      if (f % 70 < 3 || (st.lights > 0 && f % 12 < 2)) lightning(ctx, fr(W, 0.08) + (f % 5) * 3, 0, 30, f, '#ff6a6a');
      for (let i = 0; i < 12; i += 1) {
        const x = g.l0 + ((i * 29) % Math.max(1, g.l1 - g.l0)) + Math.round(Math.sin((f + i * 7) / 6));
        px(ctx, x, G - 2 - Math.round((f * 0.35 + i * 17) % (G - 4)), '#b8a0a0');
      }
      const colors = ['#ff4a4a', '#4aff7a', '#4a8aff', '#ffd24a', '#ff7ae0'];
      for (let x = g.l0; x <= g.l1; x += 1) {
        const t = (x - g.l0) / Math.max(1, g.l1 - g.l0);
        const y = 36 + Math.round(Math.sin(Math.PI * t) * 6);
        px(ctx, x, y, '#1a0808');
        const i = x - g.l0;
        if (i % 6 === 3) {
          const k = Math.floor(i / 6);
          const lit = st.lights > 0 ? (Math.floor(f / 2) % 6 === k % 6) : (Math.floor(f / 3) + k * 5) % 11 < 7;
          px(ctx, x, y + 1, lit ? colors[k % colors.length] : '#3a1a1a');
          if (lit && st.lights > 0) px(ctx, x, y + 2, colors[k % colors.length]);
        }
      }
      if (st.lights > 0) st.lights -= 1;
      // Snow over the north.
      snow(ctx, fr(W, 0.3), fr(W, 0.55), G, f, st.snow > 0 ? 40 : 16, st.snow > 0);
      if (st.snow > 0) st.snow -= 1;
      // The police box (it can dematerialise).
      let alpha = 1;
      if (st.warp > 0) { alpha = Math.abs(Math.cos(st.warp * 0.18)) * (st.warp > 50 || st.warp < 10 ? 1 : 0.9); st.warp -= 1; }
      const box = S.POLICE_BOX(f % 12 < 6 || st.warp > 0);
      sprite(ctx, box.rows, box.pal, g.tb - 5, G - 19, { mask: alpha < 1 ? (i, j) => bayer(i, j) < alpha : null });
      // Smoke from the RV's roof vent, and the man in the hat.
      const vx = g.rv - 16 + 16;
      for (let k = 0; k < (st.smoke > 0 ? 7 : 4); k += 1) {
        const y = G - 19 - ((f * 0.5 + k * 6) % 24);
        px(ctx, vx + Math.round(Math.sin((f + k * 9) / 5) * 2), y, y > G - 30 ? '#e8e8f0' : '#9a9aa6');
      }
      if (st.smoke > 0) st.smoke -= 1;
      sprite(ctx, S.HAT_MAN.rows, S.HAT_MAN.pal, g.walt - 4, G - 15);
    },
    eggs: [
      { label: 'קופסת משטרה', rect: (g) => [g.tb - 6, g.G - 20, 12, 20], hit: (st) => { st.warp = 60; return ['ווווורפ... ווווורפ... היא גדולה יותר מבפנים.', 'קופסת משטרה']; } },
      { label: 'קרוואן במדבר', rect: (g) => [g.rv - 17, g.G - 20, 34, 20], hit: (st) => { st.smoke = 60; return ['תגיד את השם שלי.', 'המדבר של ניו מקסיקו']; } },
      { label: 'כס של חרבות', rect: (g) => [g.th - 10, g.G - 30, 20, 30], hit: (st) => { st.snow = 80; return ['החורף מגיע.', 'הצפון']; } },
      { label: 'אורות', rect: (g) => [g.l0, 30, g.l1 - g.l0, 16], hit: (st) => { st.lights = 60; return ['האורות מהבהבים. משהו מנסה לדבר איתך.', 'הצד ההפוך']; } },
    ],
  },

  // =====================================================================================
  movies: {
    place: 'הקרנה כפולה · כל הקלאסיקות',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [
        { at: 0, stops: [[0, '#08120c'], [1, '#1c3a26']] },
        { at: 0.26, stops: [[0, '#16070a'], [0.55, '#40120c'], [1, '#8a2a10']] },
        { at: 0.5, stops: [[0, '#04040a'], [1, '#121228']] },
        { at: 0.71, stops: [[0, '#0b0d16'], [0.7, '#1a1e2e'], [1, '#2a2e40']] },
      ]);
      stars(ctx, fr(W, 0.48), fr(W, 0.72), G - 12, 5, Math.round(W * 0.14));
      g.bh = [fr(W, 0.61), 40];
      blackHole(ctx, g.bh[0], g.bh[1], 1.5);
      // Gotham: clouds, gothic towers, a searchlight and the signal.
      const c0 = fr(W, 0.71);
      for (let x = c0; x < W; x += 1) for (let y = 10; y < 26; y += 1) {
        const d = Math.abs(y - 18) / 8 + Math.sin(x * 0.2) * 0.15;
        if (bayer(x, y) > d) px(ctx, x, y, y < 16 ? '#3a3e52' : '#2a2e40');
      }
      const r = makeRng(21);
      for (let x = c0; x < W;) {
        const w = 6 + Math.floor(r() * 7); const h = 22 + Math.floor(r() * 26);
        rect(ctx, x, G - h, w, h + 1, '#0c0e18');
        for (let k = 0; k < 4; k += 1) rect(ctx, x + Math.floor(w / 2) - Math.floor(k / 2), G - h - 4 + k, 1 + Math.floor(k / 2) * 2, 1, '#0c0e18');
        for (let y = G - h + 3; y < G - 2; y += 3) for (let wx = x + 1; wx < x + w - 1; wx += 2) if (r() < 0.22) px(ctx, wx, y, '#c9a24a');
        x += w + 1;
      }
      g.sig = [fr(W, 0.87), 18];
      const [sx, sy] = g.sig; const lx = fr(W, 0.79); const ly = G - 30;
      for (let t = 0; t < 1; t += 0.01) {
        const x = Math.round(lx + (sx - lx) * t); const y = Math.round(ly + (sy - ly) * t); const w = Math.round(1 + t * 6);
        for (let k = -w; k <= w; k += 1) if (bayer(x + k, y) < 0.35) px(ctx, x + k, y, '#8a8a6a');
      }
      for (let y = -6; y <= 6; y += 1) { const w = Math.round(11 * Math.sqrt(1 - (y / 6.5) ** 2)); rect(ctx, sx - w, sy + y, w * 2 + 1, 1, '#e8dc9a'); }
      sprite(ctx, S.BAT, { k: '#0c0e18' }, sx - 6, sy - 3);
      rect(ctx, lx - 2, ly, 5, 3, '#6a6a7a'); px(ctx, lx, ly - 1, '#fff6c8');
      // Mordor: a volcano and a dark tower.
      const vx = fr(W, 0.43);
      for (let dx = -22; dx <= 22; dx += 1) { const top = G - 32 + Math.round(Math.abs(dx) * 1.45); rect(ctx, vx + dx, top, 1, G - top + 1, '#2a1210'); }
      rect(ctx, vx - 3, G - 33, 7, 2, '#f2603a'); rect(ctx, vx - 2, G - 34, 5, 1, '#ffad42');
      for (const s of [-1, 1]) for (let k = 0; k < 14; k += 1) px(ctx, vx + s * (2 + Math.round(k * 0.7)), G - 31 + k, k % 3 ? '#c83a1a' : '#8a2a10');
      g.tw = fr(W, 0.33);
      const tw = g.tw;
      for (let y = G - 50; y < G; y += 1) { const w = 1 + Math.round(((y - (G - 50)) / 50) * 4); rect(ctx, tw - w, y, w * 2 + 1, 1, '#080406'); }
      rect(ctx, tw - 4, G - 56, 2, 7, '#080406'); rect(ctx, tw + 3, G - 56, 2, 7, '#080406');
      // Jurassic jungle.
      const jr = makeRng(5);
      for (let x = 2; x < fr(W, 0.26); x += 9) {
        const h = 16 + Math.floor(jr() * 10);
        rect(ctx, x, G - h, 1, h, '#2a1e14');
        for (let k = -4; k <= 4; k += 1) { px(ctx, x + k, G - h + Math.abs(k) / 2, '#1e4a2a'); px(ctx, x + k, G - h + 1 + Math.abs(k) / 2, '#163a20'); }
      }
      groundZones(ctx, W, G, H, [
        { at: 0, top: '#3a5a2a', body: '#16200f', speck: '#22301a' },
        { at: 0.26, top: '#3a2420', body: '#160c0a', speck: '#2a1410' },
        { at: 0.5, top: '#4a4a56', body: '#1e1e26', speck: '#2e2e38' },
        { at: 0.71, top: '#4a4a52', body: '#1a1a22', speck: '#2a2a34' },
      ]);
      for (let x = 0; x < W; x += 6) rect(ctx, x, G + 5, 3, 1, '#6a6a5a');
      g.rex = fr(W, 0.08);
      g.f0 = 2; g.f1 = fr(W, 0.25);
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      // The ring-shaped ship circling near the black hole, and a drifting astronaut.
      const ex = fr(W, 0.54); const ey = 14;
      for (let k = 0; k < 10; k += 1) { const a = (k / 10) * Math.PI * 2 + f * 0.05; px(ctx, ex + Math.round(Math.cos(a) * 5), ey + Math.round(Math.sin(a) * 2), k % 2 ? '#c8ccd8' : '#8a90a0'); }
      px(ctx, ex, ey, '#c8ccd8');
      sprite(ctx, S.ASTRONAUT.rows, S.ASTRONAUT.pal, fr(W, 0.67), 54 + Math.round(Math.sin(f / 10) * 2));
      // The eye on the tower.
      const tw = g.tw; const ey2 = G - 53; const look = Math.round(Math.sin(f / 20) * 1.4);
      const big = st.eye > 0;
      rect(ctx, tw - 2, ey2 - 1, 5, 3, big ? '#ff4a1a' : '#f2603a'); rect(ctx, tw - 1, ey2 - 2, 3, 5, big ? '#ff8a2a' : '#ffad42');
      rect(ctx, tw + look, ey2 - 1, 1, 3, '#140404');
      if (big) st.eye -= 1;
      for (let i = 0; i < 8; i += 1) px(ctx, fr(W, 0.3) + ((i * 23) % fr(W, 0.2)), Math.round((f * 0.4 + i * 19) % G), '#6a4a42');
      if (f % 6 < 3) px(ctx, fr(W, 0.43) + ((f * 7) % 5) - 2, G - 36 - (f % 4), '#ffd27a');
      // T-rex behind the fence (shakes when it roars).
      const shake = st.roar > 0 ? (st.roar % 2 ? 1 : -1) : 0;
      sprite(ctx, S.TREX.rows, S.TREX.pal, g.rex + shake, G - 13);
      if (st.roar > 0) { if (st.roar % 4 < 2) for (let k = 0; k < 3; k += 1) px(ctx, g.rex + 22 + k * 2, G - 10 - k, '#e8e0c8'); st.roar -= 1; }
      for (let x = g.f0; x < g.f1; x += 1) for (const y of [G - 8, G - 5, G - 2]) if (!(x > g.f0 + 18 && x < g.f0 + 23)) px(ctx, x, y, '#6a6a60');
      for (let x = g.f0; x < g.f1; x += 8) rect(ctx, x, G - 10, 1, 10, '#8a8a7a');
      const dx = Math.min(g.f1 - 30, g.f0 + 30);
      rect(ctx, dx, G - 18, 27, 8, '#e8c84a'); text(ctx, 'DANGER', dx + 2, G - 16, '#141414');
      // The time machine: crosses the whole scene, leaving twin fire trails.
      const p = st.car != null && f - st.car < 90 ? f - st.car : f % 320;
      if (p < 90) {
        const x0 = W + 20; const x = Math.round(x0 - (p * (W + 60)) / 40);
        const col = p < 50 ? (f % 2 ? '#ffd27a' : '#ff7a2a') : p < 70 ? '#c84a1a' : '#6a2a14';
        const tx0 = Math.max(0, x + 15);
        if (p > 2) for (let tx = tx0; tx < Math.min(W, x0); tx += 1) { px(ctx, tx, G + 2, col); px(ctx, tx, G + 4, col); }
        if (p < 40) {
          sprite(ctx, S.TIME_CAR.rows, S.TIME_CAR.pal, x, G - 3);
          if (p % 3 === 0) for (let k = 0; k < 4; k += 1) px(ctx, x + 3 + k * 3, G - 5 - (k % 2), '#9fd0ff');
        }
      }
    },
    eggs: [
      { label: 'העין', rect: (g) => [g.tw - 6, g.G - 58, 12, 12], hit: (st) => { st.eye = 30; return ['אני רואה אותך.', 'המגדל האפל']; } },
      { label: 'אות בעננים', rect: (g) => [g.sig[0] - 12, g.sig[1] - 7, 24, 14], hit: () => ['העיר צריכה אותך הלילה.', 'אות במרום'] },
      { label: 'חור שחור', rect: (g) => [g.bh[0] - 16, g.bh[1] - 9, 32, 18], hit: () => ['שעה אחת כאן שווה שבע שנים על כדור הארץ.', 'גרגנטואה'] },
      { label: 'טירנוזאורוס', rect: (g) => [g.rex, g.G - 14, 22, 14], hit: (st) => { st.roar = 24; return ['אל תזוזו. הוא רואה רק תנועה.', 'פארק']; } },
      { label: 'הכביש', rect: (g, W) => [0, g.G + 1, W, 12], hit: (st, g, api) => { st.car = api.frame; return ['לאן שאנחנו נוסעים, לא צריך כבישים.', '88 מייל לשעה']; } },
    ],
  },

  // =====================================================================================
  books: {
    place: 'מדף הסיפורים · ארבעה עולמות בכריכה אחת',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [
        { at: 0, stops: [[0, '#140c1e'], [0.6, '#3a2034'], [1, '#7a4a3a']] },
        { at: 0.25, stops: [[0, '#0c1428'], [1, '#34446a']] },
        { at: 0.46, stops: [[0, '#070918'], [0.7, '#171b36'], [1, '#262a48']] },
        { at: 0.75, stops: [[0, '#3a6a9a'], [0.6, '#8ab8d0'], [1, '#e8dca8']] },
      ]);
      stars(ctx, 0, fr(W, 0.72), Math.round(G * 0.5), 44, Math.round(W * 0.3));
      // Arrakis: two moons over the dunes.
      circle(ctx, fr(W, 0.07), 14, 5, '#e8dcc0'); circle(ctx, fr(W, 0.07) + 2, 13, 1, '#c8bca0');
      circle(ctx, fr(W, 0.17), 24, 2, '#c8b8a0');
      ridge(ctx, 0, fr(W, 0.27), G - 9, 4, 0.08, 1, '#6a3e30', G + 1);
      ridge(ctx, 0, fr(W, 0.27), G - 4, 2, 0.13, 2, '#8a5a3a', G + 1);
      // Narnia: snowy pines and the lamppost.
      for (let x = fr(W, 0.26); x < fr(W, 0.46); x += 7) pine(ctx, x, G, 12 + ((x * 5) % 8), '#14241e', '#e8eef6');
      g.lamp = fr(W, 0.36);
      rect(ctx, g.lamp, G - 24, 1, 24, '#14141c'); rect(ctx, g.lamp - 1, G - 2, 3, 2, '#14141c');
      rect(ctx, g.lamp - 2, G - 29, 5, 5, '#14141c'); rect(ctx, g.lamp - 1, G - 28, 3, 3, '#ffe08a'); px(ctx, g.lamp, G - 30, '#14141c');
      for (let y = G - 26; y < G; y += 1) for (let x = g.lamp - 8; x <= g.lamp + 8; x += 1) if (Math.abs(x - g.lamp) < (y - (G - 26)) / 2.6 && bayer(x, y) < 0.14) px(ctx, x, y, '#a89a6a');
      // The castle of wizards on its cliff.
      g.castle = fr(W, 0.6);
      const cx = g.castle;
      dome(ctx, cx, fr(W, 0.11), G, 12, '#151826', '#22263a');
      const towers = [[-14, 4, 18], [-9, 3, 26], [-4, 5, 34], [2, 4, 28], [8, 3, 38], [13, 4, 22]];
      for (const [dx, w, h] of towers) {
        const x = cx + dx;
        rect(ctx, x, G - 10 - h, w, h, '#1a1626');
        for (let k = 0; k < 5; k += 1) rect(ctx, x + Math.floor(w / 2) - Math.floor(k / 2), G - 10 - h - 5 + k, 1 + Math.floor(k / 2) * 2, 1, '#2a2050');
        for (let y = G - 10 - h + 3; y < G - 12; y += 4) if ((y + dx) % 3) px(ctx, x + Math.floor(w / 2), y, '#f2c14e');
      }
      rect(ctx, cx - 14, G - 18, 30, 8, '#1a1626');
      for (let x = cx - 13; x < cx + 16; x += 3) px(ctx, x, G - 15, '#f2c14e');
      // The Shire: a green hill with a round door.
      g.door = fr(W, 0.88);
      const dx = g.door;
      dome(ctx, dx, fr(W, 0.12) + 4, G, 22, '#4a8a36', '#7ab84a');
      circle(ctx, dx, G - 6, 6, '#8a5a2e'); circle(ctx, dx, G - 6, 5, '#2f6a2a');
      rect(ctx, dx - 6, G - 6, 13, 7, '#8a5a2e'); rect(ctx, dx - 5, G - 6, 11, 7, '#2f6a2a');
      px(ctx, dx, G - 5, '#f2c14e');
      circle(ctx, dx + 11, G - 10, 3, '#8a5a2e'); circle(ctx, dx + 11, G - 10, 2, '#f2e6b0');
      rect(ctx, dx - 4, G - 24, 3, 6, '#6a4a3a');
      const fr2 = makeRng(3);
      for (let k = 0; k < 14; k += 1) px(ctx, dx - 18 + Math.floor(fr2() * 36), G - 1 - Math.floor(fr2() * 3), ['#e85a7a', '#f2d24a', '#ffffff', '#9a6ae0'][k % 4]);
      g.chim = [dx - 3, G - 25];
      groundZones(ctx, W, G, H, [
        { at: 0, top: '#c89a5a', body: '#8a5a3a', speck: '#a8784a' },
        { at: 0.25, top: '#f2f6fc', body: '#9aa8bc', speck: '#c8d4e4' },
        { at: 0.46, top: '#2a3a4a', body: '#101a26', speck: '#1a2a3a' },
        { at: 0.75, top: '#6aaa4a', body: '#2a4a1e', speck: '#3a5a2a' },
      ]);
      for (let x = fr(W, 0.5); x < fr(W, 0.72); x += 1) if (x % 5 === 0) px(ctx, x, G + 3, '#f2c14e');
      g.worm = fr(W, 0.12);
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      // Sandworm.
      const wp = st.worm != null && f - st.worm < 50 ? f - st.worm + 2 : (f + 60) % 280;
      if (wp < 46) {
        const h = Math.round(30 * Math.sin((Math.PI * wp) / 46));
        const wx = g.worm;
        for (let k = 0; k < h; k += 1) rect(ctx, wx - 4, G - 1 - k, 9, 1, Math.floor(k / 2) % 2 ? '#7a5a52' : '#5f443f');
        if (h > 4) { rect(ctx, wx - 5, G - 1 - h, 11, 2, '#8a6a5e'); rect(ctx, wx - 3, G - 1 - h, 7, 1, '#1a0f12'); for (const t of [-3, -1, 1, 3]) px(ctx, wx + t, G - 2 - h, '#e9dccb'); }
        for (let k = 0; k < 8; k += 1) px(ctx, wx - 8 + Math.floor(Math.random() * 17), G - Math.floor(Math.random() * 4), '#c89a5a');
      }
      for (let i = 0; i < 6; i += 1) px(ctx, (i * 31 + f) % fr(W, 0.25), G - 3 - ((i * 7 + Math.floor(f / 3)) % 20), '#f2a541');
      // Snow and the flickering lamp.
      snow(ctx, fr(W, 0.25), fr(W, 0.46), G, f, 18);
      if (f % 37 === 0) rect(ctx, g.lamp - 1, G - 28, 3, 3, '#a89a6a');
      // A flyer on a broom circling the castle.
      const a = f / 14;
      const bx = Math.round(g.castle + Math.cos(a) * 26); const by = Math.round(26 + Math.sin(a * 2) * 6);
      const dir = -Math.sin(a) < 0 ? -1 : 1;
      for (let k = 0; k < 8; k += 1) px(ctx, bx - dir * k, by + 3, '#8a5a2e');
      px(ctx, bx - dir * 8, by + 2, '#e8c85a'); px(ctx, bx - dir * 8, by + 3, '#e8c85a'); px(ctx, bx - dir * 8, by + 4, '#e8c85a'); px(ctx, bx - dir * 9, by + 3, '#e8c85a');
      rect(ctx, bx - dir * 3, by, 2, 3, '#1a1a22'); px(ctx, bx - dir * 3, by - 1, '#e8b48a');
      px(ctx, bx - dir * 5, by + (f % 2), '#a82a2a'); px(ctx, bx - dir * 6, by + 1 - (f % 2), '#e8b84a');
      // Owl carrying a letter (scheduled, or summoned from the castle).
      const op = st.owl != null && f - st.owl < 90 ? f - st.owl : f % 240;
      if (op < 90) {
        const ox = Math.round(W + 10 - ((W * 0.6) * op) / 90); const oy = 12 + Math.round(Math.sin(op / 6) * 3);
        const o = S.OWL_FLY[Math.floor(f / 3) % 2];
        sprite(ctx, o.rows, o.pal, ox, oy);
        rect(ctx, ox + 3, oy + 5, 3, 2, '#f3ecdc');
      }
      // Castle window twinkle; smoke from the hobbit chimney.
      const [chx, chy] = g.chim;
      for (let k = 0; k < 4; k += 1) px(ctx, chx + 1 + Math.round(Math.sin((f + k * 8) / 5)), chy - ((f * 0.4 + k * 5) % 18), '#f3f3f6');
      if (st.door > 0) { circle(ctx, g.door, G - 6, 4, '#ffe08a'); rect(ctx, g.door - 4, G - 6, 9, 6, '#ffe08a'); st.door -= 1; }
    },
    eggs: [
      { label: 'דלת עגולה', rect: (g) => [g.door - 7, g.G - 13, 14, 13], hit: (st) => { st.door = 50; return ['אין לי זמן להרפתקאות. טוב, אולי אחת.', 'הגבעה']; } },
      { label: 'טירה', rect: (g) => [g.castle - 16, g.G - 52, 34, 42], hit: (st, g, api) => { st.owl = api.frame; return ['המכתב שלך הגיע. סוף סוף.', 'ינשוף']; } },
      { label: 'פנס בשלג', rect: (g) => [g.lamp - 4, g.G - 31, 9, 31], hit: () => ['תמיד חורף, ואף פעם לא חג.', 'פנס ביער'] },
      { label: 'דיונות', rect: (g) => [g.worm - 12, g.G - 20, 24, 20], hit: (st, g, api) => { st.worm = api.frame; return ['שאי-חולוד.', 'הכוכב המדברי']; } },
    ],
  },

  // =====================================================================================
  podcasts: {
    place: 'תדר הלילה · משדרים מכל העולם',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [{ at: 0, stops: [[0, '#090a18'], [0.6, '#1a1832'], [1, '#3a2a48']] }]);
      stars(ctx, 0, W, Math.round(G * 0.6), 9, Math.round(W * 0.4));
      const r = makeRng(12);
      for (let x = 0; x < W;) {
        const w = 6 + Math.floor(r() * 9); const h = 12 + Math.floor(r() * 22);
        rect(ctx, x, G - h, w, h + 1, '#141226');
        for (let y = G - h + 3; y < G - 2; y += 3) for (let wx = x + 1; wx < x + w - 1; wx += 2) if (r() < 0.15) px(ctx, wx, y, '#6a5a8a');
        x += w;
      }
      groundZones(ctx, W, G, H, [{ at: 0, top: '#3a3646', body: '#1a1824', speck: '#2a2834' }]);
      // Studio.
      const s = (g.st = fr(W, 0.8));
      rect(ctx, s - 24, G - 36, 48, 37, '#5a2e2a');
      for (let y = G - 35; y < G; y += 3) for (let x = s - 24 + ((y / 3) % 2 ? 0 : 2); x < s + 24; x += 4) px(ctx, x, y, '#4a2622');
      rect(ctx, s - 19, G - 31, 28, 16, '#2a1a1a'); rect(ctx, s - 18, G - 30, 26, 14, '#f2c48a');
      for (let y = G - 30; y < G - 16; y += 1) for (let x = s - 18; x < s + 8; x += 1) if (bayer(x, y) < 0.2) px(ctx, x, y, '#e8a86a');
      rect(ctx, s + 13, G - 14, 7, 14, '#2a1a1a'); px(ctx, s + 18, G - 7, '#f2c14e');
      rect(ctx, s - 15, G - 47, 30, 10, '#1a0a0a');
      rect(ctx, s - 26, G - 37, 52, 1, '#3a1a18');
      // Radio tower.
      const t = (g.tw = fr(W, 0.5));
      for (let y = G - 56; y < G; y += 1) {
        const hw = Math.round(1 + ((y - (G - 56)) / 56) * 7);
        px(ctx, t - hw, y, '#4a3f5c'); px(ctx, t + hw, y, '#4a3f5c');
        if (y % 5 === 0) for (let x = t - hw; x <= t + hw; x += 1) px(ctx, x, y, '#3a3046');
      }
      rect(ctx, t, G - 62, 1, 6, '#4a3f5c');
      // Satellite dish on a roof.
      const d = (g.dish = fr(W, 0.2));
      rect(ctx, d - 13, G - 22, 26, 23, '#1c1a2e'); rect(ctx, d - 13, G - 22, 26, 1, '#2a283e');
      rect(ctx, d, G - 30, 1, 8, '#6a6a7a');
      for (let i = -7; i <= 7; i += 1) { const y = G - 31 - Math.round((i * i) / 9) + Math.round(i * 0.6); px(ctx, d + i, y, '#c8ccd8'); px(ctx, d + i, y + 1, '#8a8e9a'); }
      for (let k = 0; k < 7; k += 1) px(ctx, d + Math.round(k * 0.5), G - 32 - k, '#8a8e9a');
      g.feed = [d + 4, G - 39];
      g.star = [fr(W, 0.05), 8];
      circle(ctx, g.star[0], g.star[1], 1, '#fff4d6');
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      // A waveform shimmering across the sky like an aurora.
      for (let x = 0; x < W; x += 1) {
        const amp = Math.sin(x * 0.15 + f * 0.4) * Math.sin(x * 0.031 + f * 0.11) * (st.off ? 1 : 5);
        const y = 20 + Math.round(amp);
        px(ctx, x, y, '#3ad8a8');
        if (x % 2) px(ctx, x, 40 - y, '#1f6a5a');
      }
      // Signal travelling from a star to the dish.
      const [sx, sy] = g.star; const [fx, fy] = g.feed;
      for (let k = 0; k < 3; k += 1) {
        const t = ((f * 0.03 + k / 3) % 1);
        px(ctx, Math.round(sx + (fx - sx) * t), Math.round(sy + (fy - sy) * t), st.ping > 0 ? '#ffe08a' : '#9fd0ff');
      }
      if (st.ping > 0) st.ping -= 1;
      // Tower light and broadcast rings.
      const t = g.tw;
      px(ctx, t, G - 63, f % 10 < 5 ? '#ff4a4a' : '#5a1a1a');
      if (!st.off) for (let r = 0; r < 3; r += 1) {
        const rad = ((f * 0.9 + r * 12) % 36) + 3;
        for (let a = -0.6; a <= 0.6; a += 0.05) {
          const col = rad < 14 ? '#ffd27a' : rad < 26 ? '#f2a541' : '#7a4a3a';
          px(ctx, t + Math.round(Math.cos(a) * rad), G - 62 + Math.round(Math.sin(a) * rad * 0.8), col);
          px(ctx, t - Math.round(Math.cos(a) * rad), G - 62 + Math.round(Math.sin(a) * rad * 0.8), col);
        }
      }
      // ON AIR sign and the two hosts at their microphones.
      const s = g.st;
      text(ctx, 'ON AIR', s - textWidth('ON AIR') / 2, G - 45, !st.off && f % 20 < 16 ? '#ff3a3a' : '#4a1414');
      for (const [hx, ph] of [[s - 12, 0], [s + 1, 5]]) {
        const talk = !st.off && Math.floor((f + ph) / 4) % 3 !== 0;
        circle(ctx, hx, G - 23, 2, '#2a1a1a');
        rect(ctx, hx - 3, G - 20, 7, 4, '#2a1a1a');
        rect(ctx, hx - 3, G - 26, 7, 1, '#3a2a3a'); px(ctx, hx - 3, G - 24, '#3a2a3a'); px(ctx, hx + 3, G - 24, '#3a2a3a');
        rect(ctx, hx + (hx < s ? 3 : -4), G - 22 + (talk ? 0 : 1), 2, 2, '#8a8a96');
      }
    },
    eggs: [
      { label: 'שלט באוויר', rect: (g) => [g.st - 16, g.G - 48, 32, 12], hit: (st) => { st.off = !st.off; return st.off ? ['ירדנו מהאוויר. נתראה בפרק הבא.', 'אולפן'] : ['חזרנו לשידור!', 'אולפן']; } },
      { label: 'צלחת לוויין', rect: (g) => [g.dish - 9, g.G - 42, 18, 18], hit: (st) => { st.ping = 60; return ['קיבלנו אות מהחלל. זה עוד פודקאסט על נוסטלגיה.', 'צלחת לוויין']; } },
    ],
  },

  // =====================================================================================
  albums: {
    place: 'צד א׳ · עמדת התקליטים של היקום',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [{ at: 0, stops: [[0, '#0c0816'], [0.65, '#1e1030'], [1, '#3a1a44']] }]);
      stars(ctx, 0, W, Math.round(G * 0.6), 18, Math.round(W * 0.35));
      // The prism: white light in, a rainbow out.
      const px0 = (g.prism = fr(W, 0.4)); const py = 34;
      for (let k = 0; k < 18; k += 1) { px(ctx, px0 - 9 + Math.floor(k / 2), py + 9 - k, '#f3f3f6'); px(ctx, px0 + Math.floor(k / 2), py - 9 + k, '#f3f3f6'); }
      rect(ctx, px0 - 9, py + 9, 19, 1, '#f3f3f6');
      for (let x = fr(W, 0.27); x < px0 - 4; x += 1) px(ctx, x, py + 4 - Math.round((x - fr(W, 0.27)) * 0.06), '#f3f3f6');
      ['#e84a4a', '#f2a541', '#f2e24a', '#5ad85a', '#4a9ae8', '#8a5ae8'].forEach((c, i) => {
        for (let x = px0 + 5; x < fr(W, 0.52); x += 1) px(ctx, x, py + Math.round((x - px0 - 5) * (0.05 + i * 0.07)) - 1 + i, c);
      });
      // Stage.
      g.stage = fr(W, 0.62);
      const st0 = g.stage - 18;
      rect(ctx, st0, G - 7, 36, 7, '#2a1a2a'); rect(ctx, st0, G - 7, 36, 1, '#4a2a4a');
      rect(ctx, st0, G - 34, 1, 27, '#3a3a46'); rect(ctx, st0 + 35, G - 34, 1, 27, '#3a3a46'); rect(ctx, st0, G - 34, 36, 2, '#3a3a46');
      rect(ctx, st0 + 2, G - 16, 5, 9, '#141420'); rect(ctx, st0 + 29, G - 16, 5, 9, '#141420');
      groundZones(ctx, W, G, H, [{ at: 0, top: '#3a2a3a', body: '#160e18', speck: '#24182a' }, { at: 0.73, top: '#4a4a52', body: '#24242c', speck: '#2e2e36' }]);
      // Abbey-style crossing: trees, stripes, a parked white beetle.
      const c0 = fr(W, 0.74);
      rect(ctx, c0 + 4, G - 24, W - c0 - 8, 24, '#c8c2b4'); rect(ctx, c0 + 4, G - 24, W - c0 - 8, 1, '#e8e2d4');
      for (let x = c0 + 7; x < W - 8; x += 6) { rect(ctx, x, G - 20, 3, 4, '#5a6a7a'); rect(ctx, x, G - 12, 3, 4, '#5a6a7a'); }
      for (const tx of [c0 + 2, W - 6]) { circle(ctx, tx, G - 26, 5, '#1f3a22'); rect(ctx, tx, G - 21, 1, 21, '#2a1e14'); }
      for (let x = c0 + 2; x < W - 16; x += 6) rect(ctx, x, G + 1, 3, 3, '#e8e8ee');
      const vw = W - 16;
      rect(ctx, vw, G - 6, 14, 4, '#e8e4dc'); rect(ctx, vw + 3, G - 9, 8, 3, '#e8e4dc'); rect(ctx, vw + 4, G - 8, 2, 2, '#4a5a6a'); rect(ctx, vw + 8, G - 8, 2, 2, '#4a5a6a');
      circle(ctx, vw + 3, G - 1, 1, '#1a1a1a'); circle(ctx, vw + 11, G - 1, 1, '#1a1a1a');
      g.c0 = c0;
      // Boombox.
      const b = (g.box = fr(W, 0.1));
      rect(ctx, b - 9, G - 11, 18, 11, '#3a3a46'); rect(ctx, b - 9, G - 11, 18, 1, '#5a5a66');
      rect(ctx, b - 5, G - 15, 10, 1, '#5a5a66'); px(ctx, b - 5, G - 14, '#5a5a66'); px(ctx, b + 4, G - 14, '#5a5a66');
      rect(ctx, b - 2, G - 9, 4, 3, '#14141c'); px(ctx, b - 1, G - 8, '#8a8a96'); px(ctx, b, G - 8, '#8a8a96');
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      // Vinyl moon.
      const mx = fr(W, 0.16); const my = 22;
      circle(ctx, mx, my, 11, '#0b0a0e'); ring(ctx, mx, my, 8, 8, '#1c1a24', 0.06); ring(ctx, mx, my, 5, 5, '#1c1a24', 0.08);
      const a = f * 0.4;
      for (let k = 4; k < 11; k += 1) px(ctx, mx + Math.round(Math.cos(a) * k), my + Math.round(Math.sin(a) * k), '#3a3846');
      circle(ctx, mx, my, 3, '#e84a8a'); px(ctx, mx, my, '#efe6d2');
      // Stage lights sweeping, a guitarist, a crowd.
      const s0 = g.stage - 18;
      const solo = st.solo > 0;
      [['#e84a8a', 0], ['#39d5ff', 2]].forEach(([c, ph]) => {
        const sx = s0 + 6 + ph * 12; const tx = s0 + 18 + Math.round(Math.sin(f / (solo ? 3 : 8) + ph) * 14);
        for (let y = G - 32; y < G - 7; y += 1) { const t = (y - (G - 32)) / 25; const x = Math.round(sx + (tx - sx) * t); const w = Math.round(t * 4); for (let k = -w; k <= w; k += 1) if (bayer(x + k, y) < 0.22) px(ctx, x + k, y, c); }
      });
      const jump = solo ? (f % 4 < 2 ? 2 : 0) : (f % 20 < 3 ? 1 : 0);
      const gx = s0 + 18; const gy = G - 17 - jump;
      circle(ctx, gx, gy, 1, '#14101a'); rect(ctx, gx - 1, gy + 2, 3, 5, '#14101a'); rect(ctx, gx - 1, gy + 7, 1, 3, '#14101a'); rect(ctx, gx + 1, gy + 7, 1, 3, '#14101a');
      for (let k = 0; k < 7; k += 1) px(ctx, gx - 4 + k, gy + 5 - Math.floor(k / 3), k < 3 ? '#c84a2a' : '#8a5a2e');
      for (let i = 0; i < 10; i += 1) {
        const x = s0 - 2 + i * 4; const up = (f + i * 3) % (solo ? 4 : 12) < 2;
        circle(ctx, x, G + 3 - (up ? 1 : 0), 1, '#0a0810');
        if (up && i % 2) rect(ctx, x + 1, G - 1 - (up ? 2 : 0), 1, 2, '#0a0810');
      }
      if (solo) st.solo -= 1;
      // Four walkers on the crossing.
      const span = W - 16 - g.c0;
      const base = Math.round(W - 20 - ((f * 0.35) % (span + 10)));
      ['#e8e4dc', '#14141a', '#2a2a36', '#3a4a6a'].forEach((c, i) => {
        const x = base + i * 7; if (x < g.c0 - 2 || x > W - 18) return;
        const step = Math.floor(f / 3 + i) % 2;
        rect(ctx, x, G - 11, 2, 2, i === 0 ? '#e8dccb' : '#3a2418'); rect(ctx, x, G - 9, 3, 5, c);
        if (step) { px(ctx, x, G - 4, c); px(ctx, x + 2, G - 3, c); px(ctx, x, G - 3, c); } else { px(ctx, x + 1, G - 4, c); px(ctx, x + 1, G - 3, c); }
      });
      // Boombox speakers pump; notes rise (faster while it plays).
      const b = g.box; const pump = f % 4 < 2 || st.play > 0 ? 1 : 0;
      for (const sx of [b - 5, b + 5]) { circle(ctx, sx, G - 5, 2 + pump, '#14141c'); circle(ctx, sx, G - 5, 1, '#5a5a66'); }
      const notes = st.play > 0 ? 5 : 2;
      for (let k = 0; k < notes; k += 1) {
        const y = G - 14 - ((f * (st.play > 0 ? 2 : 1) + k * 9) % 40);
        sprite(ctx, S.NOTE, { c: k % 2 ? '#39d5ff' : '#e84a8a' }, b - 6 + k * 4 + Math.round(Math.sin((f + k * 7) / 4) * 2), y);
      }
      if (st.play > 0) st.play -= 1;
    },
    eggs: [
      { label: 'בומבוקס', rect: (g) => [g.box - 10, g.G - 16, 20, 16], hit: (st, g, api) => { st.play = 30; api.chiptune?.(); return ['♪ זה עובד גם בלי קסטה.', 'בומבוקס']; } },
      { label: 'פריזמה', rect: (g) => [g.prism - 10, 24, 20, 20], hit: () => ['אור לבן נכנס, קשת יוצאת. הצד האפל לא נראה מכאן.', 'פריזמה'] },
      { label: 'מעבר חצייה', rect: (g, W) => [g.c0, g.G - 12, W - 16 - g.c0, 16], hit: () => ['ארבעה חבר׳ה על מעבר חצייה. איפה כבר ראיתי את זה?', 'רחוב באולפן'] },
      { label: 'במה', rect: (g) => [g.stage - 18, g.G - 34, 36, 34], hit: (st) => { st.solo = 50; return ['סולו גיטרה! הקהל משתגע.', 'הבמה']; } },
    ],
  },

  // =====================================================================================
  experiences: {
    place: 'מפת ההרפתקאות · מה עוד לא עשית',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [{ at: 0, stops: [[0, '#241a48'], [0.45, '#6b3a6b'], [0.78, '#c4566b'], [1, '#f2a541']] }]);
      circle(ctx, fr(W, 0.5), G - 10, 8, '#ffd27a');
      for (let x = 0; x < W; x += 1) {
        const y = Math.round(G - 26 + Math.abs(((x * 0.9) % 40) - 20) * 0.9 + Math.sin(x * 0.05) * 3);
        rect(ctx, x, y, 1, G - y + 1, '#3a2a58');
        if (((x * 0.9) % 40) > 16 && ((x * 0.9) % 40) < 24) { px(ctx, x, y, '#f3ecf6'); px(ctx, x, y + 1, '#d8cce8'); }
      }
      ridge(ctx, 0, W, G - 8, 3, 0.07, 2, '#2a1c3a', G + 1);
      groundZones(ctx, W, G, H, [{ at: 0, top: '#4a7aa8', body: '#1e3a5a', speck: '#3a6a9a' }, { at: 0.22, top: '#5a7a3a', body: '#1e2a16', speck: '#2a3a1e' }]);
      // Lighthouse on rocks by the sea.
      const l = (g.light = fr(W, 0.1));
      dome(ctx, l, 9, G, 4, '#3a3440');
      for (let y = G - 26; y < G - 3; y += 1) { const w = 2 + Math.round((y - (G - 26)) / 10); rect(ctx, l - w, y, w * 2 + 1, 1, Math.floor((y - (G - 26)) / 5) % 2 ? '#c0303a' : '#f3ecdc'); }
      rect(ctx, l - 3, G - 30, 7, 4, '#2a2a34'); rect(ctx, l - 2, G - 29, 5, 2, '#ffe08a'); rect(ctx, l - 3, G - 31, 7, 1, '#2a2a34');
      // Tent.
      g.tent = fr(W, 0.36);
      for (let k = 0; k < 9; k += 1) rect(ctx, g.tent - k, G - 10 + k, k * 2 + 1, 1, k % 3 ? '#e8743a' : '#c85a2a');
      rect(ctx, g.tent, G - 7, 1, 6, '#3a1a10');
      // Ferris wheel stand and fair tents.
      g.wheel = [fr(W, 0.8), G - 24];
      const [wx, wy] = g.wheel;
      for (let k = 0; k < 24; k += 1) { px(ctx, wx - Math.round(k / 2), wy + k, '#5a4a6a'); px(ctx, wx + Math.round(k / 2), wy + k, '#5a4a6a'); }
      for (const [tx, c] of [[fr(W, 0.93), '#e0525b'], [fr(W, 0.67), '#4a9ae8']]) {
        for (let k = 0; k < 7; k += 1) rect(ctx, tx - k, G - 12 + k, k * 2 + 1, 1, k % 2 ? c : '#f3ecdc');
        rect(ctx, tx - 6, G - 5, 13, 5, '#3a2a3a'); rect(ctx, tx - 1, G - 4, 3, 4, '#ffd27a');
      }
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      // Lighthouse beam.
      const l = g.light; const dir = Math.sin(f / 10);
      const len = 30;
      for (let k = 3; k < len; k += 1) for (let s = -Math.floor(k / 7); s <= Math.floor(k / 7); s += 1) {
        const x = l + Math.round(dir * k); const y = G - 28 + s;
        if (bayer(x, y) < 0.5 * (1 - k / len)) px(ctx, x, y, '#fff1b0');
      }
      for (let i = 0; i < 5; i += 1) if ((f + i * 7) % 20 < 3) px(ctx, (i * 13 + 3) % fr(W, 0.2), G + 2 + (i % 3), '#cfe8ff');
      // Campfire by the tent.
      flame(ctx, g.tent + 13, G - 1, f, 0.6);
      // Hot-air balloons.
      for (const [bx0, by0, c, ph] of [[0.55, 18, '#e0525b', 0], [0.66, 30, '#4aa8e0', 3]]) {
        const bx = fr(W, bx0) + Math.round(Math.sin((f + ph * 10) / 30) * 3); const by = by0 + Math.round(Math.sin((f + ph * 7) / 12) * 2);
        circle(ctx, bx, by, 5, c);
        for (let y = -5; y <= 5; y += 1) for (const k of [-2, 2]) if (k * k + y * y <= 26) px(ctx, bx + k, by + y, '#f2c14e');
        px(ctx, bx - 2, by + 6, '#5b3a1e'); px(ctx, bx + 2, by + 6, '#5b3a1e'); rect(ctx, bx - 1, by + 7, 3, 2, '#8a5a2e');
      }
      // Ferris wheel.
      const [wx, wy] = g.wheel; const R = 16;
      ring(ctx, wx, wy, R, R, '#8a7aa0', 0.03);
      const cab = ['#e0525b', '#f2c14e', '#7ed37a', '#4aa8e0', '#e84a8a', '#ffad42', '#9a6ae0', '#39d5ff'];
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2 + f * 0.02;
        const cx = wx + Math.round(Math.cos(a) * R); const cy = wy + Math.round(Math.sin(a) * R);
        for (let r = 0; r < R; r += 3) px(ctx, wx + Math.round(Math.cos(a) * r), wy + Math.round(Math.sin(a) * r), '#5a4a6a');
        rect(ctx, cx - 1, cy, 3, 2, cab[k]);
      }
      // Fireworks over the fair.
      const fw = st.fire > 0 ? 3 : 1;
      for (let i = 0; i < fw; i += 1) {
        const t = (f + i * 9) % (st.fire > 0 ? 28 : 90);
        burst(ctx, wx - 14 + i * 14 + ((Math.floor((f + i * 9) / 28) * 7) % 10), 14 + i * 3, t, ['#ff6a8a', '#ffe08a', '#7af0ff'][i]);
      }
      if (st.fire > 0) st.fire -= 1;
      // A plane towing a banner.
      if (W > 220) {
        const p = f % 300;
        if (p < 120) {
          const x = Math.round(W + 50 - ((W + 120) * p) / 120);
          rect(ctx, x, 9, 7, 2, '#e8e8ee'); px(ctx, x + 5, 8, '#e8e8ee'); px(ctx, x + 2, 11, '#e8e8ee');
          for (let k = 0; k < 4; k += 1) px(ctx, x + 7 + k, 10, '#8a8a96');
          const t = 'ADVENTURE'; rect(ctx, x + 11, 7, textWidth(t) + 4, 8, '#f3ecdc'); text(ctx, t, x + 13, 8, '#c0303a');
        }
      }
    },
    eggs: [
      { label: 'גלגל ענק', rect: (g) => [g.wheel[0] - 18, g.wheel[1] - 18, 36, 42], hit: (st) => { st.fire = 90; return ['זיקוקים! הערב הזה נכנס לרשימה.', 'לונה פארק']; } },
      { label: 'מגדלור', rect: (g) => [g.light - 5, g.G - 32, 10, 32], hit: () => ['האור תמיד מוצא את הדרך הביתה.', 'מגדלור'] },
      { label: 'אוהל', rect: (g) => [g.tent - 9, g.G - 11, 26, 11], hit: () => ['לילה מתחת לכוכבים. עוד חוויה שאפשר לסמן.', 'קמפינג'] },
    ],
  },

  // =====================================================================================
  starwars: {
    place: 'לפני הרבה זמן · בגלקסיה רחוקה',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 14);
      skyZones(ctx, W, G + 1, [{ at: 0, stops: [[0, '#08081a'], [0.45, '#241a3e'], [0.78, '#a04a3a'], [1, '#f2a04a']] }]);
      stars(ctx, 0, W, Math.round(G * 0.45), 70, Math.round(W * 0.45));
      // Battle station.
      const [dx, dy] = (g.ds = [fr(W, 0.22), 24]);
      circle(ctx, dx, dy, 13, '#7a808c');
      for (let y = -13; y <= 13; y += 1) for (let x = -13; x <= 13; x += 1) if (x * x + y * y <= 180 && x + y > 4 && bayer(dx + x, dy + y) < (x + y) / 26) px(ctx, dx + x, dy + y, '#4a4f5a');
      rect(ctx, dx - 13, dy + 1, 27, 1, '#3a3f4a');
      circle(ctx, dx - 5, dy - 5, 3, '#5a606c'); px(ctx, dx - 5, dy - 5, '#3a3f4a');
      // Twin suns setting.
      circle(ctx, fr(W, 0.6), G - 14, 5, '#ffe08a'); circle(ctx, fr(W, 0.68), G - 10, 3, '#ffad42');
      ridge(ctx, 0, W, G - 8, 4, 0.05, 1, '#b07a4a', G + 1);
      ridge(ctx, 0, W, G - 3, 2, 0.11, 2, '#c8925a', G + 1);
      groundZones(ctx, W, G, H, [{ at: 0, top: '#e0b07a', body: '#a87a4a', speck: '#c89a6a' }]);
      // Homestead dome and a moisture vaporator.
      const h = (g.hut = fr(W, 0.85));
      dome(ctx, h, 9, G, 8, '#d8c8a8', '#efe4cc'); rect(ctx, h - 2, G - 5, 4, 5, '#3a2a1a');
      const v = fr(W, 0.95);
      rect(ctx, v, G - 20, 1, 20, '#9aa3ae'); for (const y of [G - 18, G - 12, G - 6]) rect(ctx, v - 2, y, 5, 2, '#7a808c');
      g.duel = fr(W, 0.43);
    },
    fx(ctx, W, H, f, g, st) {
      const G = g.G;
      // Superlaser, if provoked.
      if (st.laser > 0) {
        const [dx, dy] = g.ds;
        for (let k = 0; k < 40; k += 1) px(ctx, dx - 5 - k, dy - 5 + Math.round(k * 0.5), st.laser % 2 ? '#7aff7a' : '#c8ffc8');
        st.laser -= 1;
      }
      // Dogfight across the sky.
      const p = f % 160;
      if (p < 70) {
        const x = Math.round(W + 20 - ((W + 80) * p) / 70); const y = 40 + Math.round(Math.sin(p / 6) * 3);
        const ship = S.STARFIGHTER(f % 2);
        sprite(ctx, ship.rows, ship.pal, x, y, { flip: true });
        sprite(ctx, S.TIE.rows, S.TIE.pal, x + 28, y - 2 + Math.round(Math.sin(p / 4)));
        if (p % 6 < 3) rect(ctx, x + 18, y + 1, 4, 1, '#5aff5a');
      }
      // Duel on the dune crest.
      const d = g.duel; const clash = st.clash > 0 || f % 30 < 4;
      rect(ctx, d - 6, G - 11, 3, 7, '#2a1e18'); circle(ctx, d - 5, G - 13, 1, '#e8b48a'); rect(ctx, d - 6, G - 4, 1, 4, '#2a1e18'); rect(ctx, d - 4, G - 4, 1, 4, '#2a1e18');
      rect(ctx, d + 4, G - 12, 3, 8, '#0a0a0e'); circle(ctx, d + 5, G - 14, 1, '#0a0a0e'); rect(ctx, d + 4, G - 4, 1, 4, '#0a0a0e'); rect(ctx, d + 6, G - 4, 1, 4, '#0a0a0e');
      for (let k = 0; k < 8; k += 1) {
        px(ctx, d - 3 + (clash ? k : Math.round(k * 0.3)), G - 10 - (clash ? Math.round(k * 0.6) : k), '#7ac8ff');
        px(ctx, d + 3 - (clash ? k : Math.round(k * 0.3)), G - 10 - (clash ? Math.round(k * 0.6) : k), '#ff4a4a');
      }
      if (clash) { const sx = d; const sy = G - 15; for (let k = 0; k < 4; k += 1) px(ctx, sx + Math.round(Math.random() * 6 - 3), sy + Math.round(Math.random() * 4 - 2), '#ffffff'); }
      if (st.clash > 0) st.clash -= 1;
      // Two droids pottering near the homestead.
      const walk = Math.round(Math.sin(f / 30) * 8);
      sprite(ctx, S.GOLD_DROID.rows, S.GOLD_DROID.pal, g.hut - 22 + walk, G - 14 + (f % 6 < 3 ? 0 : 0));
      const dd = S.DROID(Math.floor(f / 15) % 2);
      sprite(ctx, dd.rows, dd.pal, g.hut - 14 + walk, G - 9 + (st.beep > 0 && f % 2 ? -1 : 0));
      if (st.beep > 0) { if (f % 4 < 2) { px(ctx, g.hut - 10 + walk, G - 12, '#7ab4ff'); px(ctx, g.hut - 8 + walk, G - 13, '#7ab4ff'); } st.beep -= 1; }
    },
    eggs: [
      { label: 'תחנת קרב', rect: (g) => [g.ds[0] - 14, g.ds[1] - 14, 28, 28], hit: (st) => { st.laser = 16; return ['זה לא ירח.', 'תחנת קרב']; } },
      { label: 'דו-קרב', rect: (g) => [g.duel - 9, g.G - 22, 18, 22], hit: (st) => { st.clash = 30; return ['השתמש בכוח.', 'מאסטר זקן']; } },
      { label: 'דרואידים', rect: (g) => [g.hut - 32, g.G - 16, 26, 16], hit: (st) => { st.beep = 30; return ['ביפ-בופ-ביפ. (הוא אומר שאלה לא הדרואידים שאתה מחפש.)', 'דרואיד']; } },
    ],
  },
};
