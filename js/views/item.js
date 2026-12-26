// The page of a single item (or Star Wars title): big poster, summary, trailer, rating, progress and notes.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP, STATUS_MAP, PRIORITY_MAP } from '../data/constants.js';
import { esc, renderInto, debounce } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { poster, hydratePosters, statusSelect, priorityBadge } from '../ui/components.js';
import { itemDialog, swDialog } from '../ui/dialogs.js';
import { remindButton } from '../ui/calendar.js';
import { toast } from '../ui/toast.js';
import { progressLine } from '../ui/progressDialog.js';
import { itemTime, timeText, formatExact } from '../data/time.js';
import { posterShape } from '../data/posters.js';
import { countdown, dateLabel, daysUntil, isOut, seasonNews } from '../data/releases.js';
import { hasAbout, lookupAbout, savedAbout } from '../data/about.js';
import { parseSeriesTitle, seasonCount } from '../data/episodes.js';
import { savedTracks, lookupTracks } from '../data/tracks.js';
import { albumsBy, joinAlbum, splitAlbum } from '../data/artists.js';
import { hasWatch, searchUrl, whereToWatch } from '../data/watch.js';
import { plain } from '../data/wiki.js';
import { franchiseHref, worldOf } from '../data/franchises.js';
import { TINT, pixelIcon, worldLogo } from '../pixel/theme.js';

export const categoryHref = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);
const TRAILER = { movies: 'trailer', tv: 'trailer', games: 'game trailer', starwars: 'trailer' };

/** An item or a Star Wars title by id, with its category. */
export function findEntity(state, id) {
  const item = state.items.find((i) => i.id === id);
  if (item) return item;
  const sw = state.starWars.find((t) => t.id === id);
  return sw ? { ...sw, category: 'starwars' } : null;
}

const day = (iso) => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });

export function mountItem(root, { store, params, toggleDone, progress, releases }) {
  const { id } = params;
  const entity = () => findEntity(store.getState(), id);
  let aboutState = ''; // '' | loading | failed
  let tracksState = ''; // the same
  let gone = false;
  let watch = null; // { title, state: 'loading' | 'failed' | 'done', found }
  let more = null; // { artist, state, list, all }

  const first = entity();
  const isSw = first.category === 'starwars';
  const cat = CATEGORY_MAP[first.category];
  root.innerHTML = `
    <div class="ipage" style="--tint:${TINT[cat.id]}">
      <a class="ipage__back" href="${categoryHref(cat.id)}">${icon('chevronRight', { size: 16 })}<img src="${pixelIcon(cat.id)}" alt="" width="18" height="18"><span>${cat.label}</span></a>
      <section class="ipage__hero px-frame" data-ref="hero"></section>
      <div data-ref="season"></div>
      <section class="ipage__box px-frame" data-ref="watch" hidden></section>
      <section class="ipage__box px-frame" data-ref="tracks" ${first.category === 'albums' ? '' : 'hidden'}></section>
      <div class="ipage__cols">
        <section class="ipage__box px-frame" data-ref="about" ${hasAbout(first) ? '' : 'hidden'}></section>
        <section class="ipage__box px-frame">
          <h2>ההערות שלי</h2>
          <textarea class="input" data-ref="notes" rows="5" maxlength="5000" dir="auto" aria-label="ההערות שלי" placeholder="מה חשוב לזכור? מי המליץ? איפה עצרתי?"></textarea>
          <p class="ipage__saved" data-ref="saved" role="status"></p>
        </section>
      </div>
      <section class="ipage__box px-frame" data-ref="more" hidden></section>
    </div>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  const notes = ref('notes');
  notes.value = first.notes;

  function heroHTML(e, state) {
    const done = e.status === (isSw ? 'watched' : 'completed');
    const time = done || e.status === 'abandoned' ? null : itemTime(e, state.media);
    const watching = e.status === 'watching';
    const world = isSw ? null : worldOf(e);
    const facts = [
      isSw ? ['יצא לראשונה', e.released.slice(0, 4)] : null,
      e.release && e.status === 'future' ? ['יציאה', `${dateLabel(e.release)}${isOut(e.release) ? ' · כבר יצא!' : countdown(e.release) ? ` · ${countdown(e.release)}` : ''}`] : null,
      time && time.left > 0 ? [time.left < time.total ? 'נשאר' : 'משך', `${time.rough ? 'בערך ' : ''}${timeText(e.category, time)}`] : null,
      seasonCount(e, state.media) && !(isSw && e.seasons.length > 1) ? ['עונות', String(seasonCount(e, state.media))] : null,
      savedTracks(state, e)?.list.length ? ['שירים', String(savedTracks(state, e).list.length)] : null,
      e.completedAt ? ['הושלם', day(e.completedAt)] : null,
    ].filter(Boolean);
    const controls = isSw
      ? `<button type="button" class="px-btn ${watching ? 'is-on' : ''}" data-action="watching" data-focus-key="watching" aria-pressed="${watching}">${icon('play', { size: 14 })}<span>${watching ? 'צופה עכשיו' : 'להתחיל לצפות'}</span></button>`
      : `${statusSelect(e)}${priorityBadge(e.priority)}`;
    const seasons = isSw && e.format === 'series' && e.seasons.length > 1 ? `<div class="seasons" role="group" aria-label="עונות">
      ${e.seasons.map((on, i) => `<button type="button" class="season ${on ? 'season--on' : ''}" data-action="season" data-index="${i}" data-focus-key="season-${i}" aria-pressed="${on}" aria-label="עונה ${i + 1}">${i + 1}</button>`).join('')}
      <span class="seasons__count">${e.seasons.filter(Boolean).length}/${e.seasons.length} עונות</span></div>` : '';
    const rating = isSw ? '' : `<div class="ipage__rate" role="group" aria-label="הדירוג שלי"><span class="ipage__label">הדירוג שלי${e.rating ? ` · <b class="num">${e.rating}/10</b>` : ''}</span>
      <span class="ipage__stars">${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button type="button" class="${n <= (e.rating ?? 0) ? 'on' : ''}" data-action="rate" data-n="${n}" data-focus-key="rate-${n}" aria-label="${n} מתוך 10" aria-pressed="${n === e.rating}">${icon('star', { size: 20, fill: n <= (e.rating ?? 0) })}</button>`).join('')}</span></div>`;
    const trailer = TRAILER[cat.id] ? `<a class="px-btn" href="https://www.youtube.com/results?${new URLSearchParams({ search_query: `${e.title} ${TRAILER[cat.id]}` })}" target="_blank" rel="noopener noreferrer">${icon('play', { size: 14 })}<span>טריילר ביוטיוב</span></a>` : '';
    return `
      <div class="ipage__poster ipage__poster--${posterShape(e.category)}">${poster(e, { cls: 'poster--fill', large: true })}</div>
      <div class="ipage__main">
        <span class="soon__type">${icon(isSw ? (e.format === 'series' ? 'tv' : 'film') : cat.icon, { size: 15 })}${isSw ? (e.format === 'series' ? 'סדרה' : 'סרט') : cat.singular}</span>
        <h1 class="ipage__title"><bdi>${esc(displayTitle(e))}</bdi></h1>
        ${world ? `<a class="ipage__world" href="${franchiseHref(world.id)}" style="--tint:${TINT[world.id]}">${worldLogo(world.id)}חלק מ${/^[a-z]/i.test(world.label) ? '-' : ''}${world.label}</a>` : ''}
        <div class="ipage__status">${controls}</div>
        ${facts.length ? `<dl class="ipage__facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
        ${seasons}
        ${isSw || e.status === 'future' ? '' : progressLine(e)}
        ${rating}
        <div class="ipage__acts">
          <button type="button" class="px-btn px-btn--primary" data-action="done" data-focus-key="done" aria-pressed="${done}">${icon('check', { size: 15 })}<span>${done ? (isSw ? 'נצפה · ביטול' : 'הושלם · ביטול') : isSw ? 'סמן כנצפה' : 'סמן כהושלם'}</span></button>
          ${trailer}
          ${!isSw && e.status === 'future' ? remindButton({ title: displayTitle(e), release: e.release, id: e.id }, { cls: 'px-btn' }) : ''}
          <button type="button" class="px-btn" data-action="edit" data-focus-key="edit">${icon('pencil', { size: 14 })}<span>עריכה</span></button>
        </div>
      </div>`;
  }

  function seasonHTML(e, state) {
    const n = seasonNews(state, releases.list()).get(id);
    if (!n) return '';
    const out = isOut(n.release);
    const name = parseSeriesTitle(e.title).name;
    const back = !isSw && e.status === 'completed' && out;
    return `<section class="ipage__season px-frame">
      <span class="ipage__seasonnum num" aria-hidden="true">S${n.season}</span>
      <p><b>עונה ${n.season} ${out ? 'כבר יצאה' : 'בדרך'}</b><span>${dateLabel(n.release)}${!out && countdown(n.release) ? ` · ${countdown(n.release)}` : ''}</span></p>
      ${out ? '' : remindButton({ title: `${name} עונה ${n.season}`, release: n.release, id: `${id}-s${n.season}` })}
      ${back ? '<button type="button" class="px-btn px-btn--sm px-btn--primary" data-action="rewatch">להחזיר לרשימת הצפייה</button>' : ''}</section>`;
  }

  function aboutHTML(e, state) {
    const a = savedAbout(state, e);
    const body = a?.text
      ? `<p dir="auto">${esc(a.text)}</p>${a.url ? `<a class="link-btn" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">עוד ב-${esc(a.src)} ${icon('external', { size: 12 })}</a>` : ''}`
      : a ? '<p class="muted">לא נמצא תקציר לכותר הזה.</p>'
        : aboutState === 'failed' ? '<p class="muted">אין חיבור כרגע. <button type="button" class="link-btn" data-action="about">לנסות שוב</button></p>'
          : '<p class="muted"><span class="spinner"></span> מחפש תקציר…</p>';
    return `<h2>על מה זה</h2>${body}`;
  }

  async function loadAbout() {
    const e = entity();
    if (!e || !hasAbout(e) || savedAbout(store.getState(), e) || aboutState === 'loading') return;
    aboutState = 'loading';
    try { await lookupAbout(store, e); aboutState = ''; } catch { aboutState = 'failed'; }
    if (!gone) renderAbout();
  }
  function renderAbout() {
    const e = entity();
    if (e) renderInto(ref('about'), aboutHTML(e, store.getState()));
  }

  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function tracksHTML(e, state) {
    const list = savedTracks(state, e)?.list;
    if (list?.length) {
      const known = list.filter(([, s]) => s > 0);
      const total = known.length === list.length ? ` · ${formatExact(known.reduce((a, [, s]) => a + s, 0) / 60)}` : '';
      return `<h2>השירים באלבום <span class="tracks__sum">${list.length === 1 ? 'שיר אחד' : `${list.length} שירים`}${total}</span></h2>
        <ol class="tracks" dir="ltr">${list.map(([name, s], i) => `<li><span class="tracks__n num">${i + 1}</span><bdi>${esc(name)}</bdi>${s ? `<span class="tracks__t num">${clock(s)}</span>` : ''}</li>`).join('')}</ol>`;
    }
    const note = list ? 'לא נמצאה רשימת שירים לאלבום הזה. כדאי לבדוק שהשם כתוב כמו "אלבום – אמן".'
      : tracksState === 'failed' ? 'לא הצלחנו להביא את השירים כרגע. <button type="button" class="link-btn" data-action="tracks">לנסות שוב</button>'
        : '<span class="spinner"></span> מחפש את רשימת השירים…';
    return `<h2>השירים באלבום</h2><p class="muted">${note}</p>`;
  }
  async function loadTracks() {
    const e = entity();
    if (e?.category !== 'albums' || savedTracks(store.getState(), e) || tracksState) return;
    tracksState = 'loading';
    try { await lookupTracks(store, e); tracksState = ''; } catch { tracksState = 'failed'; }
    if (!gone) render();
  }

  // ---------- Where to watch ----------
  function renderWatch() {
    const e = entity();
    if (!e || !hasWatch(e)) return;
    const chips = (label, names) => (names.length ? `<div class="watch__row"><span class="watch__kind">${label}</span><ul class="watch__list">${names.map((n) => `<li>${n.logo ? `<img src="${esc(n.logo)}" alt="" width="36" height="36" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<bdi>${esc(n.name)}</bdi></li>`).join('')}</ul></div>` : '');
    const f = watch?.found;
    // Nothing to say about a film that isn't out yet, or when the data can't be reached.
    ref('watch').hidden = !watch || watch.state === 'failed' || (watch.state === 'done' && !f && e.status === 'future');
    renderInto(ref('watch'), `<h2>איפה לצפות <span class="tracks__sum">בישראל</span></h2>${watch?.state === 'loading' ? '<p class="muted"><span class="spinner"></span> בודק…</p>'
      : f ? `${chips('במנוי', f.stream)}${chips('השכרה או קנייה', f.store)}
        <p class="watch__src">${f.year ? `לפי הגרסה מ-${f.year}. ` : ''}המידע מ-JustWatch ומתעדכן פעם ביום. <a class="link-btn" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">מחירים ופרטים ${icon('external', { size: 12 })}</a></p>`
        : `<p class="muted">לא מצאנו את זה בשירותים שפועלים בישראל. <a class="link-btn" href="${esc(searchUrl(e))}" target="_blank" rel="noopener noreferrer">חיפוש ב-JustWatch ${icon('external', { size: 12 })}</a></p>`}`);
  }
  async function loadWatch() {
    const e = entity();
    if (!e || !hasWatch(e) || watch?.title === e.title) return;
    const mine = { title: e.title, state: 'loading', found: null };
    watch = mine;
    try { mine.found = await whereToWatch(e); mine.state = 'done'; } catch { mine.state = 'failed'; }
    if (!gone && watch === mine) renderWatch();
  }

  // ---------- More by the same artist ----------
  const MORE = 12;
  function renderMore() {
    ref('more').hidden = !more || more.state === 'failed' || (more.state === 'done' && !more.list.length);
    if (ref('more').hidden) return;
    const mine = new Map(store.getState().items.filter((i) => i.category === 'albums').map((i) => { const a = splitAlbum(i.title); return [`${plain(a.album)}|${plain(a.artist)}`, i.id]; }));
    const card = (a) => {
      const own = mine.get(`${plain(a.name)}|${plain(more.artist)}`);
      const inside = `<span class="more__cover">${icon('disc', { size: 26 })}<img src="${esc(a.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span><b><bdi>${esc(a.name)}</bdi></b><small class="num">${esc(a.year)}</small>`;
      return `<li>${own ? `<a class="more__main" href="#/i/${encodeURIComponent(own)}">${inside}</a><span class="more__own">${icon('check', { size: 13 })} ברשימה</span>`
        : `<div class="more__main">${inside}</div><button type="button" class="px-btn px-btn--sm" data-action="add-album" data-name="${esc(a.name)}" data-focus-key="add-${esc(a.name)}" aria-label="הוספה לרשימה: ${esc(a.name)}">+ הוספה</button>`}</li>`;
    };
    const list = more.all ? more.list : more.list.slice(0, MORE);
    renderInto(ref('more'), `<h2>עוד של <bdi>${esc(more.artist)}</bdi></h2>${more.state === 'loading' ? '<p class="muted"><span class="spinner"></span> מחפש אלבומים…</p>'
      : `<ul class="more">${list.map(card).join('')}</ul>${more.list.length > list.length ? `<button type="button" class="px-btn px-btn--sm" data-action="more-all">כל ${more.list.length} האלבומים</button>` : ''}`}`);
  }
  async function loadMore() {
    const e = entity();
    if (e?.category !== 'albums') return;
    const { album, artist } = splitAlbum(e.title);
    if (more?.title === e.title) return;
    if (!artist) { more = null; return; }
    const mine = { title: e.title, artist, state: 'loading', list: [], all: false };
    more = mine;
    try { mine.list = (await albumsBy(artist) ?? []).filter((a) => plain(a.name) !== plain(album)); mine.state = 'done'; } catch { mine.state = 'failed'; }
    if (!gone && more === mine) renderMore();
  }
  function addAlbum(name) {
    const item = store.addItem({ category: 'albums', title: joinAlbum(name, more.artist) });
    toast(`"${displayTitle(item)}" נוסף לאלבומים`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
  }

  let last = '';
  function render() {
    const state = store.getState();
    const e = entity();
    if (!e || (e.category === 'starwars') !== isSw) { if (!gone) { gone = true; location.replace(categoryHref(cat.id)); } return; }
    const html = heroHTML(e, state);
    if (html !== last) { last = html; renderInto(ref('hero'), html); hydratePosters(ref('hero')); }
    renderInto(ref('season'), seasonHTML(e, state));
    if (e.category === 'albums') renderInto(ref('tracks'), tracksHTML(e, state));
    renderAbout();
    if (document.activeElement !== notes) notes.value = e.notes;
    loadAbout();
    loadTracks();
    loadWatch();
    loadMore();
    renderWatch();
    if (e.category === 'albums') renderMore();
  }

  function saveNotes() {
    const e = entity();
    if (!e || e.notes === notes.value.trim()) return;
    if (isSw) store.updateSwTitle(id, { notes: notes.value }); else store.updateItem(id, { notes: notes.value });
    ref('saved').textContent = 'נשמר';
  }
  const saveSoon = debounce(() => { if (!gone) saveNotes(); }, 900);
  const onNotes = () => { ref('saved').textContent = ''; saveSoon(); };

  function remove() {
    const out = isSw ? store.removeSwTitle(id) : store.removeItem(id);
    if (!out) return;
    toast(`"${displayTitle(out.removed)}" נמחק`, { actionLabel: 'ביטול', onAction: () => (isSw ? store.restoreSwTitle : store.restoreItem)(out.removed, out.index) });
  }

  async function edit() {
    const e = entity();
    saveNotes();
    const res = isSw ? await swDialog({ title: e }) : await itemDialog({ item: entity(), media: store.getState().media, releases: releases.list() });
    if (res?.action === 'delete') remove();
    else if (res?.action === 'save') {
      const before = e.category;
      const next = isSw ? store.updateSwTitle(id, res.data) : store.updateItem(id, res.data);
      if (!isSw && next?.category !== before) window.dispatchEvent(new HashChangeEvent('hashchange')); // another world: rebuild the page
    }
  }

  function onClick(ev) {
    const el = ev.target.closest('[data-action]');
    if (!el || el.tagName === 'SELECT') return;
    const { action } = el.dataset;
    if (action === 'done') toggleDone(isSw ? 'sw' : 'item', id);
    else if (action === 'watching') store.toggleSwWatching(id);
    else if (action === 'season') store.toggleSwSeason(id, Number(el.dataset.index));
    else if (action === 'rate') { const n = Number(el.dataset.n); store.updateItem(id, { rating: entity().rating === n ? null : n }); }
    else if (action === 'progress') progress.edit(id);
    else if (action === 'progress-bump') progress.bump(id);
    else if (action === 'edit') edit();
    else if (action === 'about') { aboutState = ''; loadAbout(); renderAbout(); }
    else if (action === 'add-album') addAlbum(el.dataset.name);
    else if (action === 'more-all') { more.all = true; renderMore(); }
    else if (action === 'tracks') { tracksState = ''; render(); }
    else if (action === 'rewatch') { const before = entity(); store.updateItem(id, { status: 'to_watch' }); toast(`"${entity().title}" חזר לרשימת הצפייה`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.revertStatus(before) }); }
  }
  const onChange = (ev) => {
    if (ev.target.dataset.action === 'quick-status') store.updateItem(id, { status: ev.target.value });
    else if (ev.target === notes) saveNotes();
  };
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  notes.addEventListener('input', onNotes);
  render();
  const unsubscribe = releases.subscribe(render);

  return {
    update: render,
    updateMedia: render,
    openEditor: edit,
    /** `replaced`: the data was reset or restored, so what is typed here belongs to the old list. */
    destroy({ replaced = false } = {}) {
      if (!gone && !replaced) saveNotes();
      gone = true;
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      unsubscribe();
    },
  };
}
