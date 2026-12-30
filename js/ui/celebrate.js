// Celebrations: a full-screen "LEVEL UP!" moment and "achievement unlocked" banners.
// Shown one at a time from a small queue so several unlocks don't pile on top of each other.

import { TIERS } from '../data/achievements.js';
import { esc } from './dom.js';
import { holdToasts } from './toast.js';
import { fanfare, jingle } from './dialogue.js';
import { setup, animate, reducedMotion } from '../pixel/pixel.js';
import { trophyIcon } from '../pixel/theme.js';

const queue = [];
let busy = false;

function run() {
  if (busy || !queue.length) return;
  busy = true;
  queue.shift()().then(() => { busy = false; run(); });
}
const enqueue = (task) => { queue.push(task); run(); };

/** Full-screen level-up moment. */
export function levelUp(level, completed) {
  enqueue(() => new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'levelup';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-label', `עלית לרמה ${level}`);
    el.innerHTML = `
      <canvas class="levelup__rays" aria-hidden="true"></canvas>
      <div class="levelup__box">
        <p class="levelup__kicker">LEVEL UP!</p>
        <p class="levelup__lv"><span class="num">LV ${level - 1}</span><span class="levelup__arrow" aria-hidden="true">◀</span><b class="num">LV ${level}</b></p>
        <p class="levelup__sub"><b class="num">${completed}</b> השלמות. העולם שם לב.</p>
        <button type="button" class="px-btn px-btn--primary">המשך להרפתקה</button>
      </div>`;
    document.body.appendChild(el);
    const letToastsGo = holdToasts(); // "undo" is under this

    const cv = el.querySelector('canvas');
    const W = 192; const H = 108;
    const ctx = setup(cv, W, H, 1);
    cv.style.width = '100%'; cv.style.height = '100%';
    const sparks = Array.from({ length: 26 }, () => [Math.random() * W, Math.random() * H, Math.random() * 30]);
    const stop = animate((f) => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2; const cy = H / 2;
      for (let i = 0; i < 18; i += 1) {
        const a = (i / 18) * Math.PI * 2 + f * 0.04;
        ctx.fillStyle = i % 2 ? 'rgba(242,193,78,0.22)' : 'rgba(242,165,65,0.10)';
        for (let r = 12; r < 140; r += 1) {
          const w = Math.max(1, Math.round(r * 0.1));
          ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.75), w, 1);
        }
      }
      for (const s of sparks) {
        if ((f + s[2]) % 20 < 3) {
          ctx.fillStyle = '#fff1b0';
          ctx.fillRect(Math.round(s[0]), Math.round(s[1]), 1, 1);
        }
      }
    });

    fanfare();
    const btn = el.querySelector('button');
    btn.focus();
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      stop();
      el.classList.add('is-out');
      document.removeEventListener('keydown', onKey, true);
      setTimeout(() => { el.remove(); letToastsGo(); resolve(); }, reducedMotion() ? 0 : 220);
    };
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    el.addEventListener('click', close);
    setTimeout(close, 5200);
  }));
}

/** "Achievement unlocked" banner sliding in at the top. */
export function achievementUnlocked(a) {
  enqueue(() => new Promise((resolve) => {
    const el = document.createElement('a');
    el.className = 'achpop';
    el.href = '#/trophies';
    el.setAttribute('role', 'status');
    el.style.setProperty('--tier', TIERS[a.tier].color);
    el.innerHTML = `
      <img src="${trophyIcon(a.tier, true, 3)}" alt="" width="36" height="36">
      <span class="achpop__text">
        <span class="achpop__kicker">הישג נפתח · ${TIERS[a.tier].label}</span>
        <b class="achpop__name">${esc(a.name)}</b>
        <span class="achpop__desc">${esc(a.desc)}</span>
      </span>
      <span class="achpop__pts num" dir="ltr">+${TIERS[a.tier].points}</span>`;
    document.body.appendChild(el);
    jingle();
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      el.classList.add('is-out');
      setTimeout(() => { el.remove(); resolve(); }, 250);
    };
    el.addEventListener('click', close);
    setTimeout(close, 3600);
  }));
}
