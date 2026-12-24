// "Coming soon": upcoming films, series and games by month, with what the user waits for on top.

import { CATEGORY_MAP } from '../data/constants.js';
import { buildSoon, byDate, countdown, dateLabel, itemTitle, monthName, toItem, RELEASE_TYPES } from '../data/releases.js';
import { esc, renderInto, debounce } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { poster, hydratePosters } from '../ui/components.js';
import { itemDialog } from '../ui/dialogs.js';
import { toast } from '../ui/toast.js';
import { say, chiptune } from '../ui/dialogue.js';
import { mountBanner } from '../pixel/banner.js';
import { createPort } from '../pixel/port.js';
import { emptyScene, mountEmpty } from '../pixel/empties.js';
import { TINT, pixelIcon } from '../pixel/theme.js';

const TOP = 40; // "highlights": the best-known titles of each type
const ui = { type: 'all', top: true, query: '' }; // survives navigation within the session
const EN_MONTH = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function tile(e) {
  const { release: r, item } = e;
  const left = countdown(r);
  const art = poster({ category: e.type, title: e.title, poster: e.poster ?? (item ? null : 'none') }, { cls: 'poster--fill' });
  const badge = r.precision === 'day'
    ? `<span class="soon__date"><b class="num">${+r.date.slice(8, 10)}</b>${monthName(r.date)}</span>`
    : `<span class="soon__date">${dateLabel(r)}</span>`;
  const cover = item
    ? `<button type="button" class="tile__cover" data-action="open" data-cat="${item.category}" data-id="${esc(item.id)}" aria-label="עריכה: ${esc(e.title)}">${art}${badge}</button>`
    : e.url ? `<a class="tile__cover" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer" aria-label="פרטים על ${esc(e.title)}, נפתח באתר חיצוני">${art}${badge}</a>`
      : `<span class="tile__cover">${art}${badge}</span>`;
  const act = item
    ? `<span class="soon__in">${icon('check', { size: 13 })}${item.status === 'future' ? 'מחכים לזה' : 'בבקלוג'}</span>`
    : `<button type="button" class="px-btn px-btn--sm soon__wait" data-action="wait" data-id="${esc(e.key)}" data-focus-key="wait-${esc(e.key)}" aria-label="מחכים לזה: ${esc(e.title)}">+ מחכים לזה</button>`;
  return `<article class="tile soon__tile" style="--sc:${TINT[e.type]};--tint:${TINT[e.type]}">
      ${cover}
      <div class="tile__body">
        <p class="tile__title"><bdi>${esc(e.title)}</bdi></p>
        ${e.sub.length ? `<p class="soon__sub"><bdi>${e.sub.map(esc).join('</bdi> · <bdi>')}</bdi></p>` : ''}
        <p class="soon__left"><img src="${pixelIcon(e.type, 1)}" alt="${CATEGORY_MAP[e.type].singular}" width="9" height="9"> ${left || 'עוד בלי תאריך מדויק'}</p>
        ${act}
      </div>
    </article>`;
}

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
      <header class="banner" aria-label="נמל החלל">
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
    <div data-ref="mine"></div>
    <div class="toolbar reveal">
      <label class="search">${icon('search', { size: 16 })}<span class="sr-only">חיפוש לפי שם</span>
        <input type="search" class="input" data-ref="q" placeholder="חיפוש בכל מה שעומד לצאת…" value="${esc(ui.query)}" autocomplete="off" dir="auto"></label>
      <div class="chips" data-ref="chips"></div>
    </div>
    <div data-ref="list"></div>
    <footer class="soon__credits" data-ref="credits"></footer>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);

  function renderMine() {
    const { mine, out } = data;
    const first = mine.find((e) => e.release.precision === 'day');
    ref('next').innerHTML = first
      ? `<span>ההמראה הבאה שלך</span><b><bdi>${esc(first.title)}</bdi></b><span class="soon__nextleft">${countdown(first.release)} · ${dateLabel(first.release)}</span>`
      : '<span>עוד לא בחרת למה לחכות. "מחכים לזה" מוסיף לבקלוג עם ספירה לאחור.</span>';
    renderInto(ref('mine'), `
      ${out.length ? `<section class="block"><div class="block__head"><h2>כבר יצא!</h2><span class="block__count num">${out.length}</span></div>${outRows(out)}</section>` : ''}
      ${mine.length ? `<section class="block"><div class="block__head"><h2>הדברים שלי</h2><span class="block__count num">${mine.length}</span><span class="achsec__sub">מה שמחכים לו, ועונות חדשות של סדרות מהבקלוג</span></div>${grid(mine)}</section>` : ''}`);
    hydratePosters(ref('mine'));
  }

  function renderList() {
    const q = ui.query.trim().toLocaleLowerCase();
    const matches = data.all.filter((e) => (ui.type === 'all' || e.type === ui.type)
      && (q ? `${e.title} ${e.source.original}`.toLocaleLowerCase().includes(q) : !ui.top || e.rank <= TOP));
    const count = (t) => data.all.filter((e) => t === 'all' || e.type === t).length;
    const chip = (attrs, on, html) => `<button type="button" class="chip ${on ? 'is-on' : ''}" ${attrs} aria-pressed="${on}">${html}</button>`;
    renderInto(ref('chips'), `
      ${['all', ...RELEASE_TYPES].map((t) => chip(`data-action="type" data-type="${t}" data-focus-key="type-${t}"`, ui.type === t,
        `${t === 'all' ? '' : `<img src="${pixelIcon(t, 1)}" alt="" width="9" height="9">`}${t === 'all' ? 'הכול' : CATEGORY_MAP[t].label} <span class="num">${count(t)}</span>`)).join('')}
      ${chip('data-action="top" data-focus-key="top" title="רק הכותרים המוכרים ביותר מכל סוג"', ui.top && !q, `${icon('star', { size: 13 })}רק הבולטים`)}`);

    const exact = matches.filter((e) => ['day', 'month'].includes(e.release.precision)).sort(byDate);
    const loose = matches.filter((e) => !['day', 'month'].includes(e.release.precision)).sort((a, b) => a.rank - b.rank);
    const months = new Map();
    for (const e of exact) { const k = e.release.date.slice(0, 7); if (!months.has(k)) months.set(k, []); months.get(k).push(e); }
    const section = (title, list) => `<section class="block"><div class="block__head"><h2>${title}</h2><span class="block__count num">${list.length}</span></div>${grid(list)}</section>`;
    const { status } = releases.info();
    let html = [...months].map(([k, list]) => section(`${monthName(`${k}-01`)} ${k.slice(0, 4)}`, list)).join('') + (loose.length ? section('עוד בלי תאריך מדויק', loose) : '');
    if (!html) {
      html = data.all.length ? emptyScene('search', '<button type="button" class="btn btn--ghost" data-action="clear">ניקוי סינון</button>')
        : status === 'loading' ? '<p class="soon__msg"><span class="spinner"></span>טוען את לוח ההמראות…</p>'
          : '<p class="soon__msg">לא הצלחתי לטעון את הרשימה. <button type="button" class="link-btn" data-action="retry">לנסות שוב</button></p>';
    }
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
      const r = data.all.find((e) => e.key === id)?.source;
      if (!r) return;
      const item = store.addItem(toItem(r));
      toast(`"${r.title}" נוסף ל${CATEGORY_MAP[r.type].label} כ"עתידי"`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
    } else if (action === 'open') openEntity(el.dataset.cat, id);
    else if (action === 'release-out') moveOut(store, id);
    else if (action === 'type') { ui.type = el.dataset.type; renderList(); }
    else if (action === 'top') { ui.top = ui.query ? true : !ui.top; ui.query = ''; ref('q').value = ''; renderList(); }
    else if (action === 'clear') { Object.assign(ui, { type: 'all', query: '', top: true }); ref('q').value = ''; renderList(); }
    else if (action === 'retry') { el.disabled = true; releases.refresh({ force: true }); }
    else if (action === 'add') {
      const res = await itemDialog({ category: ui.type === 'all' ? 'games' : ui.type, status: 'future', media: store.getState().media });
      if (res?.action === 'save') { const item = store.addItem(res.data); toast(`"${item.title}" נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success' }); }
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
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      unsubscribe(); stopBanner(); stopEmpty();
    },
  };
}

// ---------- Shared with the dashboard ----------
export function moveOut(store, id) {
  const item = store.updateItem(id, { status: 'planned' });
  if (item) toast(`"${item.title}" עבר ל"בתכנון"`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.updateItem(id, { status: 'future' }) });
}

function outRows(list) {
  return `<ul class="soonbox__list px-frame soonbox">${list.map((e) => `<li style="--tint:${TINT[e.type]}">
      ${poster(e.item)}
      <a class="soonbox__main" href="#/c/${e.item.category}" data-action="open" data-cat="${e.item.category}" data-id="${esc(e.item.id)}"><b><bdi>${esc(e.title)}</bdi></b><span>יצא ב-${dateLabel(e.release)}</span></a>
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
      ${poster({ category: e.type, title: e.title, poster: e.poster ?? (e.item ? null : 'none') })}
      <span class="soonbox__main"><b><bdi>${esc(e.title)}</bdi></b>${e.sub[0] && e.type === 'tv' ? `<span>${esc(e.sub[0])}</span>` : ''}<span class="soon__nextleft">${countdown(e.release)}</span><span>${dateLabel(e.release)}</span></span></a>`).join('')}</div>` : ''}`;
}
