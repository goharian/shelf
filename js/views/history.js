// History as a time machine: the posters stand one behind the other, today in front. Going back brings the older ones into focus.
// The second view shows everything at once, month by month.

import { CATEGORY_MAP } from '../data/constants.js';
import { alongside, dayKey, historyOf } from '../data/history.js';
import { largePoster, lookupPoster, posterShape } from '../data/posters.js';
import { displayTitle } from '../data/titles.js';
import { esc, prefersReducedMotion, renderInto } from '../ui/dom.js';
import { poster, hydratePosters } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { createWave } from '../ui/wave.js';
import { TINT, pixelIcon, trophyIcon } from '../pixel/theme.js';

const ui = { all: false, id: null }; // survives navigation within the session
const KEEP = 60; // posters kept in the page

const format = (day, options) => new Date(`${day}T12:00`).toLocaleDateString('he-IL', options);
const thisYear = (day) => day.slice(0, 4) === dayKey(Date.now()).slice(0, 4);
const dateOf = (day) => format(day, { day: 'numeric', month: 'long', ...(thisYear(day) ? {} : { year: 'numeric' }) });
const itemHref = (e) => `#/i/${encodeURIComponent(e.id)}`;

/** A few words on how long it took, or when it was. */
function brief(t) {
  if (t.dropped) return 'הפסקתי באמצע';
  if (t.days === null) return t.end ? dateOf(t.end) : 'עדיין פתוח';
  if (!t.end) return t.days ? `כבר ${t.days === 1 ? 'יום אחד' : `${t.days} ימים`}` : 'התחלתי היום';
  return t.days > 1 ? `${t.days} ימים` : 'ביום אחד';
}

function infoHTML(t, { behind, during }, indexOf) {
  const { entity: e, start, end, days } = t;
  const name = displayTitle(e); const cat = CATEGORY_MAP[e.category];
  const day = days === null ? end ?? start : null; // without a length, the date itself is the large number
  const large = days !== null ? [days || 1, days > 1 ? 'ימים' : 'יום'] : day ? [Number(day.slice(8)), `ב${format(day, { month: 'long' })}${thisYear(day) ? '' : ` ${day.slice(0, 4)}`}`] : null;
  const when = t.dropped ? 'התחלתי, והפסקתי באמצע'
    : !end ? (start ? `התחלתי ${days ? `ב-${dateOf(start)}` : 'היום'}, ועדיין פתוח` : 'עדיין פתוח')
      : !start ? `סיימתי ב${format(end, { weekday: 'long' })}`
        : days ? `מ-${dateOf(start)} עד ${dateOf(end)}` : `התחלתי וסיימתי ב-${dateOf(end)}`;
  const won = [
    ...(t.level ? [`<span class="tm__level">${t.level}</span>עלית לרמה ${t.level}`] : []),
    ...t.trophies.map((a) => `<img src="${trophyIcon(a.tier, true, 2)}" alt="">הגביע "${esc(a.name)}"`),
  ].slice(0, 3);
  return `<p class="tm__kind">${cat.special ? cat.label : cat.singular}</p>
    <h2 class="tm__name ${name.length > 24 ? 'tm__name--long' : ''}"><a href="${itemHref(e)}" data-focus-key="tm-name"><bdi>${esc(name)}</bdi></a></h2>
    ${large ? `<p class="tm__took"><b>${large[0]}</b><span>${large[1]}</span></p>` : ''}
    <p class="tm__when">${when}</p>
    ${during > 1 ? `<p class="tm__when tm__during">בזמן הזה סיימתי עוד ${during} כותרים</p>` : ''}
    ${e.rating ? `<div class="tm__rate" role="img" aria-label="דירוג ${e.rating} מתוך 10">${Array.from({ length: 10 }, (_, k) => `<i class="${k < e.rating ? 'on' : ''}"></i>`).join('')}<span>${e.rating} מתוך 10</span></div>` : ''}
    ${behind.length ? `<div class="tm__also"><span>ברקע</span>${behind.slice(0, 4).map((o) => `<button type="button" data-i="${indexOf(o)}" aria-label="${esc(displayTitle(o.entity))}" title="${esc(displayTitle(o.entity))}">${poster(o.entity)}</button>`).join('')}</div>` : ''}
    ${won.length ? `<ul class="tm__won">${won.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}`;
}

function allHTML({ titles, undated }) {
  const months = [];
  titles.forEach((t, i) => {
    const day = t.end ?? (t.dropped ? t.start : null);
    const key = day ? day.slice(0, 7) : 'now';
    if (months.at(-1)?.key !== key) months.push({ key, day, list: [] });
    months.at(-1).list.push([t, i]);
  });
  const note = undated ? `<p class="tm__note">${undated === 1 ? 'פריט אחד לא מופיע כאן, כי התאריך שלו לא נשמר.' : `${undated} פריטים לא מופיעים כאן, כי התאריך שלהם לא נשמר.`}</p>` : '';
  return months.map(({ day, list }) => {
    const done = list.filter(([t]) => t.end).length;
    return `<section><h2>${day ? format(day, { month: 'long', year: 'numeric' }) : 'עכשיו'}<small>${!day ? 'עדיין פתוח' : done === 1 ? 'השלמה אחת' : done ? `${done} השלמות` : ''}</small></h2>
      <div class="tm__grid">${list.map(([t, i]) => `<button type="button" data-i="${i}" data-focus-key="tm-${esc(t.entity.id)}">${poster(t.entity)}<b><bdi>${esc(displayTitle(t.entity))}</bdi></b><em>${brief(t)}</em></button>`).join('')}</div></section>`;
  }).join('') + note;
}

export function mountHistory(root, { store }) {
  root.innerHTML = `
    <div class="tm">
      <div class="tm__room" aria-hidden="true"><i></i><i></i></div>
      <header class="tm__bar"><h1>היסטוריה</h1>
        <div class="tm__seg" role="group" aria-label="תצוגה">
          <button type="button" data-action="view" data-all="">מסע בזמן</button><button type="button" data-action="view" data-all="1">הכול</button>
        </div></header>
      <div class="tm__time">
        <section class="tm__info" aria-live="polite"><div></div></section>
        <div class="tm__stage" aria-hidden="true"></div>
        <nav class="tm__dock" aria-label="מעבר בזמן">
          <button type="button" class="tm__step" data-step="-1" aria-label="חדש יותר">${icon('chevronRight', { size: 20 })}</button>
          <div class="tm__line"></div>
          <button type="button" class="tm__step" data-step="1" aria-label="ישן יותר">${icon('chevronLeft', { size: 20 })}</button>
        </nav>
      </div>
      <div class="tm__all" hidden></div>
      <div class="tm__empty" hidden><div class="empty"><h3>אין עדיין היסטוריה</h3><p>כשתתחילו או תסיימו משהו, הוא יופיע כאן עם התאריך.</p></div></div>
    </div>`;
  const $ = (name) => root.querySelector(`.tm__${name}`);
  const [box, time, stage, info, all] = [root.querySelector('.tm'), $('time'), $('stage'), $('info'), $('all')];
  const lamps = root.querySelectorAll('.tm__room i');
  const gone = new AbortController();
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { ...options, signal: gone.signal });

  let history = { titles: [], undated: 0 }; let today = '';
  const last = () => history.titles.length - 1;
  const clamp = (v) => Math.max(0, Math.min(last(), v));
  const wave = createWave($('line'), { say: brief, onJump: (i) => jump(i), onDrag: (i) => go(i) });

  // ---- Posters: the one in front is in focus, and the rest blur with their distance, as through a lens ----
  const cards = new Map(); // key → { el, url, sharp }
  const keyOf = (t) => `${t.entity.id}|${t.entity.poster ?? ''}`;
  function cardOf(i) {
    const t = history.titles[i]; const key = keyOf(t);
    if (cards.has(key)) return cards.get(key);
    const el = document.createElement('div');
    el.className = `tm__card ${posterShape(t.entity.category) === 'square' ? 'tm__card--square' : ''}`;
    el.style.setProperty('--c', TINT[t.entity.category]);
    el.innerHTML = `<div class="tm__pic"><img class="tm__ph" src="${pixelIcon(t.entity.category, 8)}" alt=""></div>`;
    const card = { el, pic: el.firstChild, url: null, sharp: false };
    cards.set(key, card);
    stage.append(el);
    lookupPoster(t.entity).then((url) => { if (url) picture(card, url); });
    return card;
  }
  function picture(card, url) {
    const img = new Image();
    img.alt = ''; img.referrerPolicy = 'no-referrer'; img.decoding = 'async'; img.src = url;
    img.decode().then(() => {
      card.pic.querySelector('.tm__img')?.remove();
      img.className = `tm__img ${img.naturalWidth > img.naturalHeight * 1.1 ? 'is-wide' : ''}`;
      card.pic.append(img);
      if (!card.url) { card.url = url; if (history.titles[shown] && cards.get(keyOf(history.titles[shown])) === card) light(card); }
      if (!trip) sharpen(); // a small picture that arrived late
    }, () => { /* the drawing stays */ });
  }
  /** At rest, the ones in front get the large copy. */
  function sharpen() {
    for (const i of [shown, shown + 1, shown - 1, shown + 2]) {
      const card = history.titles[i] && cards.get(keyOf(history.titles[i]));
      if (!card?.url || card.sharp) continue;
      card.sharp = true;
      const big = largePoster(card.url);
      if (big) picture(card, big);
    }
  }
  const blurAt = (d) => (d < 0 ? 16 * Math.min(1, -d) : 1.4 * d ** 1.35);

  let at = 0; let goal = 0; let shown = -1; let raf = 0; let before = 0; let trip = null;
  function draw() {
    const u = box.clientHeight / 800; const side = Math.min(1, box.clientWidth / 1300);
    const seen = new Set();
    for (let i = Math.max(0, Math.ceil(at - 1.1)); i <= Math.min(last(), Math.floor(at + 6.8)); i += 1) {
      const d = i - at; const far = Math.abs(d); const { el, pic } = cardOf(i); seen.add(el);
      const blur = far < 0.01 ? 0 : Math.round(blurAt(d) * u * 4) / 4;
      pic.style.filter = blur ? `blur(${blur}px) brightness(${1 - Math.max(0, d) * 0.06})` : 'none';
      pic.style.transform = blur ? `scale(${1 + blur / 110})` : 'none'; // no dark rim where the blur meets the edge
      el.classList.toggle('is-front', far < 0.4);
      el.style.visibility = 'visible';
      el.style.zIndex = 100 - Math.round(d * 10);
      el.style.opacity = d < 0 ? Math.max(0, 1 + d * 1.15) : Math.max(0, Math.min(1, 1 - (d - 3) / 3.6));
      el.style.transform = d < 0 ? `translate3d(${-d * 260 * side}px, ${-d * 60 * u}px, ${-d * 420}px)` : `translate3d(${-d * 205 * side}px, ${-d * 34 * u}px, ${-d * 230}px)`;
    }
    for (const [key, { el }] of cards) {
      if (seen.has(el)) continue;
      el.style.visibility = 'hidden';
      if (!trip && cards.size > KEEP) { el.remove(); cards.delete(key); }
    }
  }

  // ---- Moving ----
  /** A far jump leafs through what is on the way: slow at first, quick in the middle, slow again at the end. */
  function jump(i) {
    i = clamp(i);
    const from = Math.round(at); const n = Math.abs(i - from); const way = Math.sign(i - from);
    if (n < 2 || prefersReducedMotion()) { go(i); return; }
    let path = Array.from({ length: n }, (_, k) => from + way * (k + 1));
    if (n > 44) path = [...path.slice(0, 14), ...path.slice(-30)]; // years away: the middle goes by at once
    const pace = path.map((_, k) => 1 + 1.6 * Math.exp(-k / 1.4) + 2.6 * Math.exp(-(path.length - 1 - k) / 1.7));
    const sum = pace.reduce((a, b) => a + b, 0); const length = Math.min(3000, 95 * sum);
    let t = 0;
    trip = { path: [at, ...path], stops: pace.map((p) => (t += (p / sum) * length)), start: performance.now() };
    goal = i;
    for (const k of path) { cardOf(k); wave.ready(k); }
    wake();
  }
  function leaf(now) {
    const { path, stops, start } = trip; const t = now - start;
    const k = stops.findIndex((end) => t < end);
    if (k < 0) { trip = null; return goal; }
    const begin = k ? stops[k - 1] : 0; const p = Math.max(0, (t - begin) / (stops[k] - begin));
    return path[k] + (path[k + 1] - path[k]) * (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2); // each one settles for a moment
  }
  function go(i) { trip = null; goal = clamp(i); wake(); }
  function frame(now) {
    raf = 0;
    const dt = now - before; before = now; // by the clock, so that a slow screen moves just as fast
    if (trip) at = leaf(now);
    else at = prefersReducedMotion() || Math.abs(goal - at) < 0.002 ? goal : at + (goal - at) * (1 - Math.exp(-dt / 105));
    draw();
    const i = Math.round(at);
    if (i !== shown) show(i);
    if (trip || at !== goal) wake(); else sharpen();
  }
  function wake() {
    if (raf || ui.all || last() < 0) return;
    if (at === goal || !before) before = performance.now() - 16;
    raf = requestAnimationFrame(frame);
  }

  // ---- What the poster in front says, and its light ----
  let swap = 0; let lamp = 0;
  function light(card) {
    lamp = 1 - lamp;
    lamps[lamp].style.backgroundImage = card.url ? `url(${JSON.stringify(card.url)})` : 'none';
    lamps[lamp].style.backgroundColor = card.url ? 'transparent' : `color-mix(in srgb, ${getComputedStyle(card.el).getPropertyValue('--c')} 38%, #000)`;
    lamps[lamp].classList.add('is-on'); lamps[1 - lamp].classList.remove('is-on');
  }
  function show(i, { now = false } = {}) {
    const first = shown < 0; shown = i;
    const t = history.titles[i]; ui.id = t.entity.id;
    const beside = alongside(history.titles, t, today);
    wave.mark(i, beside.behind);
    $('step[data-step="-1"]').disabled = i === 0; $('step[data-step="1"]').disabled = i === last();
    clearTimeout(swap);
    const put = () => {
      renderInto(info.firstElementChild, infoHTML(t, beside, (o) => history.titles.indexOf(o)));
      hydratePosters(info);
      info.classList.remove('is-out');
      light(cardOf(i));
    };
    if (first || now || prefersReducedMotion()) put(); else { info.classList.add('is-out'); swap = setTimeout(put, 130); }
  }

  let turning = false; let from = 0; let rest = 0;
  on(time, 'wheel', (e) => {
    // Past the oldest one the page itself scrolls, down to its footer and back.
    if (e.ctrlKey || window.scrollY > 0 || (!turning && goal === last() && e.deltaY > 0)) return;
    e.preventDefault();
    if (!turning) { turning = true; from = Math.round(goal); }
    go(goal + Math.max(-0.7, Math.min(0.7, (e.deltaY * (e.deltaMode ? 33 : 1)) / 260)));
    clearTimeout(rest);
    rest = setTimeout(() => { turning = false; const moved = goal - from; go(Math.abs(moved) < 0.12 ? from : moved > 0 ? Math.ceil(goal - 0.12) : Math.floor(goal + 0.12)); }, 130);
  }, { passive: false });

  let grip = null;
  on(stage, 'pointerdown', (e) => { if (e.button) return; grip = { x: e.clientX, y: e.clientY, goal, moved: false }; stage.setPointerCapture(e.pointerId); });
  on(stage, 'pointermove', (e) => {
    if (!grip) return;
    const [dx, dy] = [e.clientX - grip.x, grip.y - e.clientY]; // up, or toward today's side: into the past
    grip.moved ||= Math.hypot(dx, dy) >= 6;
    if (grip.moved) go(grip.goal + (Math.abs(dx) > Math.abs(dy) ? dx : dy) / 130);
  });
  on(stage, 'pointercancel', () => { grip = null; go(Math.round(goal)); });
  on(stage, 'pointerup', (e) => {
    if (!grip) return;
    const { moved } = grip; grip = null;
    if (moved) { go(Math.round(goal)); return; }
    const el = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest('.tm__card')).find(Boolean);
    const i = history.titles.findIndex((t) => cards.get(keyOf(t))?.el === el);
    if (!el || i < 0) return;
    if (i === shown && !trip) location.hash = itemHref(history.titles[i].entity); else jump(i);
  });
  on(document, 'keydown', (e) => {
    if (ui.all || last() < 0 || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || document.querySelector('dialog[open]')) return;
    if (e.target !== document.body && !root.contains(e.target)) return;
    const step = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key];
    if (step) go(Math.round(goal) + step); else if (e.key === 'Home') jump(0); else if (e.key === 'End') jump(last()); else return;
    e.preventDefault();
  });
  on(root, 'click', (e) => {
    const b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.action === 'view') turn(Boolean(b.dataset.all));
    else if (b.dataset.step) go(Math.round(goal) + Number(b.dataset.step));
    else if (b.dataset.i && all.contains(b)) turn(false, Number(b.dataset.i));
    else if (b.dataset.i) jump(Number(b.dataset.i));
  });

  // ---- The two views. The poster itself moves from one to the other ----
  function dress() {
    const none = last() < 0;
    $('empty').hidden = !none; time.hidden = none || ui.all; all.hidden = none || !ui.all; $('seg').hidden = none;
    root.classList.toggle('view--time', !none && !ui.all);
    root.querySelectorAll('[data-action="view"]').forEach((b) => b.setAttribute('aria-pressed', String(Boolean(b.dataset.all) === ui.all)));
  }
  function place(i) { trip = null; at = goal = clamp(i); draw(); show(at, { now: true }); sharpen(); wave.lay(); }
  function turn(toAll, i = Math.round(goal)) {
    if (toAll === ui.all || last() < 0) return;
    const tile = () => all.querySelector(`[data-i="${i}"] .poster`);
    const old = toAll ? cardOf(i).el : tile();
    let next = null;
    const change = () => {
      ui.all = toAll;
      if (toAll) { renderInto(all, allHTML(history)); dress(); hydratePosters(all); next = tile(); next.scrollIntoView({ block: 'center' }); }
      else { dress(); window.scrollTo(0, 0); place(i); next = cardOf(i).el; }
      old.style.viewTransitionName = ''; next.style.viewTransitionName = 'tm-poster';
    };
    if (!document.startViewTransition || prefersReducedMotion()) { change(); next.style.viewTransitionName = ''; return; }
    old.style.viewTransitionName = 'tm-poster';
    document.startViewTransition(change).finished.finally(() => { if (next) next.style.viewTransitionName = ''; });
  }

  function update(state) {
    today = dayKey(Date.now());
    history = historyOf(state, today);
    const i = Math.max(0, history.titles.findIndex((t) => t.entity.id === ui.id));
    dress();
    if (last() < 0) { shown = -1; return; }
    wave.set(history.titles, today, i);
    if (ui.all) { renderInto(all, allHTML(history)); hydratePosters(all); at = goal = i; shown = i; } else place(i);
  }
  const size = new ResizeObserver(() => { wave.lay(); wake(); });
  size.observe(box);
  update(store.getState());

  return {
    update,
    destroy() {
      gone.abort(); size.disconnect(); cancelAnimationFrame(raf); clearTimeout(swap); clearTimeout(rest);
      root.classList.remove('view--time');
    },
  };
}
