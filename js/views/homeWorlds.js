// "The worlds" on the home page: a row for each list and each franchise in the backlog.
// It opens with the world's drawing as a cover, and its titles follow.

import { CATEGORY_MAP, MARVEL_URL } from '../data/constants.js';
import { franchiseHref, isWorldOn, titleHref, worldStats, worldTitles, worldsOn } from '../data/franchises.js';
import { countdown } from '../data/releases.js';
import { categoryStats, listItems, shownCategories, swTitles } from '../data/selectors.js';
import { displayTitle } from '../data/titles.js';
import { hydratePosters, poster } from '../ui/components.js';
import { esc, renderInto } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { strip, wireStrips } from '../ui/strip.js';
import { DIORAMAS } from '../pixel/dioramas.js';
import { animate, setup } from '../pixel/pixel.js';

const MOST = 20; // titles in a row; the rest are on the world's own page
const itemHref = (id) => `#/i/${encodeURIComponent(id)}`;
/** What can be started comes first: what is in progress has its own place on the page, and what is finished waits at the end. */
const RANK = { to_watch: 0, planned: 0, unwatched: 0, considering: 1, future: 2, in_progress: 3, watching: 3, completed: 4, watched: 4, abandoned: 5 };
const itemsText = (n) => (n === 0 ? 'עוד ריק' : n === 1 ? 'פריט אחד' : `${n} פריטים`);

function tile(e, { href, note = '', done = false }) {
  const name = esc(displayTitle(e));
  return `<li class="wtile"><a href="${href}" title="${name}"><span class="wtile__pic">${poster(e)}${done ? `<i class="wtile__done">${icon('check', { size: 15 })}<span class="sr-only">הושלם</span></i>` : ''}</span>
      <b dir="auto">${name}</b>${note ? `<small>${esc(note)}</small>` : ''}</a></li>`;
}

function row({ id, label, count, href, tiles, add = null }) {
  const more = tiles.length - MOST;
  const end = more > 0 ? `<li class="wtile wtile--all"><a href="${href}"><b class="num" dir="ltr">+${more}</b><span>לכל הרשימה</span></a></li>`
    : add && tiles.length < 6 ? `<li class="wtile wtile--add"><button type="button" data-action="add-to" data-cat="${id}" data-focus-key="add-end-${id}" aria-label="${add}">${icon('plus', { size: 26 })}${tiles.length < 5 ? `<span>${add}</span>` : ''}</button></li>` : '';
  return `<section class="wrow" aria-label="${label}">
      <div class="wcover"><span class="wcover__scene"><canvas data-scene="${id}" aria-hidden="true"></canvas></span>
        <span class="wcover__plate"><a href="${href}" data-focus-key="world-${id}"><b>${label}</b><small>${count}</small></a>
          ${add ? `<button type="button" data-action="add-to" data-cat="${id}" data-focus-key="add-${id}" aria-label="${add}" title="${add}">${icon('plus', { size: 20 })}</button>` : ''}</span></div>
      ${strip(`world-${id}`, tiles.slice(0, MOST).join('') + end, 'strip--world')}</section>`;
}

function listRow(state, c) {
  const items = c.special ? swTitles(state).map((t) => ({ ...t, category: c.id })) : listItems(state).filter((i) => i.category === c.id);
  const note = (e) => (['in_progress', 'watching'].includes(e.status) ? 'בתהליך' : e.status === 'future' ? (e.release && countdown(e.release)) || 'בקרוב' : '');
  return row({
    id: c.id, label: c.label, count: itemsText(categoryStats(state, c.id).total), href: c.special ? '#/star-wars' : `#/c/${c.id}`,
    tiles: items.map((e, n) => ({ e, n })).sort((a, b) => (RANK[a.e.status] ?? 1) - (RANK[b.e.status] ?? 1) || a.n - b.n)
      .map(({ e }) => tile(e, { href: itemHref(e.id), note: note(e), done: ['completed', 'watched'].includes(e.status) })),
    add: c.special ? null : `הוספה ל${c.label}`,
  });
}

/** A franchise keeps its own order, and the titles that are not in the lists yet are there too. */
function franchiseRow(state, w) {
  const s = worldStats(state, w);
  return row({
    id: w.id, label: w.label, count: `${s.completed} מתוך ${s.total}`, href: franchiseHref(w.id),
    tiles: worldTitles(state, w).map((t) => tile(t, { href: t.item ? itemHref(t.item.id) : titleHref(w.id, t.id), note: t.active ? 'בתהליך' : t.upcoming ? 'בקרוב' : '', done: t.done })),
  });
}

const marvelLink = () => `<section class="wrow wrow--link" aria-label="מארוול"><div class="wcover"><span class="wcover__scene"><canvas data-scene="marvel" aria-hidden="true"></canvas></span>
    <span class="wcover__plate"><a href="${MARVEL_URL}" target="_blank" rel="noopener noreferrer"><b>מארוול</b><small>רשימת הצפייה המלאה, באתר חיצוני</small></a>${icon('external', { size: 16 })}</span></div></section>`;

function mountScene(canvas) {
  const box = canvas.parentElement;
  const draw = DIORAMAS[canvas.dataset.scene];
  let ctx = null; let W = 0; let H = 0;
  const size = () => {
    const scale = box.clientWidth < 150 ? 2 : 4;
    const w = Math.ceil(box.clientWidth / scale); const h = Math.ceil(box.clientHeight / scale);
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    ctx = setup(canvas, W, H, scale);
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(box);
  const r = box.getBoundingClientRect(); // those on the screen are drawn at once: a redraw of the page must not blink
  const stop = animate((f) => ctx && draw?.(ctx, W, H, f), box, { lazy: r.bottom <= 0 || r.top >= innerHeight });
  return () => { stop(); ro.disconnect(); };
}

export function mountWorldRows(root, store) {
  let drawn = '';
  let stops = [];
  const stop = () => { stops.forEach((fn) => fn()); stops = []; };
  function draw() {
    const state = store.getState();
    const html = `<div class="hhead"><h2>העולמות</h2><a class="cbtn cbtn--text" href="#/worlds">עוד פרנצ׳ייזים</a></div>
      ${shownCategories(state).map((c) => listRow(state, CATEGORY_MAP[c.id])).join('')}${worldsOn(state).map((w) => franchiseRow(state, w)).join('')}${isWorldOn(state, 'marvel') ? '' : marvelLink()}`;
    if (html === drawn) return;
    drawn = html;
    stop();
    renderInto(root, html);
    hydratePosters(root);
    wireStrips(root);
    stops = [...root.querySelectorAll('[data-scene]')].map(mountScene);
  }
  draw();
  return { update: draw, destroy: stop };
}
