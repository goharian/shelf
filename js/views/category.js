// The page of a list: its drawing, and its titles as posters or as rows. What is in progress is a card.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP, STATUSES, PRIORITIES, statusLabel } from '../data/constants.js';
import { filterItems, SORTS } from '../data/selectors.js';
import { isListOn } from '../data/franchises.js';
import { posterShape } from '../data/posters.js';
import { countdown, dateLabel, daysUntil, isOut, seasonNews } from '../data/releases.js';
import { esc, renderInto, debounce, quoted, textDir } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { priorityBadge, poster, hydratePosters, seasonsTag, refreshSeasons } from '../ui/components.js';
import { itemDialog } from '../ui/dialogs.js';
import { moreButton, openItemMenu } from '../ui/itemMenu.js';
import { moveOn, plusOne, progressStrip, stopHTML, tintCards, whereOf } from '../ui/progressCard.js';
import { toast } from '../ui/toast.js';
import { toggleWorld } from '../ui/markTitle.js';
import { headHTML, mountHead } from './pagetop.js';
import { emptyScene, mountEmpty } from '../pixel/empties.js';
import { diceIcon } from '../pixel/theme.js';

// Filters survive navigation within the session (per category).
const uiState = {};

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
  <label class="lpick"><span class="sr-only">${label}</span>
    <select data-ref="${ref}" aria-label="${label}">
      ${options.map(([v, l]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${l}</option>`).join('')}
    </select>${icon('chevronDown', { size: 14 })}</label>`;

const viewButton = (view, ic, label, on) => `<button type="button" data-action="view" data-view="${view}" aria-pressed="${on === view}" title="${label}" aria-label="${label}">${icon(ic, { size: 17 })}</button>`;

function shell(cat, ui) {
  return `
    ${headHTML(cat.id, cat.label)}
    <div data-ref="off"></div>
    <div class="lbar" data-ref="bar">
      <div class="lbar__top">
        <label class="lfind">${icon('search', { size: 17 })}<span class="sr-only">חיפוש לפי שם</span>
          <input type="search" data-ref="q" placeholder="חיפוש ב${cat.label}" value="${esc(ui.query)}" autocomplete="off" dir="auto"></label>
        <button type="button" class="cbtn lbar__more" data-action="filters" aria-expanded="false" aria-controls="list-options" aria-label="עדיפות, מיון ותצוגה" title="עדיפות, מיון ותצוגה">${icon('filter', { size: 17 })}</button>
        <button type="button" class="cbtn lbar__pick" data-action="pick" title="הגרלה מתוך ${cat.label} (R)" aria-label="מה עכשיו? הגרלה מתוך ${cat.label}"><img src="${diceIcon(2)}" alt="" width="18" height="18"><span>מה עכשיו?</span></button>
      </div>
      <div class="lbar__low">
        <div class="lchips" role="group" aria-label="סינון לפי סטטוס" data-ref="chips"></div>
        <div class="lopts" id="list-options">
          ${select('priority', 'סינון לפי עדיפות', [['all', 'כל העדיפויות'], ...PRIORITIES.map((p) => [p.id, `עדיפות ${p.label}`])], ui.priority)}
          ${select('sort', 'מיון', Object.entries(SORTS).map(([k, s]) => [k, `לפי ${s.label}`]), ui.sort)}
          <span class="lview" role="group" aria-label="תצוגה">${viewButton('grid', 'grid', 'תצוגת פוסטרים', ui.view)}${viewButton('list', 'menu', 'תצוגת רשימה', ui.view)}</span>
        </div>
      </div>
    </div>
    <p class="sr-only" data-ref="found" aria-live="polite"></p>
    <div data-ref="list"></div>`;
}

// ---------- What the page says ----------
const one = (cat) => (cat.feminine ? 'אחת' : 'אחד');
const PLURAL = { completed: 'הושלמו', abandoned: 'ננטשו' };
const chipLabel = (status, n, cat) => (n > 1 && PLURAL[status]) || statusLabel(status, cat.id);

function summary(cat, all, count) {
  if (!all.length) return 'הרשימה עוד ריקה';
  const active = count('in_progress');
  const done = count('completed');
  return [
    all.length === 1 ? `${cat.singular} ${one(cat)}` : `${all.length} ${cat.label}`,
    active ? `${active === 1 ? one(cat) : active} בתהליך` : '',
    done === 1 ? (cat.feminine ? 'אחת הושלמה' : 'אחד הושלם') : done ? `${done} הושלמו` : '',
  ].filter(Boolean).join(' · ');
}

/** The one thing worth knowing about a title now. */
function note(item, media, news) {
  const n = ['in_progress', 'completed'].includes(item.status) ? news.get(item.id) : null; // a new season of a series that was started or finished
  if (n) return `<b class="lhot" title="${dateLabel(n.release)}">עונה ${n.season} ${daysUntil(n.release.date) <= 0 ? 'יצאה!' : countdown(n.release) || dateLabel(n.release)}</b>`;
  if (item.status === 'future' && item.release) {
    return isOut(item.release) ? `<b class="lhot" title="${dateLabel(item.release)}">יצא!</b>` : `<span title="${dateLabel(item.release)}">${countdown(item.release) || dateLabel(item.release)}</span>`;
  }
  if (item.status === 'completed' && item.rating) return `<span class="lstar" title="דירוג ${item.rating} מתוך 10">${icon('star', { size: 13, fill: true })}${item.rating}</span>`;
  if (['future', 'completed', 'considering', 'abandoned'].includes(item.status)) return statusLabel(item.status, item.category);
  return priorityBadge(item.priority, { withLabel: item.category !== 'tv' }) + seasonsTag(item, media);
}

// ---------- One title ----------
const href = (item) => `#/i/${encodeURIComponent(item.id)}`;
const picture = (item, cls, options) => `<a class="${cls}" href="${href(item)}" tabindex="-1" aria-hidden="true">${poster(item, options)}</a>`;
const nameLink = (item, cls) => { const name = esc(displayTitle(item)); return `<a class="${cls}" href="${href(item)}" data-focus-key="open-${esc(item.id)}" title="${name}" dir="auto">${name}</a>`; };

function tools(item) {
  const id = esc(item.id);
  const done = item.status === 'completed';
  return `<span class="ltools"><button type="button" class="lcheck" data-action="toggle-done" data-id="${id}" data-focus-key="done-${id}" aria-pressed="${done}"
      aria-label="${done ? 'ביטול סימון הושלם' : 'סימון כהושלם'}: ${esc(displayTitle(item))}" title="${done ? 'ביטול סימון' : 'סימון כהושלם'}">${icon('check', { size: 16 })}</button>${moreButton(item)}</span>`;
}

const tile = (item, media, news) => `<article class="ltile" data-id="${esc(item.id)}">${picture(item, 'ltile__pic')}
    ${nameLink(item, 'ltile__name')}
    <div class="ltile__foot"><span class="lnote">${note(item, media, news)}</span>${tools(item)}</div></article>`;

function card(item, media, news) {
  const id = esc(item.id);
  const at = whereOf(item);
  return `<article class="ccard lcard" data-id="${id}" data-card="${id}">${picture(item, 'ccard__pic', { large: true })}
    <div class="ccard__in">${nameLink(item, 'ccard__title')}
      <div class="lcard__sub"><span class="ccard__kind">${news.has(item.id) ? note(item, media, news) : `<span>בתהליך</span>${seasonsTag(item, media, 'ccard__seasons')}`}</span>${moreButton(item)}</div>
      ${stopHTML(item, at)}
      <div class="ccard__acts">${moveOn(item, at)}<button type="button" class="cbtn" data-action="toggle-done" data-id="${id}" data-focus-key="done-${id}" aria-label="סיימתי: ${esc(displayTitle(item))}">${icon('check', { size: 16 })} סיימתי</button></div></div></article>`;
}

function row(item, media, news) {
  const active = item.status === 'in_progress';
  const at = active ? whereOf(item) : null;
  return `<article class="lrow" data-id="${esc(item.id)}">${picture(item, 'lrow__pic')}
    <div class="lrow__main">${nameLink(item, 'lrow__name')}
      <span class="lnote">${active && !news.has(item.id) ? `<b class="lhot">${at?.text ?? 'בתהליך'}</b>${seasonsTag(item, media)}` : note(item, media, news)}</span>
      ${at?.percent ? progressStrip(at) : ''}
      ${item.notes ? `<p class="lrow__notes" dir="${textDir(item.notes)}">${esc(item.notes)}</p>` : ''}</div>
    ${active ? plusOne(item, at) ?? '' : ''}${tools(item)}</article>`;
}

export function mountCategory(root, { store, params, pick, progress, toggleDone, releases }) {
  const cat = CATEGORY_MAP[params.id];
  const ui = (uiState[cat.id] ??= { query: '', status: 'all', priority: 'all', sort: 'status', view: loadViewPref(cat.id) });
  root.classList.add('view--clean', 'view--list');
  root.innerHTML = shell(cat, ui);
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  let gone = false;
  let drawn = '';
  let stopEmpty = () => {};
  let closeMenu = () => {};

  function render(state) {
    const all = state.items.filter((i) => i.category === cat.id);
    const count = (status) => all.filter((i) => i.status === status).length;
    ref('sub').textContent = summary(cat, all, count);
    renderInto(ref('off'), isListOn(state, cat.id) ? '' : `<aside class="syncnote px-frame"><p><b>הרשימה הזו לא מוצגת באתר.</b> אפשר להוסיף אותה לתפריט ולדף הבית בכל רגע.</p>
      <button type="button" class="px-btn px-btn--sm px-btn--primary" data-action="list-on" data-focus-key="list-on">+ הוספה לבקלוג</button></aside>`);

    if (ui.status !== 'all' && !count(ui.status)) ui.status = 'all'; // the last one with this status was changed
    const chip = (status, label, n) => `<button type="button" class="lchip" data-action="status" data-status="${status}" data-focus-key="chip-${status}" aria-pressed="${ui.status === status}">${label} <span>${n}</span></button>`;
    ref('bar').hidden = !all.length;
    renderInto(ref('chips'), chip('all', 'הכול', all.length) + STATUSES.filter((s) => count(s.id)).map((s) => chip(s.id, chipLabel(s.id, count(s.id), cat), count(s.id))).join(''));

    const list = filterItems(all, { ...ui, category: cat.id });
    const filtered = ui.query || ui.status !== 'all' || ui.priority !== 'all';
    ref('found').textContent = filtered ? `${list.length} מתוך ${all.length}` : '';

    let html;
    let cls = 'lnone';
    if (!all.length) {
      html = emptyScene(cat.id, `<button type="button" class="cbtn cbtn--main" data-action="add">${icon('plus', { size: 16 })} הוספת ${cat.singular}</button>`);
    } else if (!list.length) {
      html = emptyScene('search', '<button type="button" class="cbtn" data-action="clear">ניקוי סינון</button>');
    } else {
      const news = cat.id === 'tv' ? seasonNews(state, releases.list()) : new Map();
      const grid = ui.view === 'grid';
      cls = grid ? `lgrid lgrid--${posterShape(cat.id)}` : 'lrows';
      html = list.map((item) => (!grid ? row : item.status === 'in_progress' ? card : tile)(item, state.media, news)).join('')
        + (grid && !filtered && all.length < 6 ? `<button type="button" class="ladd" data-action="add" data-focus-key="add-end">${icon('plus', { size: 26 })}<span>הוספת ${cat.singular}</span></button>` : '');
    }
    if (html === drawn) return;
    drawn = html;
    const listEl = ref('list');
    listEl.className = cls;
    stopEmpty();
    renderInto(listEl, html);
    stopEmpty = mountEmpty(listEl);
    hydratePosters(listEl);
    tint(state);
  }
  const tint = (state) => tintCards(ref('list'), state.items.filter((i) => i.category === cat.id && i.status === 'in_progress'));

  const itemOf = (id) => store.getState().items.find((i) => i.id === id);
  const forDialog = () => { const { media, worlds } = store.getState(); return { media, worlds, releases: releases.list() }; };

  async function add() {
    const res = await itemDialog({ category: cat.id, ...forDialog(), items: store.getState().items });
    if (res?.action !== 'save') return;
    const item = store.addItem(res.data);
    const name = quoted(displayTitle(item));
    const hidden = item.category === cat.id && !filterItems([item], { ...ui, category: cat.id }).length;
    if (hidden) toast(`${name} נוסף, אבל הסינון מסתיר אותו`, { tone: 'success', actionLabel: 'ניקוי סינון', onAction: () => { if (!gone) clearFilters(); } });
    else toast(`${name} נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success' });
  }

  async function edit(id) {
    const item = itemOf(id);
    if (!item) return;
    const res = await itemDialog({ item, current: () => itemOf(id), ...forDialog() });
    if (res?.action === 'save') {
      const updated = store.updateItem(id, res.data);
      if (!updated) toast('הפריט הוסר בינתיים במכשיר אחר, אז השינוי לא נשמר', { tone: 'error' });
      else if (updated.category !== cat.id) toast(`הועבר ל${CATEGORY_MAP[updated.category].label}`, { tone: 'success' });
    } else if (res?.action === 'delete') {
      remove(id);
    }
  }

  function remove(id) {
    const out = store.removeItem(id);
    if (!out) return;
    toast(`${quoted(displayTitle(out.removed))} הוסר מהרשימה`, { actionLabel: 'ביטול', onAction: () => store.restoreItem(out.removed, out.index) });
  }

  function openMenu(button, id) {
    const item = itemOf(id);
    if (!item) return;
    closeMenu = openItemMenu(button, item, {
      status: (status) => (status === 'completed' ? toggleDone('item', id) : store.updateItem(id, { status })),
      progress: () => progress?.edit(id),
      edit: () => edit(id),
      remove: () => remove(id),
    });
  }

  function clearFilters() {
    onSearch.cancel();
    Object.assign(ui, { query: '', status: 'all', priority: 'all' });
    ref('q').value = '';
    ref('priority').value = 'all';
    render(store.getState());
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action, id } = el.dataset;
    if (action === 'add') add();
    else if (action === 'list-on') toggleWorld(store, cat.id, cat.label);
    else if (action === 'pick') pick?.(cat.id);
    else if (action === 'progress') progress?.edit(id);
    else if (action === 'progress-bump') progress?.bump(id);
    else if (action === 'toggle-done') toggleDone('item', id);
    else if (action === 'more') openMenu(el, id);
    else if (action === 'clear') clearFilters();
    else if (action === 'filters') {
      el.setAttribute('aria-expanded', String(ref('bar').classList.toggle('is-open')));
    } else if (action === 'status') {
      ui.status = el.dataset.status;
      render(store.getState());
    } else if (action === 'view') {
      ui.view = el.dataset.view;
      saveViewPref(cat.id, ui.view);
      root.querySelectorAll('[data-action="view"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === ui.view)));
      render(store.getState());
    }
  }

  function onChange(e) {
    const key = e.target.dataset.ref;
    if (key !== 'priority' && key !== 'sort') return;
    ui[key] = e.target.value;
    render(store.getState());
  }

  const onSearch = debounce((value) => { ui.query = value; render(store.getState()); }, 120);
  function onInput(e) {
    if (e.target.dataset.ref === 'q') onSearch(e.target.value);
  }

  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('input', onInput);
  render(store.getState());
  const stopHead = mountHead(root, cat.id);

  return {
    update: render,
    updateMedia(state) { refreshSeasons(ref('list'), state); tint(state); }, // something was found online
    add,
    destroy() {
      onSearch.cancel();
      closeMenu();
      gone = true;
      root.classList.remove('view--clean', 'view--list');
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      root.removeEventListener('input', onInput);
      stopHead();
      stopEmpty();
    },
  };
}
