// Banner of the "coming soon" page: a spaceport at night. The departures board lists real upcoming titles,
// and every now and then a rocket leaves the pad.

import { makeRng, rect, px, circle, text, textWidth } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge } from './art.js';

const ROWS = 5;
const GLYPHS = 'ABCDEFGHIKLMNOPRSTUVWY0123456789';
const TYPE_COLOR = { movies: '#e0727a', tv: '#74a7e6', games: '#b39af0' };

function rocket(ctx, x, y, f, fire) {
  rect(ctx, x - 1, y - 30, 2, 3, '#e0525b'); rect(ctx, x - 2, y - 27, 4, 3, '#e0525b');
  rect(ctx, x - 3, y - 24, 6, 18, '#d8dde6'); rect(ctx, x + 1, y - 24, 2, 18, '#9aa5b4');
  rect(ctx, x - 1, y - 20, 2, 2, '#4fc8b5'); rect(ctx, x - 3, y - 13, 6, 1, '#f2a541');
  rect(ctx, x - 6, y - 10, 3, 8, '#e0525b'); rect(ctx, x + 3, y - 10, 3, 8, '#a83c4c'); rect(ctx, x - 2, y - 6, 4, 3, '#4a4163');
  if (!fire) return;
  for (let k = 0; k < 12 + (f % 3) * 2; k += 1) rect(ctx, x - 2 + (k > 6 ? 1 : 0), y - 3 + k, k > 6 ? 2 : 4, 1, k < 4 ? '#fff1b0' : k < 8 ? '#ffad42' : '#f2603a');
}

/** `getRows()` returns [{ title, date, type }] in Latin letters. */
export function createPort(getRows) {
  return {
    place: 'נמל החלל · לוח המראות',
    bg(ctx, W, H, g) {
      const G = (g.G = H - 12);
      skyZones(ctx, W, G + 1, [{ at: 0, stops: [[0, '#0a0a1c'], [0.55, '#1c1a44'], [0.85, '#4a2f66'], [1, '#8a4a6a']] }]);
      stars(ctx, 0, W, Math.round(G * 0.7), 17, Math.round(W * 0.35));
      const m = fr(W, 0.1); circle(ctx, m, 18, 9, '#c9a8d8'); circle(ctx, m - 3, 16, 2, '#a886ba'); circle(ctx, m + 3, 21, 1, '#a886ba');
      ridge(ctx, 0, W, G - 8, 4, 0.05, 2, '#241c3e', G + 1);
      groundZones(ctx, W, G, H, [{ at: 0, top: '#5a5270', body: '#1c1830', speck: '#2c2644' }]);
      for (let x = 4; x < W; x += 12) rect(ctx, x, G + 4, 6, 1, '#f2c14e');
      // The board.
      g.bw = Math.min(156, Math.max(104, Math.round(W * 0.5)));
      g.bx = Math.round(fr(W, 0.43) - g.bw / 2); g.by = 12;
      const h = 17 + ROWS * 9;
      rect(ctx, g.bx + 10, g.by + h, 3, G - g.by - h, '#3a3450'); rect(ctx, g.bx + g.bw - 13, g.by + h, 3, G - g.by - h, '#3a3450');
      rect(ctx, g.bx - 2, g.by - 2, g.bw + 4, h + 4, '#5a5270'); rect(ctx, g.bx, g.by, g.bw, h, '#0b0a12');
      rect(ctx, g.bx, g.by, g.bw, 9, '#f2a541'); text(ctx, 'DEPARTURES', g.bx + 4, g.by + 2, '#2a1808');
      g.chars = Math.floor((g.bw - 40) / 4);
      // The launch pad.
      g.pad = fr(W, 0.85);
      rect(ctx, g.pad - 14, G - 3, 28, 3, '#7a7290'); rect(ctx, g.pad + 9, G - 38, 3, 35, '#5a5270');
      for (let y = G - 36; y < G - 4; y += 5) { rect(ctx, g.pad + 9, y, 3, 1, '#8a82a4'); }
      rect(ctx, g.pad + 5, G - 28, 5, 1, '#8a82a4');
      // The control tower.
      g.tw = fr(W, 0.08);
      rect(ctx, g.tw - 3, G - 24, 6, 24, '#3a3450'); rect(ctx, g.tw - 8, G - 34, 16, 10, '#5a5270'); rect(ctx, g.tw - 7, G - 32, 14, 5, '#ffe08a');
      rect(ctx, g.tw - 1, G - 32, 1, 5, '#5a5270'); rect(ctx, g.tw + 3, G - 32, 1, 5, '#5a5270'); rect(ctx, g.tw, G - 39, 1, 5, '#8a82a4');
    },
    fx(ctx, W, H, f, g, st) {
      const { G } = g;
      const list = getRows();
      const flip = Math.floor(f / 40) % ROWS;
      const rng = makeRng(f + 1);
      for (let i = 0; i < ROWS; i += 1) {
        const y = g.by + 13 + i * 9;
        const row = list[i];
        const c = row ? TYPE_COLOR[row.type] : '#3a3450';
        rect(ctx, g.bx + 4, y + 1, 3, 3, c);
        let t = row ? row.title.slice(0, g.chars) : '-'.repeat(Math.min(12, g.chars));
        if ((flip === i && f % 40 < 5) || st.flip > 0) t = [...t].map((ch) => (ch === ' ' ? ' ' : GLYPHS[Math.floor(rng() * GLYPHS.length)])).join('');
        text(ctx, t, g.bx + 10, y, row ? '#f3ecdc' : '#4a4163');
        if (row) text(ctx, row.date, g.bx + g.bw - 3 - textWidth(row.date), y, '#f2c14e');
      }
      if (st.flip > 0) st.flip -= 1;
      if (f % 16 < 8) rect(ctx, g.tw, G - 40, 1, 1, '#ff5a5a');
      // The rocket waits, counts down and leaves; a new one rolls in from below the pad.
      if (st.go) { st.t0 = f; st.go = false; }
      const p = st.t0 !== undefined && f - st.t0 < 70 ? f - st.t0 : f % 260 > 189 && st.t0 === undefined ? (f % 260) - 190 : -1;
      if (st.t0 !== undefined && f - st.t0 >= 70) st.t0 = undefined;
      const up = p < 12 ? 0 : ((p - 12) ** 2) / 14;
      if (G - 3 - up > -20) rocket(ctx, g.pad, Math.round(G - 3 - up), f, p >= 4);
      if (p >= 4 && p < 40) for (let i = 0; i < 9; i += 1) { const s = (i * 7 + f * 2) % 18; circle(ctx, g.pad + (i % 2 ? 1 : -1) * (4 + s), G - 2 - (i % 3), 2, i % 3 ? '#b4aac6' : '#8a8296'); }
      for (let i = 0; i < 2; i += 1) { // small shuttles crossing
        const x = Math.round(((f * (0.6 + i * 0.3) + i * 90) % (W + 30)) - 15);
        rect(ctx, x, 6 + i * 3, 4, 1, '#d8dde6'); px(ctx, x - 1, 6 + i * 3, f % 2 ? '#4fc8b5' : '#2a7a70');
      }
    },
    eggs: [
      { label: 'לוח ההמראות', rect: (g) => [g.bx, g.by, g.bw, 62], hit: (st, g, { chiptune }) => { st.flip = 12; chiptune?.(); return ['כל הטיסות בזמן. בינתיים.', 'כרוז הנמל']; } },
      { label: 'רקטה', rect: (g) => [g.pad - 10, g.G - 36, 22, 36], hit: (st) => { st.go = true; return ['3... 2... 1... יש המראה!', 'מגדל הפיקוח']; } },
      { label: 'מגדל פיקוח', rect: (g) => [g.tw - 8, g.G - 40, 16, 40], hit: () => ['כאן המגדל. תאריכי יציאה עלולים להשתנות בלי הודעה מוקדמת.', 'מגדל הפיקוח'] },
    ],
  };
}
