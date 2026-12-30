// "מה עכשיו?" — a pixel slot machine that draws the next thing to start from what's waiting.
// Higher priority = more tickets in the draw. For Star Wars only the next unwatched title in release
// order is a candidate (the order matters there).

import { displayTitle } from '../data/titles.js';
import { CATEGORIES, CATEGORY_MAP, PRIORITY_MAP } from '../data/constants.js';
import { listItems, sortSwByRelease } from '../data/selectors.js';
import { isWorldOn } from '../data/franchises.js';
import { openDialog } from './dialogs.js';
import { seasonCount, seasonsText } from '../data/episodes.js';
import { esc, quoted } from './dom.js';
import { icon } from './icons.js';
import { poster, hydratePosters } from './components.js';
import { toast } from './toast.js';
import { blip, ding } from './dialogue.js';
import { reducedMotion } from '../pixel/pixel.js';
import { pixelIcon, diceIcon, TINT } from '../pixel/theme.js';

const WAITING = new Set(['planned', 'to_watch', 'considering']);
const WEIGHT = { high: 3, medium: 2, low: 1 };
const CELL = 64;

export function candidates(state, scope = 'all') {
  const items = listItems(state)
    .filter((i) => WAITING.has(i.status) && (scope === 'all' || i.category === scope))
    .map((i) => ({ ...i, kind: 'item', weight: (WEIGHT[i.priority] ?? 1) * (i.status === 'considering' ? 0.5 : 1) }));
  const sw = [];
  if ((scope === 'all' || scope === 'starwars') && isWorldOn(state, 'starwars') && !state.starWars.some((t) => t.status === 'watching')) {
    const next = sortSwByRelease(state.starWars).find((t) => t.status === 'unwatched');
    if (next) sw.push({ ...next, category: 'starwars', kind: 'sw', weight: 2 });
  }
  return [...items, ...sw];
}

function draw(list) {
  const total = list.reduce((n, x) => n + x.weight, 0);
  let r = Math.random() * total;
  for (const x of list) { r -= x.weight; if (r <= 0) return x; }
  return list[list.length - 1];
}

const cell = (x, seasons) => `
  <div class="reel__cell" style="--tint:${TINT[x.category]}">
    ${poster(x)}
    <span class="reel__text"><span class="reel__title"><bdi>${esc(displayTitle(x))}</bdi></span>
      <span class="reel__cat"><img src="${pixelIcon(x.category, 1)}" alt="" width="9" height="9"> ${CATEGORY_MAP[x.category].label}${seasons(x) ? ` · ${seasons(x)}` : ''}</span></span>
  </div>`;

/**
 * Open the picker. `scope` is 'all' or a category id.
 * `onOpen(category, id)` opens the picked entity for editing.
 */
export function openPicker({ store, scope = 'all', onOpen }) {
  const state = store.getState();
  const seasons = (x) => seasonsText(seasonCount(x, state.media));
  const scopes = [{ id: 'all', label: 'הפתע אותי' }, ...CATEGORIES.map((c) => ({ id: c.id, label: c.label }))]
    .map((s) => ({ ...s, n: candidates(state, s.id).length }))
    .filter((s) => s.id === 'all' || s.n);
  if (!scopes.some((s) => s.id === scope)) scope = 'all';

  const html = `
    <div class="modal__card picker">
      <header class="modal__head">
        <div><h2 class="modal__title">מה עכשיו?</h2><p class="modal__sub">נותנים לגורל לבחור את ההרפתקה הבאה. עדיפות גבוהה מקבלת יותר כרטיסים.</p></div>
        <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button>
      </header>
      <div class="modal__body">
        <div class="chips picker__scopes" role="group" aria-label="מאיפה להגריל">
          ${scopes.map((s) => `<button type="button" class="chip ${s.id === scope ? 'is-on' : ''}" data-scope="${s.id}" aria-pressed="${s.id === scope}">${s.id === 'all' ? '' : `<img src="${pixelIcon(s.id, 1)}" alt="" width="9" height="9">`}${s.label} <span class="num">${s.n}</span></button>`).join('')}
        </div>
        <div class="slotm">
          <div class="slotm__lights" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
          <div class="slotm__window">
            <div class="reel" data-ref="reel"></div>
            <span class="slotm__line" aria-hidden="true"></span>
          </div>
          <div class="slotm__lights slotm__lights--b" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
        </div>
        <p class="picker__result" data-ref="result" aria-live="polite"></p>
      </div>
      <footer class="modal__foot">
        <button type="button" class="btn" data-pick="spin"><img src="${diceIcon(2)}" alt="" width="18" height="18"><span>מגרילים!</span></button>
        <span class="spacer"></span>
        <button type="button" class="btn btn--ghost" data-pick="open" disabled>פתיחה</button>
        <button type="button" class="btn btn--primary" data-pick="start" disabled>יאללה, מתחילים</button>
      </footer>
    </div>`;

  let picked = null;
  let spinning = false;
  let after = null;

  const done = openDialog(html, {
    onReady(dialog) {
      const reel = dialog.querySelector('[data-ref="reel"]');
      const result = dialog.querySelector('[data-ref="result"]');
      const btn = (k) => dialog.querySelector(`[data-pick="${k}"]`);
      const close = () => dialog.querySelector('[data-dialog="close"]').click();

      function idle() {
        const list = candidates(store.getState(), scope);
        reel.style.transition = 'none';
        reel.style.transform = `translateY(${-CELL * 0}px)`;
        reel.innerHTML = list.length ? list.slice(0, 3).map((x) => cell(x, seasons)).join('') : '<div class="reel__cell reel__cell--empty">אין כאן מה להגריל. הכול הושלם או בתהליך.</div>';
        hydratePosters(reel);
        btn('spin').disabled = !list.length;
      }

      function spin() {
        const list = candidates(store.getState(), scope);
        if (!list.length || spinning) return;
        spinning = true;
        picked = draw(list);
        const N = 26;
        const strip = Array.from({ length: N }, (_, i) => (i === N - 2 ? picked : list[Math.floor(Math.random() * list.length)]));
        reel.style.transition = 'none';
        reel.style.transform = 'translateY(0)';
        reel.innerHTML = strip.map((x) => cell(x, seasons)).join('');
        hydratePosters(reel);
        result.textContent = '';
        ['open', 'start', 'spin'].forEach((k) => { btn(k).disabled = true; });
        dialog.classList.add('is-spinning');
        const target = -CELL * (N - 3);
        const dur = reducedMotion() ? 0 : 2300;
        void reel.offsetHeight;
        reel.style.transition = `transform ${dur}ms cubic-bezier(.12,.75,.18,1)`;
        reel.style.transform = `translateY(${target}px)`;
        // Tick each time a cell passes the line.
        let last = 0;
        const t0 = performance.now();
        const tick = () => {
          if (!dialog.open) return;
          const m = new DOMMatrixReadOnly(getComputedStyle(reel).transform);
          const passed = Math.floor(-m.m42 / CELL);
          if (passed !== last) { last = passed; blip(); }
          if (performance.now() - t0 < dur) requestAnimationFrame(tick);
        };
        if (dur) requestAnimationFrame(tick);
        setTimeout(() => {
          spinning = false;
          dialog.classList.remove('is-spinning');
          reel.children[N - 2]?.classList.add('is-picked');
          ding();
          const p = PRIORITY_MAP[picked.priority];
          result.innerHTML = `הגורל בחר: <b><bdi>${esc(displayTitle(picked))}</bdi></b> · ${CATEGORY_MAP[picked.category].label}${picked.kind === 'item' && p ? ` · עדיפות ${p.label}` : ''}`;
          ['open', 'start', 'spin'].forEach((k) => { btn(k).disabled = false; });
          btn('spin').querySelector('span').textContent = 'עוד סיבוב';
          btn('start').focus();
        }, dur + 60);
      }

      dialog.addEventListener('click', (e) => {
        const sc = e.target.closest('[data-scope]');
        if (sc && !spinning) {
          scope = sc.dataset.scope;
          dialog.querySelectorAll('[data-scope]').forEach((b) => { b.classList.toggle('is-on', b === sc); b.setAttribute('aria-pressed', String(b === sc)); });
          picked = null;
          result.textContent = '';
          btn('open').disabled = true; btn('start').disabled = true;
          btn('spin').querySelector('span').textContent = 'מגרילים!';
          idle();
          return;
        }
        const b = e.target.closest('[data-pick]');
        if (!b || b.disabled) return;
        if (b.dataset.pick === 'spin') spin();
        else if (b.dataset.pick === 'open' && picked) { after = () => onOpen?.(picked.category, picked.id); close(); }
        else if (b.dataset.pick === 'start' && picked) { after = () => start(store, picked); close(); }
      });

      idle();
      btn('spin').focus();
    },
  });
  return done.then(() => { after?.(); });
}

function start(store, x) {
  if (x.kind === 'sw') {
    store.toggleSwWatching(x.id);
    toast(`יצאת להרפתקה: ${quoted(displayTitle(x))}`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.toggleSwWatching(x.id) });
    return;
  }
  store.updateItem(x.id, { status: 'in_progress' });
  toast(`יצאת להרפתקה: ${quoted(displayTitle(x))}`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.revertStatus(x) });
}
