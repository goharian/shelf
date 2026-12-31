// The line of time under the history page: a wave of how much was open on each day, with the poster in front riding on it.
// Right is today, left is the past.

import { displayTitle } from '../data/titles.js';
import { dayBefore, daysBetween, lastDay } from '../data/history.js';
import { esc } from './dom.js';
import { poster, hydratePosters } from './components.js';

const EDGE = 34; // from the right side to today
const BAR = 6;
const MIDDLE = 34;
const SPAN = 200; // days on a wide screen; the rest is reached by moving
const SPAN_NARROW = 95;
const monthName = (day) => new Date(`${day}T12:00`).toLocaleDateString('he-IL', { month: 'long' });

/** `say(title)`: the few words beside the name. `onJump(i)`: a press. `onDrag(i)`: moved while pressed. */
export function createWave(root, { say, onJump, onDrag }) {
  root.innerHTML = `<div class="wave" role="slider" tabindex="0" aria-label="ציר הזמן" aria-valuemin="0"><div class="wave__track"></div></div>
    <div class="wave__tip" aria-hidden="true"></div>`;
  const line = root.firstElementChild;
  const track = line.firstElementChild;
  const tip = root.lastElementChild;
  let titles = []; let today = ''; let shown = 0;
  let perDay = 4; let width = 0; let wide = 0; let shift = 0; let held = false; let aim = -1;
  let xs = []; let dots = []; let bars = []; let around = []; let inside = null;
  const x = (day) => EDGE + daysBetween(day, today) * perDay;

  function lay() {
    const w = line.clientWidth;
    if (!w || !titles.length) return;
    width = w; // kept: asking for it on every step would lay the page out again
    perDay = w / (w < 500 ? SPAN_NARROW : SPAN);
    const ends = titles.map((t) => lastDay(t, today));
    const starts = titles.map((t, i) => t.start ?? ends[i]);
    wide = Math.max(w, x(starts.reduce((a, b) => (b < a ? b : a))) + 40);
    xs = ends.map(x);
    bars = [];
    for (let at = EDGE; at < wide - 20; at += BAR) {
      const [near, far] = [Math.round((at - EDGE) / perDay), Math.max(0, Math.round((at + BAR - EDGE) / perDay) - 1)];
      const bar = { to: dayBefore(today, near), from: dayBefore(today, Math.max(near, far)), at };
      bar.n = titles.reduce((n, t, i) => n + (starts[i] <= bar.to && ends[i] >= bar.from), 0);
      bars.push(bar);
    }
    const months = [];
    for (let first = `${today.slice(0, 7)}-01`, next = null; ; next = first, first = `${dayBefore(first, 1).slice(0, 7)}-01`) {
      const [a, b] = [next ? x(next) : EDGE, Math.min(wide - 26, x(first))];
      if (next && b - a < 44) break;
      months.push(`<span class="wave__month" style="right:${(a + b) / 2}px">${monthName(first)}${first.slice(5, 7) === '01' ? ` ${first.slice(0, 4)}` : ''}</span>`);
    }
    // One shape for all the bars, twice: faint, and white where the title in front was open. A thousand separate bars could not move smoothly.
    const shape = bars.map((b) => { const half = Math.min(5, b.n) * 5.5; return `M${wide - b.at} ${MIDDLE - half}v${half * 2 || 0.01}`; }).join('');
    const svg = (cls) => `<svg class="wave__bars ${cls}" width="${wide}" height="${MIDDLE * 2}" aria-hidden="true"><path d="${shape}"/></svg>`;
    track.innerHTML = svg('') + svg('wave__bars--in')
      + titles.map((t, i) => `<span class="wave__it ${t.end || t.dropped ? '' : 'is-open'}" style="right:${xs[i] - 21}px"></span>`).join('') + months.join('');
    inside = track.querySelector('.wave__bars--in');
    dots = [...track.querySelectorAll('.wave__it')];
    mark(shown);
  }
  /** The small poster of a title is made the first time it is needed. */
  function ready(i) {
    if (!dots[i] || dots[i].firstChild) return;
    dots[i].innerHTML = poster(titles[i].entity);
    hydratePosters(dots[i]);
  }
  function mark(i, behind = around) {
    shown = i; around = behind;
    if (!dots.length) return;
    ready(i);
    const t = titles[i]; const last = lastDay(t, today); const start = t.start ?? last;
    dots.forEach((el, k) => {
      el.classList.toggle('is-on', k === i);
      el.classList.toggle('is-behind', behind.includes(titles[k]));
    });
    const lit = bars.filter((b) => start <= b.to && last >= b.from);
    inside.style.clipPath = lit.length ? `inset(0 ${lit[0].at - 3}px 0 ${wide - lit.at(-1).at - 3}px)` : 'inset(0 0 0 100%)';
    line.setAttribute('aria-valuemax', titles.length - 1);
    line.setAttribute('aria-valuenow', i);
    line.setAttribute('aria-valuetext', `${displayTitle(t.entity)}, ${say(t)}`);
    follow();
  }
  function follow() {
    if (held) return;
    shift = Math.max(0, Math.min(wide - width, xs[shown] - width / 2));
    track.style.transform = `translateX(${shift}px)`;
  }

  const nearest = (e) => {
    const at = line.getBoundingClientRect().right - e.clientX + shift;
    return xs.reduce((best, v, i) => (Math.abs(v - at) < Math.abs(xs[best] - at) ? i : best), 0);
  };
  function point(i, e) {
    dots.forEach((el, k) => el.classList.toggle('is-near', k === i));
    tip.classList.toggle('is-on', i >= 0);
    if (i < 0) return;
    ready(i);
    tip.innerHTML = `<bdi>${esc(displayTitle(titles[i].entity))}</bdi> · ${say(titles[i])}`;
    const box = tip.offsetParent.getBoundingClientRect();
    tip.style.transform = `translateX(${Math.max(0, Math.min(box.width - tip.offsetWidth, e.clientX - box.left - tip.offsetWidth / 2))}px)`;
  }
  line.addEventListener('pointerdown', (e) => {
    if (e.button || !dots.length) return;
    held = true; line.setPointerCapture(e.pointerId);
    aim = nearest(e); point(aim, e); onJump(aim);
  });
  line.addEventListener('pointermove', (e) => {
    if (!dots.length) return;
    const i = nearest(e); point(i, e);
    if (held && i !== aim) { aim = i; onDrag(i); }
  });
  for (const type of ['pointerup', 'pointercancel']) line.addEventListener(type, (e) => { held = false; if (e.pointerType !== 'mouse') point(-1); if (dots.length) follow(); });
  line.addEventListener('pointerleave', () => { if (!held) point(-1); });

  return { lay, mark, ready, set(list, day, i) { titles = list; today = day; shown = i; dots = []; lay(); } };
}
