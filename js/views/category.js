import { displayTitle } from '../data/titles.js';
import { TINT } from '../pixel/theme.js';
import { CATEGORY_MAP, STATUSES, STATUS_MAP, PRIORITIES } from '../data/constants.js';
import { categoryStats, filterItems, SORTS } from '../data/selectors.js';
import { posterShape } from '../data/posters.js';
import { esc, renderInto, debounce } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { statusSelect, priorityBadge, ratingBadge, animateIn, poster, hydratePosters, seasonsTag, refreshSeasons } from '../ui/components.js';
import { itemDialog } from '../ui/dialogs.js';
import { toast } from '../ui/toast.js';
import { filterButton, updateFilterButton, toggleFilters, pagetopHTML, updatePagehead, mountPagetop } from './pagetop.js';
import { progressLine } from '../ui/progressDialog.js';
import { emptyScene, mountEmpty } from '../pixel/empties.js';
import { itemTime, timeText } from '../data/time.js';
import { countdown, dateLabel, daysUntil, isOut, seasonNews } from '../data/releases.js';
import { diceIcon } from '../pixel/theme.js';

// Filters survive navigation within the session (per category).
const uiState = {};
// Remember the status an item had before it was quick-completed, so un-checking restores it.
const prevStatus = new Map();

// Grid (posters) vs list view — a per-category, per-browser convenience preference.
const VIEW_KEY = 'shelf.view.';
function loadViewPref(catId) {
  try { const v = localStorage.getItem(VIEW_KEY + catId); if (v === 'grid' || v === 'list') return v; } catch { /* ignore */ }
  return 'grid';
}
function saveViewPref(catId, v) {
  try { localStorage.setItem(VIEW_KEY + catId, v); } catch { /* ignore */ }
}

const select = (ref, label, options, value) => `
  <label class="select-wrap select-wrap--toolbar">
    <span class="sr-only">${label}</span>
    <select class="input input--sm" data-ref="${ref}" aria-label="${label}">
      ${options.map(([v, l]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${l}</option>`).join('')}
    </select>
    ${icon('chevronDown', { size: 14 })}
  </label>`;

function shell(cat, ui) {
  return `
    ${pagetopHTML(cat.id, { addLabel: `${cat.singular} ${cat.feminine ? 'חדשה' : 'חדש'}` })}

    <div class="toolbar reveal">
      <label class="search">
        ${icon('search', { size: 16 })}
        <span class="sr-only">חיפוש לפי שם</span>
        <input type="search" class="input" data-ref="q" placeholder="חיפוש לפי שם…" value="${esc(ui.query)}" autocomplete="off" dir="auto">
      </label>
      ${filterButton()}
      <div class="toolbar__filters" id="filters">
        ${select('status', 'סינון לפי סטטוס', [['all', 'כל הסטטוסים'], ...STATUSES.map((s) => [s.id, s.label])], ui.status)}
        ${select('priority', 'סינון לפי עדיפות', [['all', 'כל העדיפויות'], ...PRIORITIES.map((p) => [p.id, `עדיפות ${p.label}`])], ui.priority)}
        ${select('sort', 'מיון', Object.entries(SORTS).map(([k, s]) => [k, `מיון: ${s.label}`]), ui.sort)}
        <button type="button" class="px-btn toolbar__pick" data-action="pick" title="הגרלה מתוך ${cat.label} (R)"><img src="${diceIcon(2)}" alt="" width="18" height="18"><span>מה עכשיו?</span></button>
        <div class="view-toggle" role="group" aria-label="תצוגה">
          <button type="button" class="view-toggle__btn" data-action="view" data-view="grid" aria-pressed="${ui.view === 'grid'}" title="תצוגת פוסטרים" aria-label="תצוגת פוסטרים">${icon('grid', { size: 16 })}</button>
          <button type="button" class="view-toggle__btn" data-action="view" data-view="list" aria-pressed="${ui.view === 'list'}" title="תצוגת רשימה" aria-label="תצוגת רשימה">${icon('menu', { size: 16 })}</button>
        </div>
      </div>
    </div>
    <div class="results-meta" data-ref="meta" aria-live="polite"></div>
    <div class="item-list" data-ref="list"></div>`;
}

/** The status is a checkbox: one press and it is completed. */
const doneButton = (item) => {
  const done = item.status === 'completed';
  return `<button type="button" class="tile__done" data-action="toggle-done" data-id="${esc(item.id)}" data-focus-key="done-${esc(item.id)}"
        aria-pressed="${done}" aria-label="${done ? 'ביטול סימון הושלם' : 'סימון כהושלם'}: ${esc(displayTitle(item))}" title="${done ? 'ביטול סימון' : 'סמן כהושלם'}">
        <i>${icon('check', { size: 14 })}</i><span>${STATUS_MAP[item.status].label}</span>
      </button>`;
};

/** How long is left (or the full length, before starting). */
function timeBadge(item, media) {
  const t = item.status === 'completed' || item.status === 'abandoned' ? null : itemTime(item, media);
  if (!t || t.left <= 0) return '';
  const started = t.left < t.total;
  return `<span class="time-badge" title="${started ? 'נשאר' : 'משך'}${t.rough ? ' · הערכה גסה, אפשר לדייק בעריכה' : ''}">${icon('hourglass', { size: 12 })}${t.rough ? '~' : ''}${timeText(item.category, t)}</span>`;
}

/** Not out yet: when it comes. */
function releaseBadge(item) {
  if (item.status !== 'future' || !item.release) return '';
  return `<span class="release-badge" title="${dateLabel(item.release)}">${isOut(item.release) ? 'יצא!' : countdown(item.release) || dateLabel(item.release)}</span>`;
}

/** A new season of a series that was started or finished. */
function seasonBadge(item, news) {
  const n = ['in_progress', 'completed'].includes(item.status) ? news.get(item.id) : null;
  if (!n) return '';
  const out = daysUntil(n.release.date) <= 0;
  return `<span class="season-badge ${out ? 'season-badge--out' : ''}" title="${dateLabel(n.release)}">${icon('sparkle', { size: 11, fill: true })}עונה ${n.season} ${out ? 'יצאה!' : `· ${countdown(n.release) || dateLabel(n.release)}`}</span>`;
}

const removeButton = (item, cls = '') => `<button type="button" class="icon-btn icon-btn--danger ${cls}" data-action="delete" data-id="${esc(item.id)}" aria-label="הסרה מהרשימה: ${esc(displayTitle(item))}" title="הסרה מהרשימה">${icon('trash', { size: 15 })}</button>`;

function itemTile(item, i, media, news) {
  const done = item.status === 'completed';
  const s = STATUS_MAP[item.status];
  return `
    <article class="tile ${done ? 'tile--done' : ''}" style="--i:${Math.min(i, 18)};--sc:${s.color}" data-id="${esc(item.id)}">
      <div class="tile__card">
      <button type="button" class="tile__cover" data-action="open" data-id="${esc(item.id)}" data-focus-key="tile-${esc(item.id)}" aria-label="${esc(displayTitle(item))}, לעמוד הפריט">
        ${poster(item, { cls: 'poster--fill' })}
      </button>
      <div class="tile__bar">${doneButton(item)}${removeButton(item, 'tile__remove')}</div>
      </div>
      <div class="tile__body">
        <p class="tile__title"><bdi>${esc(displayTitle(item))}</bdi></p>
        <div class="tile__meta">${priorityBadge(item.priority)}${item.rating ? `<span class="tile__rating">${icon('star', { size: 12, fill: true })}${item.rating}</span>` : ''}${seasonsTag(item, media)}${releaseBadge(item)}${timeBadge(item, media)}</div>
        ${seasonBadge(item, news)}
        ${progressLine(item, { compact: true })}
      </div>
    </article>`;
}

/** The same row as in the Star Wars list, with the poster large enough to enjoy. */
function itemRow(item, i, media, news) {
  const done = item.status === 'completed';
  const id = esc(item.id);
  const name = esc(displayTitle(item));
  return `
    <article class="sw-item ${done ? 'sw-item--watched' : ''} ${item.status === 'in_progress' ? 'sw-item--watching' : ''}" style="--i:${Math.min(i, 14)};--tone:${TINT[item.category]}" data-id="${id}">
      <div class="sw-item__rail"><span class="sw-item__year">${i + 1}</span></div>
      <button type="button" class="sw-item__poster" data-action="open" data-id="${id}" tabindex="-1" aria-hidden="true">${poster(item)}</button>
      <div class="sw-item__main">
        <h3 class="sw-item__title"><a href="#/i/${encodeURIComponent(item.id)}" data-focus-key="edit-${id}"><bdi>${name}</bdi></a></h3>
        <div class="item__meta">
          ${statusSelect(item)}
          ${priorityBadge(item.priority)}
          ${ratingBadge(item.rating)}
          ${seasonsTag(item, media)}
          ${releaseBadge(item)}
          ${timeBadge(item, media)}
          ${seasonBadge(item, news)}
        </div>
        ${progressLine(item)}
        ${item.notes ? `<p class="item__notes">${icon('notes', { size: 13 })}<span dir="auto">${esc(item.notes)}</span></p>` : ''}
      </div>
      <div class="sw-item__actions">
        <button type="button" class="sw-btn sw-btn--watched" data-action="toggle-done" data-id="${id}" data-focus-key="done-${id}" aria-pressed="${done}" title="${done ? 'ביטול סימון' : 'סמן כהושלם'}">
          ${icon('check', { size: 14 })}<span>הושלם</span>
        </button>
        <span class="sw-item__tools">
          <button type="button" class="icon-btn" data-action="edit" data-id="${id}" aria-label="עריכה: ${name}" title="עריכה">${icon('pencil', { size: 15 })}</button>
          ${removeButton(item)}
        </span>
      </div>
    </article>`;
}

export function mountCategory(root, { store, params, pick, progress, openEntity, releases }) {
  const cat = CATEGORY_MAP[params.id];
  const ui = (uiState[cat.id] ??= { query: '', status: 'all', priority: 'all', sort: 'status', view: loadViewPref(cat.id) });
  root.innerHTML = shell(cat, ui);
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  let firstRender = true;
  let stopEmpty = () => {};

  function render(state) {
    const s = categoryStats(state, cat.id);
    updatePagehead(root, s);

    const all = state.items.filter((i) => i.category === cat.id);
    const list = filterItems(all, { ...ui, category: cat.id });
    updateFilterButton(root, (ui.status !== 'all') + (ui.priority !== 'all'));
    const filtered = ui.query || ui.status !== 'all' || ui.priority !== 'all';

    ref('meta').innerHTML = filtered && all.length
      ? `<span>${list.length} מתוך ${all.length}</span><button type="button" class="link-btn" data-action="clear">ניקוי סינון</button>`
      : '';

    let html;
    if (!all.length) {
      html = emptyScene(cat.id, `<button type="button" class="btn btn--primary" data-action="add">${icon('plus', { size: 16 })}<span>הוספת ${cat.singular}</span></button>`);
    } else if (!list.length) {
      html = emptyScene('search', '<button type="button" class="btn btn--ghost" data-action="clear">ניקוי סינון</button>');
    } else {
      const news = cat.id === 'tv' ? seasonNews(state, releases.list()) : new Map();
      html = list.map((item, i) => (ui.view === 'grid' ? itemTile : itemRow)(item, i, state.media, news)).join('');
    }
    const listEl = ref('list');
    const asGrid = ui.view === 'grid' && list.length > 0;
    listEl.className = `${asGrid ? 'tile-grid' : 'sw-list'} ${asGrid ? `tile-grid--${posterShape(cat.id)}` : ''} ${firstRender ? 'is-animating' : ''}`;
    stopEmpty();
    renderInto(listEl, html);
    stopEmpty = mountEmpty(listEl);
    hydratePosters(listEl);
    if (firstRender) animateIn(root);
    firstRender = false;
  }

  async function openEditor(id) {
    const item = store.getState().items.find((i) => i.id === id);
    if (!item) return;
    const res = await itemDialog({ item, current: () => store.getState().items.find((i) => i.id === id), media: store.getState().media, releases: releases.list() });
    if (res?.action === 'save') {
      const updated = store.updateItem(id, res.data);
      if (!updated) toast('הפריט הוסר בינתיים ממכשיר אחר, אז השינוי לא נשמר', { tone: 'error' });
      else if (updated.category !== cat.id) toast(`הועבר ל${CATEGORY_MAP[updated.category].label}`, { tone: 'success' });
    } else if (res?.action === 'delete') {
      remove(id);
    }
  }

  /** With a finger the bin is easily hit instead of the status, so the row asks first. "No" is where the bin was: a double tap removes nothing. */
  let stopAsking = null;
  function askRemove(bin, id) {
    stopAsking?.();
    const bar = bin.closest('.tile__bar, .sw-item__tools');
    const before = bar.innerHTML;
    bar.classList.add('is-asking');
    bar.innerHTML = `<button type="button" class="tile__yes" data-action="delete-yes" data-id="${esc(id)}">${icon('trash', { size: 14 })}<span>להסיר?</span></button><button type="button" class="tile__no" data-action="delete-no">לא</button>`;
    bar.querySelector('.tile__no').focus({ preventScroll: true });
    const timer = setTimeout(() => stopAsking?.(), 5000);
    stopAsking = () => {
      clearTimeout(timer);
      stopAsking = null;
      const hadFocus = bar.contains(document.activeElement);
      if (bar.querySelector('.tile__yes')) bar.innerHTML = before;
      if (hadFocus) bar.querySelector('[data-action="delete"]')?.focus({ preventScroll: true });
      bar.classList.remove('is-asking');
    };
  }

  function remove(id) {
    const out = store.removeItem(id);
    if (!out) return;
    toast(`"${displayTitle(out.removed)}" הוסר מהרשימה`, { actionLabel: 'ביטול', onAction: () => store.restoreItem(out.removed, out.index) });
  }

  async function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'SELECT') return;
    const { action, id } = el.dataset;
    if (action !== 'delete-yes') stopAsking?.();
    if (action === 'add') {
      const res = await itemDialog({ category: cat.id, media: store.getState().media, releases: releases.list() });
      if (res?.action === 'save') {
        const item = store.addItem(res.data);
        if (item.category !== cat.id) toast(`"${displayTitle(item)}" נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success' });
      }
    } else if (action === 'filters') {
      toggleFilters(root);
    } else if (action === 'pick') {
      pick?.(cat.id);
    } else if (action === 'progress') {
      progress?.edit(id);
    } else if (action === 'progress-bump') {
      progress?.bump(id);
    } else if (action === 'open') {
      openEntity(cat.id, id);
    } else if (action === 'edit') {
      openEditor(id);
    } else if (action === 'delete') {
      if (window.matchMedia('(max-width: 720px), (hover: none)').matches) askRemove(el, id);
      else remove(id);
    } else if (action === 'delete-yes') {
      stopAsking?.();
      remove(id);
    } else if (action === 'toggle-done') {
      const item = store.getState().items.find((i) => i.id === id);
      if (!item) return;
      if (item.status === 'completed') {
        store.updateItem(id, { status: prevStatus.get(id) ?? 'planned' });
        prevStatus.delete(id);
        toast(`"${displayTitle(item)}" כבר לא מסומן כהושלם`, { actionLabel: 'ביטול', onAction: () => store.revertStatus(item) });
      } else {
        prevStatus.set(id, item.status);
        store.updateItem(id, { status: 'completed' });
      }
    } else if (action === 'view') {
      ui.view = el.dataset.view;
      saveViewPref(cat.id, ui.view);
      root.querySelectorAll('[data-action="view"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === ui.view)));
      render(store.getState());
    } else if (action === 'clear') {
      Object.assign(ui, { query: '', status: 'all', priority: 'all' });
      ref('q').value = '';
      ref('status').value = 'all';
      ref('priority').value = 'all';
      render(store.getState());
    }
  }

  function onChange(e) {
    const t = e.target;
    if (t.dataset.action === 'quick-status') {
      store.updateItem(t.dataset.id, { status: t.value });
      return;
    }
    const key = t.dataset.ref;
    if (key === 'status' || key === 'priority' || key === 'sort') {
      ui[key] = t.value;
      render(store.getState());
    }
  }

  const onSearch = debounce((value) => { ui.query = value; render(store.getState()); }, 120);
  function onInput(e) {
    if (e.target.dataset.ref === 'q') onSearch(e.target.value);
  }

  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('input', onInput);
  render(store.getState());
  const stopBanner = mountPagetop(root, cat.id);

  return {
    update: render,
    /** Something was found online: refresh the lengths without redrawing the posters. */
    updateMedia(state) {
      refreshSeasons(ref('list'), state);
      for (const el of ref('list').querySelectorAll('.time-badge')) {
        const item = state.items.find((i) => i.id === el.closest('article')?.dataset.id);
        const html = item && timeBadge(item, state.media);
        if (html && html !== el.outerHTML) el.outerHTML = html;
      }
    },
    openEditor,
    destroy() {
      onSearch.cancel();
      stopAsking?.();
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      root.removeEventListener('input', onInput);
      stopBanner();
      stopEmpty();
    },
  };
}
