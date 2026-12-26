// "Coming soon": upcoming films, series and games by month, with what the user waits for on top.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP } from '../data/constants.js';
import { titleOf } from '../data/franchises.js';
import { plain } from '../data/wiki.js';
import { buildSoon, byDate, countdown, dateLabel, itemTitle, monthName, toItem, RELEASE_TYPES } from '../data/releases.js';
import { esc, renderInto, debounce, prefersReducedMotion } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { poster, hydratePosters } from '../ui/components.js';
import { itemDialog } from '../ui/dialogs.js';
import { remindButton } from '../ui/calendar.js';
import { toast } from '../ui/toast.js';
import { say, chiptune } from '../ui/dialogue.js';
import { mountBanner } from '../pixel/banner.js';
import { createPort } from '../pixel/port.js';
import { emptyScene, mountEmpty } from '../pixel/empties.js';
import { TINT, pixelIcon } from '../pixel/theme.js';

const ui = { type: 'all', year: 'all', top: true, mine: false, query: '' }; // survives navigation within the session
const EN_MONTH = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const NO_DATE = 'none'; // announced without a date: after all the years
const yearOf = (e) => (e.release.precision === 'none' ? NO_DATE : e.release.date.slice(0, 4));
/** Which world a title belongs to, impossible to miss: a solid strip in the world's colour with its name. */
const typeStrip = (type) => `<span class="soon__type">${icon(CATEGORY_MAP[type].icon, { size: 15 })}${CATEGORY_MAP[type].singular}</span>`;

function tile(e) {
  const { release: r, item } = e;
  const left = countdown(r);
  const art = poster({ category: e.type, title: e.title, poster: e.poster ?? (item || e.known ? null : 'none') }, { cls: 'poster--fill' });
  const badge = r.precision === 'day'
    ? `<span class="soon__date"><b class="num">${+r.date.slice(8, 10)}</b>${monthName(r.date)}</span>`
    : `<span class="soon__date">${dateLabel(r)}</span>`;
  const inside = `${art}<span class="soon__strip">${typeStrip(e.type)}${badge}</span>`; // under the poster, which stays whole
  const cover = item
    ? `<button type="button" class="tile__cover" data-action="open" data-cat="${item.category}" data-id="${esc(item.id)}" aria-label="${esc(displayTitle({ category: e.type, title: e.title }))}, לעמוד הפריט">${inside}</button>`
    : e.url ? `<a class="tile__cover" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer" aria-label="פרטים על ${esc(displayTitle({ category: e.type, title: e.title }))}, נפתח באתר חיצוני">${inside}</a>`
      : `<span class="tile__cover">${inside}</span>`;
  const act = item
    ? `<span class="soon__in">${icon('check', { size: 13 })}${item.status === 'future' ? 'מחכים לזה' : 'בבקלוג'}</span>${item.status === 'future' ? remindButton({ title: e.title, release: r, id: item.id }, { cls: 'soon__remind', label: 'תזכורת' }) : ''}`
    : `<button type="button" class="px-btn px-btn--sm soon__wait" data-action="wait" data-id="${esc(e.key)}" data-focus-key="wait-${esc(e.key)}" aria-label="מחכים לזה: ${esc(displayTitle({ category: e.type, title: e.title }))}">+ מחכים לזה</button>`;
  return `<article class="tile soon__tile" style="--sc:${TINT[e.type]};--tint:${TINT[e.type]}">
      ${cover}
      <div class="tile__body">
        <p class="tile__title"><bdi>${esc(displayTitle({ category: e.type, title: e.title }))}</bdi></p>
        ${e.sub.length ? `<p class="soon__sub"><bdi>${e.sub.map(esc).join('</bdi> · <bdi>')}</bdi></p>` : ''}
        <p class="soon__left">${left || (r.precision === 'none' ? 'הוכרז, מחכים לתאריך' : 'עוד בלי תאריך מדויק')}</p>
        ${act}
      </div>
    </article>`;
}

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

const grid = (list) => `<div class="tile-grid">${list.map(tile).join('')}</div>`;

/** Rows for the banner's board (its pixel font is Latin only). */
function boardRows({ mine, all }) {
  const top = all.filter((e) => e.rank <= 12).sort(byDate);
  const seen = new Set();
  return [...mine, ...top].filter((e) => e.release.precision === 'day' && !seen.has(e.key) && seen.add(e.key)).map((e) => ({
    day: e.release.date,
    type: e.type,
    title: (e.source ? itemTitle(e.source) : e.title).replace(/ – Season (\d+)$/, ' S$1').normalize('NFKD').replace(/[^A-Za-z0-9 :.+!?/-]/g, '').trim(),
    date: `${e.release.date.slice(8, 10)} ${EN_MONTH[+e.release.date.slice(5, 7) - 1]}`,
  })).filter((r) => r.title.length > 1).slice(0, 5).sort((a, b) => a.day.localeCompare(b.day));
}

export function mountSoon(root, { store, openEntity, releases }) {
  let data = buildSoon(store.getState(), releases.list());
  let rows = boardRows(data);
  let stopEmpty = () => {};
  root.innerHTML = `
    <div class="pagetop reveal" style="--tint:${TINT.soon}">
      <header class="banner banner--port" aria-label="נמל החלל">
        <canvas data-layer="bg" aria-hidden="true"></canvas><canvas data-layer="front" aria-hidden="true"></canvas>
        <div class="banner__spots" aria-hidden="true"></div>
      </header>
      <section class="pagehead">
        <div class="pagehead__id">
          <span class="pagehead__icon" aria-hidden="true"><img src="${pixelIcon('soon', 4)}" alt=""></span>
          <div><p class="eyebrow">נמל החלל · לוח המראות</p><h1 class="page-title">בקרוב</h1></div>
        </div>
        <p class="soon__next" data-ref="next"></p>
        <button type="button" class="px-btn px-btn--primary" data-action="add">+ הוספה ידנית</button>
      </section>
    </div>
    <div class="toolbar reveal">
      <label class="search">${icon('search', { size: 16 })}<span class="sr-only">חיפוש לפי שם</span>
        <input type="search" class="input" data-ref="q" placeholder="חיפוש בכל מה שעומד לצאת…" value="${esc(ui.query)}" autocomplete="off" dir="auto"></label>
      <div class="chips" data-ref="years" role="group" aria-label="שנה"></div>
      <div class="chips" data-ref="chips" role="group" aria-label="סוג"></div>
    </div>
    <div data-ref="mine"></div>
    <div class="jump" data-ref="jump" role="group" aria-label="קפיצה לחודש"></div>
    <div data-ref="list"></div>
    <footer class="soon__credits" data-ref="credits"></footer>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);

  function renderMine() {
    const { out } = data;
    const mine = data.mine.filter((e) => !ui.mine || ui.type === 'all' || e.type === ui.type);
    const first = data.mine.find((e) => e.release.precision === 'day');
    ref('next').innerHTML = first
      ? `<span>ההמראה הבאה שלך</span><b><bdi>${esc(first.title)}</bdi></b><span class="soon__nextleft">${countdown(first.release)} · ${dateLabel(first.release)}</span>`
      : '<span>עוד לא בחרת למה לחכות. "מחכים לזה" מוסיף לבקלוג עם ספירה לאחור.</span>';
    renderInto(ref('mine'), `
      ${out.length ? `<section class="block"><div class="block__head"><h2>כבר יצא!</h2><span class="block__count num">${out.length}</span></div>${outRows(out)}</section>` : ''}
      ${mine.length ? `<section class="block"><div class="block__head"><h2>הדברים שלי</h2><span class="block__count num">${mine.length}</span><span class="achsec__sub">מה שמחכים לו, ועונות חדשות של סדרות מהבקלוג</span></div>${grid(mine)}</section>` : ui.mine ? '<p class="soon__msg">עוד לא בחרת למה לחכות. "מחכים לזה" ליד כל כותר מוסיף אותו לכאן.</p>' : ''}`);
    hydratePosters(ref('mine'));
  }

  function renderList() {
    const q = ui.query.trim().toLocaleLowerCase();
    const matches = data.all.filter((e) => (ui.type === 'all' || e.type === ui.type) && (ui.year === 'all' || yearOf(e) === ui.year)
      && (q ? finds(e, q) : !ui.top || e.top));
    const count = (t, y = ui.year) => data.all.filter((e) => (t === 'all' || e.type === t) && (y === 'all' || yearOf(e) === y)).length;
    const years = [...new Set(data.all.map(yearOf))].sort(); // a word sorts after the numbers
    const chip = (attrs, on, html) => `<button type="button" class="chip ${on ? 'is-on' : ''}" ${attrs} aria-pressed="${on}">${html}</button>`;
    renderInto(ref('years'), ['all', ...years].map((y) => chip(`data-action="year" data-year="${y}" data-focus-key="year-${y}"`, ui.year === y,
      `${y === 'all' ? 'כל השנים' : y === NO_DATE ? 'בלי תאריך' : `<b class="soon__year">${y}</b>`} <span class="num">${count(ui.type, y)}</span>`)).join(''));
    renderInto(ref('chips'), `
      ${chip('data-action="only-mine" data-focus-key="only-mine"', ui.mine, `${icon('hourglass', { size: 13 })}רק מה שמחכים לו <span class="num">${data.mine.length}</span>`)}
      ${['all', ...RELEASE_TYPES].map((t) => chip(`style="--tint:${TINT[t] ?? 'var(--ember)'}" data-action="type" data-type="${t}" data-focus-key="type-${t}"`, ui.type === t,
        `${t === 'all' ? '' : `<span class="soon__chipicon">${icon(CATEGORY_MAP[t].icon, { size: 15 })}</span>`}${t === 'all' ? 'הכול' : CATEGORY_MAP[t].label} <span class="num">${count(t)}</span>`)).join('')}
      ${chip('data-action="top" data-focus-key="top" title="רק הכותרים המוכרים ביותר מכל סוג"', ui.top && !q, `${icon('star', { size: 13 })}רק הבולטים`)}`);
    if (ui.mine) { // only the block above
      stopEmpty(); stopEmpty = () => {};
      ref('list').innerHTML = ''; ref('jump').innerHTML = '';
      return;
    }

    // The coming year is split into months; later years are one section each, exact dates first.
    const near = String(new Date().getFullYear() + 1);
    const isExact = (e) => ['day', 'month'].includes(e.release.precision);
    const groups = new Map();
    const short = new Map(); // what the jump button says
    const put = (title, e) => { if (!groups.has(title)) groups.set(title, []); groups.get(title).push(e); };
    for (const e of [...matches].sort(byDate)) if (yearOf(e) <= near && isExact(e)) {
      const title = `${monthName(e.release.date)} ${yearOf(e)}`;
      short.set(title, monthName(e.release.date));
      put(title, e);
    }
    for (const y of years) {
      const rest = matches.filter((e) => yearOf(e) === y && (y > near || !isExact(e)));
      const title = y === NO_DATE ? 'בלי תאריך' : y > near ? y : `עוד ב-${y}, בלי תאריך מדויק`;
      short.set(title, y > near ? title : `${y} בלי תאריך`);
      rest.filter(isExact).sort(byDate).forEach((e) => put(title, e));
      rest.filter((e) => !isExact(e)).sort((x, z) => x.rank - z.rank).forEach((e) => put(title, e));
    }
    const section = (title, list, i) => `<section class="block" data-group="${i}"><div class="block__head"><h2>${title}</h2><span class="block__count num">${list.length}</span></div>${grid(list)}</section>`;
    const { status } = releases.info();
    let html = [...groups].map(([title, list], i) => section(title, list, i)).join('');
    if (!html) {
      html = data.all.length ? emptyScene('search', '<button type="button" class="btn btn--ghost" data-action="clear">ניקוי סינון</button>')
        : status === 'loading' ? '<p class="soon__msg"><span class="spinner"></span>טוען את לוח ההמראות…</p>'
          : '<p class="soon__msg">לא הצלחתי לטעון את הרשימה. <button type="button" class="link-btn" data-action="retry">לנסות שוב</button></p>';
    }
    const twice = (name) => [...short.values()].filter((x) => x === name).length > 1; // this December and the next
    renderInto(ref('jump'), groups.size > 1 ? [...groups.keys()].map((title, i) => `<button type="button" class="chip" data-action="jump" data-to="${i}" data-focus-key="jump-${esc(title)}" aria-label="אל ${esc(title)}">${twice(short.get(title)) ? title : short.get(title)}</button>`).join('') : '');
    stopEmpty();
    renderInto(ref('list'), html);
    ref('list').className = 'soon__months';
    stopEmpty = mountEmpty(ref('list'));
    hydratePosters(ref('list'));
  }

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
    rows = boardRows(data);
    renderMine(); renderList(); renderCredits();
  }

  async function onClick(ev) {
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const { action, id } = el.dataset;
    if (action === 'wait') {
      const r = [...data.all, ...data.mine].find((e) => e.key === id)?.source;
      if (!r) return;
      const item = store.addItem(toItem(r));
      toast(`"${r.title}" נוסף ל${CATEGORY_MAP[r.type].label} כ"עתידי"`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
    } else if (action === 'open') openEntity(el.dataset.cat, id);
    else if (action === 'release-out') moveOut(store, id);
    else if (action === 'jump') root.querySelector(`[data-group="${el.dataset.to}"]`)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    else if (action === 'only-mine') { ui.mine = !ui.mine; renderMine(); renderList(); }
    else if (action === 'type') { ui.type = el.dataset.type; if (ui.mine) renderMine(); renderList(); }
    else if (action === 'year') { ui.year = el.dataset.year; renderList(); }
    else if (action === 'top') { ui.top = ui.query ? true : !ui.top; ui.query = ''; ref('q').value = ''; renderList(); }
    else if (action === 'clear') { Object.assign(ui, { type: 'all', year: 'all', query: '', top: true }); ref('q').value = ''; renderList(); }
    else if (action === 'retry') { el.disabled = true; releases.refresh({ force: true }); }
    else if (action === 'add') {
      const res = await itemDialog({ category: ui.type === 'all' ? 'games' : ui.type, status: 'future', media: store.getState().media, releases: releases.list() });
      if (res?.action === 'save') { const item = store.addItem(res.data); toast(`"${displayTitle(item)}" נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success' }); }
    }
  }
  const onSearch = debounce((v) => { ui.query = v; renderList(); }, 150);
  const onInput = (ev) => { if (ev.target.dataset.ref === 'q') onSearch(ev.target.value); };
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  render();
  const stopBanner = mountBanner(root.querySelector('.banner'), createPort(() => rows), { say, extras: { chiptune } });
  const unsubscribe = releases.subscribe(render);
  releases.refresh();

  return {
    update: render,
    destroy() {
      onSearch.cancel();
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      unsubscribe(); stopBanner(); stopEmpty();
    },
  };
}

// ---------- Shared with the dashboard ----------
export function moveOut(store, id) {
  const item = store.updateItem(id, { status: 'planned' });
  if (item) toast(`"${displayTitle(item)}" עבר ל"בתכנון"`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.updateItem(id, { status: 'future' }) });
}

function outRows(list) {
  return `<ul class="soonbox__list px-frame soonbox">${list.map((e) => `<li style="--tint:${TINT[e.type]}">
      ${poster(e.item)}
      <a class="soonbox__main" href="#/c/${e.item.category}" data-action="open" data-cat="${e.item.category}" data-id="${esc(e.item.id)}"><b><bdi>${esc(displayTitle({ category: e.type, title: e.title }))}</bdi></b><span>יצא ב-${dateLabel(e.release)}</span></a>
      <button type="button" class="px-btn px-btn--sm px-btn--primary" data-action="release-out" data-id="${esc(e.item.id)}">להעביר לבתכנון</button></li>`).join('')}</ul>`;
}

/** The dashboard's block: what just came out and the next three things to wait for. */
export function soonBlock(state, releases) {
  const { mine, out } = buildSoon(state, releases.list());
  const next = mine.filter((e) => e.release.precision === 'day').slice(0, 3);
  if (!next.length && !out.length) return '';
  return `<div class="block__head"><h2>בקרוב</h2><a class="link-btn" href="#/soon">ללוח המלא</a></div>
    ${out.length ? outRows(out) : ''}
    ${next.length ? `<div class="soonnext">${next.map((e) => `<a class="soonnext__card px-frame" href="#/soon" style="--tint:${TINT[e.type]}">
      ${poster({ category: e.type, title: e.title, poster: e.poster ?? (e.item || e.known ? null : 'none') })}
      <span class="soonbox__main">${typeStrip(e.type)}<b><bdi>${esc(displayTitle({ category: e.type, title: e.title }))}</bdi></b>${e.sub[0] && e.type === 'tv' ? `<span>${esc(e.sub[0])}</span>` : ''}<span class="soon__nextleft">${countdown(e.release)}</span><span>${dateLabel(e.release)}</span></span></a>`).join('')}</div>` : ''}`;
}
