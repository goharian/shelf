// "Coming soon": upcoming films, series and games by date, each title once, with what the user waits for marked in its place.
// On top: what to show (type, waited for, search), months to jump to, a clock for the next one waited for, and dates that changed.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP } from '../data/constants.js';
import { titleOf } from '../data/franchises.js';
import { plain } from '../data/wiki.js';
import { buildSoon, byDate, countdown, dateLabel, highlights, isOut, monthName, tabsOf, timeline, toItem, RELEASE_TYPES } from '../data/releases.js';
import { moveKey, moveKind, moveLabel, moveOf, recentMoves } from '../data/moves.js';
import { esc, renderInto, debounce, prefersReducedMotion, quoted } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { poster, hydratePosters } from '../ui/components.js';
import { itemDialog, openDialog } from '../ui/dialogs.js';
import { remindButton } from '../ui/calendar.js';
import { toast } from '../ui/toast.js';
import { emptyScene, mountEmpty } from '../pixel/empties.js';
import { TINT } from '../pixel/theme.js';

const ui = { type: 'all', top: true, mine: false, query: '' }; // survives navigation within the session
const titleText = (e) => esc(displayTitle({ category: e.type, title: e.title }));

const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** A date inside a list of changes: "14 בינואר", with the year only when it is not the one now or the next. */
const shortDate = (r) => (r.precision === 'day' && +r.date.slice(0, 4) <= new Date().getFullYear() + 1 ? `${+r.date.slice(8, 10)} ב${monthName(r.date)}` : dateLabel(r));
const moveWord = (m) => ({ later: 'נדחה', earlier: 'הוקדם', set: 'נקבע', open: 'נדחה' })[moveKind(m.from, m.to)];
const movedLate = (m) => ['later', 'open'].includes(moveKind(m.from, m.to));

/** Changes the user closed. Kept in this browser only. */
const HIDDEN = 'shelf.moves.hidden';
function hiddenMoves() { try { return new Set(JSON.parse(localStorage.getItem(HIDDEN)) ?? []); } catch { return new Set(); } }
function hideMoves(keys, all) {
  const known = new Set(all.map(moveKey));
  try { localStorage.setItem(HIDDEN, JSON.stringify([...new Set([...hiddenMoves(), ...keys])].filter((k) => known.has(k)))); } catch { /* they will show again */ }
}
const moveRow = (m, art = '') => `<li>${art}<div><b><bdi>${esc(displayTitle({ category: m.type, title: m.title }))}</bdi></b>
  <span><del>${shortDate(m.from)}</del> <i aria-hidden="true">←</i><span class="sr-only">עבר ל:</span> <strong>${shortDate(m.to)}</strong></span>
  <small class="${movedLate(m) ? 'is-late' : 'is-good'}">${moveLabel(m)}</small></div></li>`;

/**
 * One title, the same size everywhere: its poster, a band in the colour of its type with the date and the type's icon,
 * the name, and how long is left. Nothing lies over the poster.
 */
function card(e, scope = '', move = null) {
  const { release: r, item } = e;
  const when = r.precision === 'day' ? `<span class="rcard__date"><b>${+r.date.slice(8, 10)}</b> ${monthName(r.date)}</span>`
    : `<span class="rcard__date">${r.precision === 'month' ? monthName(r.date) : dateLabel(r)}</span>`;
  const inside = `${poster({ category: e.type, title: e.title, poster: e.poster ?? (item || e.known ? null : 'none') }, { cls: 'poster--fill' })}
    <span class="rcard__band">${when}${icon(CATEGORY_MAP[e.type].icon, { size: 22 })}</span>
    <span class="rcard__title"><bdi>${titleText(e)}</bdi></span>`;
  const label = `${titleText(e)}, ${CATEGORY_MAP[e.type].singular}, ${dateLabel(r)}`;
  const main = item
    ? `<button type="button" class="rcard__main" data-action="open" data-cat="${item.category}" data-id="${esc(item.id)}" aria-label="${label}, לעמוד הפריט">${inside}</button>`
    : e.url ? `<a class="rcard__main" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}, נפתח באתר חיצוני">${inside}</a>`
      : `<span class="rcard__main">${inside}</span>`;
  const left = [e.type === 'tv' ? e.sub[0] : '', countdown(r)].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('') || (r.precision === 'none' ? '<span>הוכרז</span>' : '');
  const waits = item?.status === 'future';
  const act = item || !e.source || e.known
    ? `${waits ? remindButton({ title: e.title, release: r, id: item.id }, { cls: 'rcard__btn rcard__remind', label: '' }) : ''}<span class="rcard__btn rcard__btn--on" role="img" aria-label="${waits ? 'מחכים לזה' : 'ברשימה שלך'}" title="${waits ? 'מחכים לזה' : 'ברשימה שלך'}">${icon('check', { size: 17 })}</span>`
    : `<button type="button" class="rcard__btn" data-action="wait" data-id="${esc(e.key)}" data-focus-key="${scope}wait-${esc(e.key)}" title="מחכים לזה" aria-label="מחכים לזה: ${titleText(e)}">${icon('plus', { size: 17 })}</button>`;
  const was = move ? `<p class="rcard__was"><del>${shortDate(move.from)}</del> ${moveWord(move)}</p>` : '';
  return `<li class="rcard ${item || e.known ? 'rcard--mine' : ''}" style="--tint:${TINT[e.type]}">${main}${was}<div class="rcard__foot"><span><span class="rcard__left">${left}</span></span>${act}</div></li>`;
}
const cards = (list, { cls = '', scope = '', moves = null } = {}) => `<ul class="rcards ${cls}">${list.map((e) => card(e, scope, moves?.(e))).join('')}</ul>`;

const ROMAN = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9' };
const words = (s) => plain(s).split(' ').filter(Boolean);
const numbered = (list) => list.map((w) => ROMAN[w] ?? w);
/** Everything a title may be searched by: "Final Fantasy 7", and for a title of a world also its other names and the world's. */
const searchText = new Map();
function haystack(e) {
  if (!searchText.has(e.key)) {
    const names = [e.title, e.source?.original];
    const hit = [e.title, e.source?.original].filter(Boolean).map((title) => titleOf({ category: e.type, title })).find(Boolean);
    if (hit) names.push(hit.title.title, hit.title.he, ...(hit.title.also ?? []), hit.world.label, hit.world.keywords);
    const list = words(names.filter(Boolean).join(' '));
    searchText.set(e.key, ` ${[...list, ...numbered(list)].join(' ')}`);
  }
  return searchText.get(e.key);
}
/** Every word typed starts a word of the title. */
const finds = (e, query) => { const text = haystack(e); return words(query).every((w) => text.includes(` ${w}`)); };

export function mountSoon(root, { store, openEntity, releases }) {
  let data;
  let stopEmpty = () => {};
  root.innerHTML = `
    <div class="soonpage">
      <header class="soonhead">
        <div class="soonhead__title"><h1>בקרוב</h1><p data-ref="count" aria-live="polite"></p></div>
        <div class="soonclock" data-ref="clock" hidden></div>
        <label class="search">${icon('search', { size: 19 })}<span class="sr-only">חיפוש בכל מה שעומד לצאת</span>
          <input type="search" class="input" data-ref="q" placeholder="חיפוש סרט, סדרה או משחק" value="${esc(ui.query)}" autocomplete="off" dir="auto"></label>
      </header>
      <div class="soonbar" data-ref="bar"></div>
      <nav class="soontabs" data-ref="tabs" aria-label="קפיצה לחודש"></nav>
      <div data-ref="out"></div>
      <div data-ref="moves"></div>
      <div class="soonlist" data-ref="list"></div>
      <footer class="soon__credits" data-ref="credits"></footer>
    </div>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  const isMine = (id) => data.mine.some((e) => e.key === id || e.release.id === id);

  function renderList() {
    const q = ui.query.trim();
    const mine = new Set(data.mine);
    const every = [...data.all, ...data.mine.filter((e) => !data.all.includes(e))];
    const ofType = every.filter((e) => ui.type === 'all' || e.type === ui.type);
    // Searching looks through everything; otherwise what is waited for always shows, known or not.
    const shown = ofType.filter((e) => (q ? finds(e, q) : ui.mine ? mine.has(e) : !ui.top || e.top || mine.has(e)));
    const pressed = (attrs, on, cls, html) => `<button type="button" class="${cls} ${on ? 'is-on' : ''}" ${attrs} aria-pressed="${on}">${html}</button>`;
    renderInto(ref('bar'), `
      <div class="soonseg" role="group" aria-label="מה להציג">${['all', ...RELEASE_TYPES].map((t) => pressed(`style="--tint:${TINT[t] ?? 'currentColor'}" data-action="type" data-type="${t}" data-focus-key="type-${t}"`, ui.type === t, '',
        t === 'all' ? 'הכול' : `${icon(CATEGORY_MAP[t].icon, { size: 20 })}${CATEGORY_MAP[t].label}`)).join('')}</div>
      ${pressed('data-action="only-mine" data-focus-key="only-mine" title="רק מה שמחכים לו"', ui.mine && !q, 'soonmine', `${icon('check', { size: 19 })}<span class="soonmine__long">מחכים לו</span><span class="soonmine__short" aria-hidden="true">שלי</span>${mine.size ? `<em>${mine.size}</em>` : ''}`)}`);
    const link = (action, label) => `<button type="button" class="link-btn" data-action="${action}" data-focus-key="count-act">${label}</button>`;
    renderInto(ref('count'), !every.length ? '' : q ? `${shown.length === 1 ? 'תוצאה אחת' : `${shown.length} תוצאות`} · ${link('clear', 'ניקוי החיפוש')}`
      : ui.mine ? `${shown.length === 1 ? 'כותר אחד שמחכים לו' : `${shown.length} כותרים שמחכים להם`} · ${link('only-mine', 'חזרה להכול')}`
        : ui.top ? `${shown.length} הכותרים הבולטים${ofType.length > shown.length ? ` · ${link('top', `להציג את כל ה-${ofType.length}`)}` : ''}`
          : `כל ${shown.length} הכותרים · ${link('top', 'רק הבולטים')}`);

    ref('moves').hidden = Boolean(q); // results come first
    const stops = timeline(shown);
    const today = localDay();
    const moves = releases.moves();
    const moved = (e) => moveOf(moves, e.release, today);
    const { status } = releases.info();
    const add = `<p class="soon__add">לא מצאת משהו? ${link('add', 'להוסיף ידנית')}</p>`.replace('count-act', 'add');
    let html = stops.map((s, i) => `<section class="soonstop" data-group="${i}"><h2>${s.title}${s.note ? ` <small>${s.note}</small>` : ''}</h2>${cards(s.list, { moves: moved })}</section>`).join('');
    if (html) html += add;
    else {
      html = ui.mine && !q ? '<p class="soon__msg">עוד לא בחרת למה לחכות. לחיצה על ה-+ שליד כותר מוסיפה אותו לכאן.</p>'
        : data.all.length ? emptyScene('search', '<button type="button" class="btn btn--ghost" data-action="clear">ניקוי סינון</button>') + add
          : status === 'loading' ? '<p class="soon__msg"><span class="spinner"></span>טוען את הרשימה…</p>'
            : '<p class="soon__msg">לא הצלחנו לטעון את הרשימה. <button type="button" class="link-btn" data-action="retry">לנסות שוב</button></p>';
    }
    stopEmpty();
    renderInto(ref('list'), html);
    tabs = tabsOf(stops);
    renderInto(ref('tabs'), tabs.length > 1 ? tabs.map((t) => `<button type="button" data-action="jump" data-to="${t.first}" data-focus-key="jump-${stops[t.first].id}">${t.label}</button>`).join('') : '');
    ref('tabs').hidden = tabs.length < 2;
    stopEmpty = mountEmpty(ref('list'));
    hydratePosters(ref('list'));
    at = -1;
    follow();
  }

  // The tab of the month on screen is marked while scrolling.
  let tabs = [];
  let at = -1;
  let waiting = 0;
  function follow() {
    waiting = 0;
    const bar = ref('tabs');
    if (tabs.length < 2) return;
    const line = bar.getBoundingClientRect().bottom + 120;
    const stop = Math.max(0, [...ref('list').querySelectorAll('.soonstop')].filter((s) => s.getBoundingClientRect().top < line).length - 1);
    const next = tabs.findIndex((t) => stop <= t.last);
    if (next === at || next < 0) return;
    const first = at < 0;
    at = next;
    [...bar.children].forEach((b, i) => { b.classList.toggle('is-on', i === at); if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (bar.scrollWidth <= bar.clientWidth) return; // on a phone the row scrolls sideways
    const btn = bar.children[at].getBoundingClientRect();
    const box = bar.getBoundingClientRect();
    bar.scrollBy({ left: btn.left + btn.width / 2 - box.left - box.width / 2, behavior: first || prefersReducedMotion() ? 'auto' : 'smooth' });
  }
  const onScroll = () => { waiting ||= requestAnimationFrame(follow); };
  const onResize = () => { at = -1; onScroll(); };

  // The clock: to midnight of the day the next title waited for comes out.
  let next = null;
  let timer = 0;
  function renderClock() {
    next = data.mine.find((e) => e.release.precision === 'day' && !isOut(e.release)) ?? null;
    const box = ref('clock');
    box.hidden = !next;
    clearInterval(timer);
    if (!next) { box.innerHTML = ''; return; }
    const name = `<bdi>${titleText(next)}</bdi>`;
    renderInto(box, `${poster({ category: next.type, title: next.title, poster: next.poster }, { cls: 'soonclock__art' })}
      <div class="soonclock__what"><small>הבא שמחכים לו</small>${next.item ? `<button type="button" data-action="open" data-cat="${next.item.category}" data-id="${esc(next.item.id)}" data-focus-key="clock">${name}</button>` : `<b>${name}</b>`}</div>
      <div class="soonclock__time" role="img" aria-label="${countdown(next.release)}, ${dateLabel(next.release)}">${['ימים', 'שעות', 'דקות', 'שניות'].map((l) => `<span><b data-n></b>${l}</span>`).join('')}</div>`);
    hydratePosters(box);
    tick();
    timer = setInterval(tick, 1000);
  }
  function tick() {
    if (document.hidden) return;
    const [y, m, d] = next.release.date.split('-').map(Number);
    const left = Math.ceil((new Date(y, m - 1, d) - Date.now()) / 1000);
    if (left <= 0) { clearInterval(timer); render(); return; }
    const parts = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
    ref('clock').querySelectorAll('[data-n]').forEach((el, i) => { const t = i ? String(parts[i]).padStart(2, '0') : String(parts[i]); if (el.textContent !== t) el.textContent = t; });
  }

  let news = [];
  function renderMoves() {
    const known = new Map(data.all.map((e) => [e.key, e]));
    news = recentMoves(releases.moves(), { today: localDay(), isMine, isTop: (id) => Boolean(known.get(id)?.top), hidden: hiddenMoves() });
    const art = (m) => { const e = known.get(m.id) ?? data.mine.find((x) => x.release.id === m.id); return poster({ category: m.type, title: m.title, poster: e?.poster ?? 'none' }); };
    renderInto(ref('moves'), news.length ? `<section class="soonmoves" aria-labelledby="soon-moves"><header><h2 id="soon-moves">תאריכים שהשתנו</h2>
      <button type="button" class="link-btn" data-action="all-moves" data-focus-key="all-moves">כל השינויים</button>
      <button type="button" class="icon-btn" data-action="hide-moves" aria-label="סגירה עד השינוי הבא" title="סגירה עד השינוי הבא">${icon('x', { size: 18 })}</button></header>
      <ul>${news.slice(0, 3).map((m) => moveRow(m, art(m))).join('')}</ul></section>` : '');
    hydratePosters(ref('moves'));
  }
  const movesDialog = () => openDialog(`<div class="modal__card modal__card--sm">
      <header class="modal__head"><div><h2 class="modal__title">כל השינויים בתאריכים</h2><p class="modal__sub">שלושת החודשים האחרונים</p></div>
        <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button></header>
      <div class="modal__body"><ul class="soonmoves__all">${releases.moves().map((m) => moveRow(m)).join('')}</ul></div></div>`);

  function renderCredits() {
    const { updated } = releases.info();
    const when = updated && !Number.isNaN(Date.parse(updated)) ? new Date(updated).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' }) : '';
    const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
    ref('credits').innerHTML = `${when ? `<p>הרשימה עודכנה ב-${when}. תאריכים עלולים להשתנות. בסרטים מוצג התאריך בישראל כשהוא ידוע.</p>` : ''}
      <p>המידע מגיע מ-${link('https://www.themoviedb.org', 'TMDB')}, ${link('https://www.tvmaze.com', 'TVmaze')}, ${link('https://www.igdb.com', 'IGDB')}, ${link('https://rawg.io', 'RAWG')} ו-${link('https://www.wikidata.org', 'Wikidata')}.
      <span dir="ltr">This product uses the TMDB API but is not endorsed or certified by TMDB.</span></p>`;
  }

  function render() {
    data = buildSoon(store.getState(), releases.list());
    renderInto(ref('out'), data.out.length ? `<section class="block"><div class="block__head"><h2>כבר יצא!</h2><span class="block__count num">${data.out.length}</span></div>${outRows(data.out)}</section>` : '');
    hydratePosters(ref('out'));
    renderClock(); renderMoves(); renderList(); renderCredits();
  }

  async function onClick(ev) {
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const { action, id } = el.dataset;
    if (action === 'wait') {
      waitFor(store, data, id);
    } else if (action === 'open') openEntity(el.dataset.cat, id);
    else if (action === 'release-out') moveOut(store, id);
    else if (action === 'jump') root.querySelector(`[data-group="${el.dataset.to}"]`)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    else if (action === 'only-mine') { ui.mine = ui.query ? true : !ui.mine; ui.query = ''; ref('q').value = ''; renderList(); }
    else if (action === 'type') { ui.type = el.dataset.type; renderList(); }
    else if (action === 'top') { ui.top = !ui.top; renderList(); }
    else if (action === 'clear') { Object.assign(ui, { type: 'all', mine: false, query: '', top: true }); ref('q').value = ''; renderList(); }
    else if (action === 'all-moves') movesDialog();
    else if (action === 'hide-moves') { hideMoves(news.map(moveKey), releases.moves()); renderMoves(); ref('tabs').querySelector('button')?.focus({ preventScroll: true }); }
    else if (action === 'retry') { el.disabled = true; releases.refresh({ force: true }); }
    else if (action === 'add') {
      const res = await itemDialog({ category: ui.type === 'all' ? 'games' : ui.type, status: 'future', media: store.getState().media, releases: releases.list(), items: store.getState().items });
      if (res?.action === 'save') { const item = store.addItem(res.data); toast(`${quoted(displayTitle(item))} נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success' }); }
    }
  }
  const onSearch = debounce((v) => { ui.query = v; renderList(); }, 150);
  const onInput = (ev) => { if (ev.target.dataset.ref === 'q') onSearch(ev.target.value); };
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  render();
  const unsubscribe = releases.subscribe(render);
  releases.refresh();

  return {
    update: render,
    destroy() {
      onSearch.cancel();
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(waiting);
      clearInterval(timer);
      unsubscribe(); stopEmpty();
    },
  };
}

// ---------- Shared with the dashboard ----------
export function waitFor(store, { all, mine }, key) {
  const r = [...all, ...mine].find((e) => e.key === key)?.source;
  if (!r) return;
  const item = store.addItem(toItem(r));
  toast(`${quoted(r.title)} נוסף ל${CATEGORY_MAP[r.type].label} כ"עתידי"`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
}
export function moveOut(store, id) {
  const item = store.updateItem(id, { status: 'planned' });
  if (item) toast(`${quoted(displayTitle(item))} עבר ל"בתכנון"`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.updateItem(id, { status: 'future' }) });
}

function outRows(list) {
  return `<ul class="soonbox__list px-frame soonbox">${list.map((e) => `<li style="--tint:${TINT[e.type]}">
      ${poster(e.item)}
      <a class="soonbox__main" href="#/c/${e.item.category}" data-action="open" data-cat="${e.item.category}" data-id="${esc(e.item.id)}"><b><bdi>${esc(displayTitle({ category: e.type, title: e.title }))}</bdi></b><span>יצא ב-${dateLabel(e.release)}</span></a>
      <button type="button" class="px-btn px-btn--sm px-btn--primary" data-action="release-out" data-id="${esc(e.item.id)}">להעביר ל"בתכנון"</button></li>`).join('')}</ul>`;
}

/** The dashboard's block: what just came out, and one row of posters: first what is waited for, then the best known. */
export function soonBlock(state, releases) {
  const data = buildSoon(state, releases.list());
  const mine = data.mine.filter((e) => e.release.precision === 'day').slice(0, 3);
  const row = [...mine, ...highlights(data, 6, new Set(mine.map((e) => e.key))).slice(0, 6 - mine.length)];
  if (!row.length && !data.out.length) return '';
  return `<div class="block__head"><h2><a href="#/soon">יוצאים בקרוב</a></h2><a class="block__more" href="#/soon">לכל מה שיוצא בקרוב</a></div>
    ${data.out.length ? outRows(data.out) : ''}
    ${row.length ? cards(row, { cls: 'rcards--row', scope: 'home-' }) : ''}`;
}
