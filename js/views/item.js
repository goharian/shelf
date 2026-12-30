// The page of a single item (or Star Wars title): big poster, summary, trailer, rating, progress and notes.
// A franchise title has the same page before it is in the list (#/t/world/title): then it is a guest, without rating and notes.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP, STATUS_MAP, PRIORITY_MAP } from '../data/constants.js';
import { esc, renderInto, debounce, quoted, textDir } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { poster, hydratePosters, statusSelect, priorityBadge } from '../ui/components.js';
import { itemDialog, swDialog } from '../ui/dialogs.js';
import { remindButton } from '../ui/calendar.js';
import { toast } from '../ui/toast.js';
import { progressLine } from '../ui/progressDialog.js';
import { itemTime, timeText, formatExact, formatTime } from '../data/time.js';
import { posterShape, resolvePoster } from '../data/posters.js';
import { countdown, dateLabel, daysUntil, isOut, seasonNews } from '../data/releases.js';
import { findAbout, hasAbout, lookupAbout, savedAbout } from '../data/about.js';
import { parseSeriesTitle, seasonCount } from '../data/episodes.js';
import { savedTracks, lookupTracks } from '../data/tracks.js';
import { albumsBy, joinAlbum, splitAlbum } from '../data/artists.js';
import { hasWatch, searchUrl } from '../data/watch.js';
import { plain } from '../data/wiki.js';
import { FRANCHISE_MAP, franchiseHref, placeOf, titleHref, titleOf, worldOf, worldTitles } from '../data/franchises.js';
import { cleanDetails } from '../data/title-details.js';
import { findDetails, findWatch, isTold, savedDetails, savedSummary, savedWatch } from '../data/details.js';
import { isFresh, keep, kept } from '../data/kept.js';
import { factsOf, hasFacts } from '../data/facts.js';
import { loadWorldPosters, sourcePage } from '../data/world-posters.js';
import { DOING, DONE, markTitle } from '../ui/markTitle.js';
import { TINT, pixelIcon, worldLogo } from '../pixel/theme.js';

export const categoryHref = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);
const HEBREW = /[א-ת]/;
const TRAILER = { movies: 'trailer', tv: 'trailer', games: 'game trailer', starwars: 'trailer' };

/** An item or a Star Wars title by id, with its category. */
export function findEntity(state, id) {
  const item = state.items.find((i) => i.id === id);
  if (item) return item;
  const sw = state.starWars.find((t) => t.id === id);
  return sw ? { ...sw, category: 'starwars' } : null;
}

const day = (iso) => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });

function languageName(code) { try { return new Intl.DisplayNames(['he'], { type: 'language' }).of(code); } catch { return code; } }

export function mountItem(root, { store, params, toggleDone, progress, releases }) {
  const world = params.world ? FRANCHISE_MAP[params.world] : null; // came from a franchise
  let { id } = params;
  /** The item; on a franchise title's page also a guest: { guest, via, … }. Follows the title in and out of the list. */
  function entity() {
    if (!world) return findEntity(store.getState(), id);
    const t = worldTitles(store.getState(), world).find((x) => x.id === params.title);
    id = t.item && !t.via ? t.item.id : null;
    if (id) return t.item.poster ? t.item : { ...t.item, poster: t.poster ?? null };
    return { guest: true, via: t.item, category: t.category, title: t.title, poster: t.poster ?? null, notes: '', rating: null, progress: null, status: t.item?.status ?? (t.upcoming ? 'future' : '') };
  }
  /** { world, title } when this is a franchise title. */
  const spot = (e) => (world ? { world, title: world.titles.find((t) => t.id === params.title) } : e.category === 'starwars' ? null : titleOf(e));
  /** Which details to read; they change with the title. */
  const detailsKey = (e, at = spot(e)) => at?.title.id ?? (e.category === 'games' ? `${e.title}|${e.poster ?? ''}` : `${e.category}|${e.title}|${e.release?.id ?? ''}`);
  let details = null; // { key, …what the daily job knows }
  const guestKey = `${params.world}/${params.title}`;
  const keptAbout = world && kept('about', guestKey); // nothing about a guest is saved with the list
  let guestAbout = isFresh(keptAbout, 7 * 864e5) ? keptAbout.v : undefined; // undefined | null | { text, url, src }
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
      <a class="ipage__back" href="${world ? franchiseHref(world.id) : categoryHref(cat.id)}">${icon('chevronRight', { size: 16 })}${world ? worldLogo(world.id) : `<img src="${pixelIcon(cat.id)}" alt="" width="18" height="18">`}<span>${world ? world.label : cat.label}</span></a>
      <section class="ipage__hero px-frame" data-ref="hero">
        <div class="ipage__poster ipage__poster--${posterShape(cat.id)}" data-ref="art"></div>
        <div class="ipage__main" data-ref="main"></div>
      </section>
      <div data-ref="season"></div>
      <nav class="place" data-ref="place" aria-label="המקום בעולם" hidden></nav>
      <section class="ipage__box px-frame" data-ref="watch" hidden></section>
      <section class="ipage__box px-frame" data-ref="tracks" ${first.category === 'albums' ? '' : 'hidden'}></section>
      <div class="ipage__cols">
        <section class="ipage__box px-frame" data-ref="about" ${hasAbout(first) ? '' : 'hidden'}></section>
        <section class="ipage__box px-frame" data-ref="notesbox">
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
    const at = spot(e);
    const home = at?.world ?? (isSw ? null : worldOf(e));
    const d = details && details.key === detailsKey(e, at) ? details : null;
    const series = e.category === 'tv' || e.format === 'series';
    const oneSeason = series && Boolean(parseSeriesTitle(e.title).season); // the counts are of the whole series
    const minutes = e.hours ? 0 : d?.minutes; // what the user typed comes first
    const seasonsN = seasonCount(e, state.media) ?? (at?.title.category === 'tv' ? at.title.seasons : null) ?? (oneSeason ? null : d?.seasons);
    const whole = time && time.left >= time.total; // not started: the real length, when known, is better than an estimate
    const makers = { games: 'פיתוח', books: 'כתיבה', albums: 'הפקה', podcasts: 'מאת' }[e.category] ?? (series ? 'יצירה' : 'בימוי');
    const began = { books: 'יצא לאור', podcasts: 'התחיל' }[e.category] ?? (series ? 'שידור ראשון' : 'יצא');
    const timeFact = time && time.left > 0 && !(whole && (minutes || e.guest)) ? [time.left < time.total ? 'נשאר' : 'משך', `${time.rough ? 'בערך ' : ''}${timeText(e.category, time)}`]
      : d?.time && !e.hours ? ['משך', `בערך ${formatTime(d.time)}`] : null;
    const facts = [
      at ? [e.status === 'future' ? 'יציאה' : e.category === 'tv' ? 'שידור ראשון' : 'יצא', e.status === 'future' ? dateLabel({ date: at.title.date, precision: at.title.precision ?? 'day' }) : at.title.date.slice(0, 4)] : null,
      !at && !isSw && d?.released && !(e.release && e.status === 'future') ? [!isOut({ date: d.released, precision: 'day' }) ? 'יציאה' : began, d.released.slice(0, 4)] : null,
      minutes ? ['אורך', formatExact(minutes)] : null,
      isSw ? ['יצא לראשונה', e.released.slice(0, 4)] : null,
      e.release && e.status === 'future' && !at ? ['יציאה', `${dateLabel(e.release)}${isOut(e.release) ? ' · כבר יצא!' : countdown(e.release) ? ` · ${countdown(e.release)}` : ''}`] : null,
      timeFact,
      seasonsN && !(isSw && e.seasons.length > 1) ? ['עונות', String(seasonsN)] : null,
      d?.pages && !e.progress?.total ? ['עמודים', String(d.pages)] : null,
      d?.episodes && !oneSeason ? ['פרקים', String(d.episodes)] : null,
      d?.latest ? ['פרק אחרון', day(d.latest)] : null,
      d?.genres.length ? ['ז׳אנר', d.genres.join(', ')] : null,
      d?.by.length && makers ? [makers, d.by.join(', ')] : null,
      d?.series ? ['מתוך הסדרה', d.series] : null,
      d?.label ? ['חברת תקליטים', d.label] : null,
      d?.language ? ['שפה', languageName(d.language)] : null,
      d?.platforms.length ? ['זמין על', d.platforms.join(', ')] : null,
      savedTracks(state, e)?.list.length ? ['שירים', String(savedTracks(state, e).list.length)] : null,
      e.completedAt ? ['הושלם', day(e.completedAt)] : null,
    ].filter(Boolean);
    const controls = isSw
      ? `<button type="button" class="px-btn ${watching ? 'is-on' : ''}" data-action="watching" data-focus-key="watching" aria-pressed="${watching}">${icon('play', { size: 14 })}<span>${watching ? 'צופה עכשיו' : 'להתחיל לצפות'}</span></button>`
      : e.guest ? (e.via ? `<span class="tag fr-via">מתוך <bdi>${esc(displayTitle(e.via))}</bdi> ברשימה שלך</span>` : '') : `${statusSelect(e)}${priorityBadge(e.priority)}`;
    const seasons = isSw && e.format === 'series' && e.seasons.length > 1 ? `<div class="seasons" role="group" aria-label="עונות">
      ${e.seasons.map((on, i) => `<button type="button" class="season ${on ? 'season--on' : ''}" data-action="season" data-index="${i}" data-focus-key="season-${i}" aria-pressed="${on}" aria-label="עונה ${i + 1}">${i + 1}</button>`).join('')}
      <span class="seasons__count">${e.seasons.filter(Boolean).length}/${e.seasons.length} עונות</span></div>` : '';
    const rating = isSw || e.guest ? '' : `<div class="ipage__rate" role="group" aria-label="הדירוג שלי"><span class="ipage__label">הדירוג שלי${e.rating ? ` · <b class="num">${e.rating}/10</b>` : ''}</span>
      <span class="ipage__stars">${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button type="button" class="${n <= (e.rating ?? 0) ? 'on' : ''}" data-action="rate" data-n="${n}" data-focus-key="rate-${n}" aria-label="${n} מתוך 10" aria-pressed="${n === e.rating}">${icon('star', { size: 20, fill: n <= (e.rating ?? 0) })}</button>`).join('')}</span></div>`;
    const trailer = TRAILER[cat.id] ? `<a class="px-btn" href="${d?.trailer ? `https://www.youtube.com/watch?v=${d.trailer}` : `https://www.youtube.com/results?${new URLSearchParams({ search_query: `${e.title} ${TRAILER[cat.id]}` })}`}" target="_blank" rel="noopener noreferrer">${icon('play', { size: 14 })}<span>טריילר ביוטיוב</span></a>` : '';
    const page = at ? sourcePage(at.title) : null;
    const source = page ? `<a class="px-btn" href="${esc(page.url)}" target="_blank" rel="noopener noreferrer">${icon('external', { size: 14 })}<span>עוד ב-${page.site}</span></a>` : '';
    const mark = (status, on, ic, label, main = '') => `<button type="button" class="px-btn ${main} ${on ? 'is-on' : ''}" data-action="mark" data-status="${status}" data-focus-key="mark-${status}" aria-pressed="${on}">${icon(ic, { size: 15 })}<span>${label}</span></button>`;
    const doneButton = `<button type="button" class="px-btn px-btn--primary" data-action="done" data-focus-key="done" aria-pressed="${done}">${icon('check', { size: 15 })}<span>${done ? (isSw ? 'נצפה · ביטול' : 'הושלם · ביטול') : isSw ? 'סימון כנצפה' : 'סימון כהושלם'}</span></button>`;
    const waiting = e.guest && !e.via && e.status === 'future';
    const guestButtons = `${e.via ? '' : mark('planned', false, waiting ? 'hourglass' : 'bookmark', waiting ? 'מחכים לזה' : 'לרשימה', 'px-btn--primary')}${waiting ? '' : `${mark('in_progress', e.status === 'in_progress', 'play', DOING[e.category])}${mark('completed', done, 'check', DONE[e.category])}`}`;
    return `
        <span class="soon__type">${icon(isSw ? (e.format === 'series' ? 'tv' : 'film') : cat.icon, { size: 15 })}${isSw ? (e.format === 'series' ? 'סדרה' : 'סרט') : cat.singular}</span>
        <h1 class="ipage__title" tabindex="-1" data-focus-key="page-title"><bdi>${esc(displayTitle(e))}</bdi></h1>
        ${at?.title.he && at.title.he !== displayTitle(e) ? `<p class="fr-he">${esc(at.title.he)}</p>` : ''}
        ${home && !world ? `<a class="ipage__world" href="${franchiseHref(home.id)}" style="--tint:${TINT[home.id]}">${worldLogo(home.id)}חלק מ${/^[a-z]/i.test(home.label) ? '-' : ''}${home.label}</a>` : ''}
        ${controls ? `<div class="ipage__status">${controls}</div>` : ''}
        ${facts.length ? `<dl class="ipage__facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
        ${seasons}
        ${isSw || e.guest || e.status === 'future' ? '' : progressLine(e)}
        ${rating}
        <div class="ipage__acts">
          ${e.guest ? guestButtons : doneButton}
          ${trailer}
          ${source}
          ${!isSw && !e.guest && e.status === 'future' ? remindButton({ title: displayTitle(e), release: e.release, id: e.id }, { cls: 'px-btn' }) : ''}
          ${e.guest ? '' : `<button type="button" class="px-btn" data-action="edit" data-focus-key="edit">${icon('pencil', { size: 14 })}<span>עריכה</span></button>`}
          ${isSw || world ? '' : `<button type="button" class="px-btn ipage__remove" data-action="remove">${icon('trash', { size: 14 })}<span>הסרה מהרשימה</span></button>`}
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

  /** The title's stage and its neighbours in the world. */
  function renderPlace(e) {
    const at = spot(e);
    ref('place').hidden = !at;
    if (!at) return;
    const { stage, n, of, prev, next } = placeOf(at.world, at.title.id);
    const mine = new Map(worldTitles(store.getState(), at.world).map((t) => [t.id, t]));
    const card = (t, label, side) => (t ? `<a class="place__card place__card--${side}" href="${titleHref(at.world.id, t.id)}" data-focus-key="place-${side}">
        ${poster({ category: t.category, title: t.title, poster: t.poster })}
        <span><small>${label}</small><b><bdi>${esc(displayTitle(t))}</bdi></b>${mine.get(t.id).done ? `<i>${icon('check', { size: 12 })}${DONE[t.category]}</i>` : ''}</span></a>` : '<span></span>');
    const html = `<p class="place__at"><a href="${franchiseHref(at.world.id)}">${at.world.label}</a>${stage ? `<span>${stage}</span>` : ''}<span class="num">${n}/${of}</span></p>
      <div class="place__row">${card(prev, 'לפני כן', 'prev')}${card(next, 'אחר כך', 'next')}</div>`;
    if (put('place', html)) hydratePosters(ref('place'));
  }
  /** The kept details at once, then new ones when those are old. */
  async function loadDetails() {
    const e = entity();
    const at = spot(e);
    const key = detailsKey(e, at);
    if (!key || details?.key === key) return;
    const facts = hasFacts(e);
    const had = facts ? null : savedDetails(e, at);
    details = { key, wait: !had, ...(had?.details ?? cleanDetails(null)) };
    if (had?.fresh) return;
    const mine = () => !gone && details.key === key;
    const show = (d, wait) => { details = { key, wait, ...d }; render(); };
    if (facts) { const d = await factsOf(store, e); if (mine()) show(d, false); return; }
    const { details: found, whole } = await findDetails(e, at, (part) => { if (!had && mine()) show(part, true); });
    if (mine() && (whole || !had)) show(found, false); // without a full answer the kept ones are better
  }

  function aboutHTML(e, state) {
    const at = spot(e);
    const known = at && details?.key === at.title.id && details.about ? { text: details.about, ...(details.aboutUrl ? { url: details.aboutUrl, src: 'ויקיפדיה' } : { url: sourcePage(at.title)?.url, src: sourcePage(at.title)?.site }) } : null;
    const looked = e.guest ? (guestAbout === null ? {} : guestAbout) : savedAbout(state, e) ?? savedSummary(e);
    const a = known && (HEBREW.test(known.text) || !HEBREW.test(looked?.text ?? '')) ? known : looked;
    const body = a?.text
      ? `<p dir="${textDir(a.text)}">${esc(a.text)}</p>${a.url ? `<a class="link-btn" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">עוד ב-${esc(a.src)} ${icon('external', { size: 12 })}</a>` : ''}`
      : a ? '<p class="muted">לא נמצא תקציר לכותר הזה.</p>'
        : aboutState === 'failed' ? '<p class="muted">אין חיבור כרגע. <button type="button" class="link-btn" data-action="about">לנסות שוב</button></p>'
          : '<p class="muted"><span class="spinner"></span> מחפש תקציר…</p>';
    return `<h2>על מה זה</h2>${body}`;
  }

  async function loadAbout() {
    const e = entity();
    if (!e || !hasAbout(e) || (spot(e) && !hasFacts(e) && (!details || details.wait || isTold(details))) || aboutState === 'loading') return; // the daily job's summary comes first, unless it is in English and may exist in Hebrew
    if (e.guest ? guestAbout !== undefined : savedAbout(store.getState(), e) ?? savedSummary(e)) return;
    aboutState = 'loading';
    try { if (e.guest) { guestAbout = await findAbout(e); keep('about', guestKey, guestAbout); } else await lookupAbout(store, e); aboutState = ''; } catch { aboutState = 'failed'; }
    if (!gone) renderAbout();
  }
  function renderAbout() {
    const e = entity();
    if (e) put('about', aboutHTML(e, store.getState()));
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
    const chips = (label, names) => (names.length ? `<div class="watch__row"><span class="watch__kind">${label}</span><ul class="watch__list">${names.map((n) => `<li>${n.logo ? `<img src="${esc(n.logo)}" alt="" width="36" height="36" loading="lazy" referrerpolicy="no-referrer" data-broken="self">` : ''}<bdi>${esc(n.name)}</bdi></li>`).join('')}</ul></div>` : '');
    const f = watch?.found;
    // Nothing to say about a film that isn't out yet, or when the data can't be reached.
    ref('watch').hidden = !watch || watch.state === 'failed' || (watch.state === 'done' && !f && e.status === 'future');
    put('watch', `<h2>איפה לצפות <span class="tracks__sum">בישראל</span></h2>${watch?.state === 'loading' ? '<p class="muted"><span class="spinner"></span> בודק…</p>'
      : f ? `${chips('במנוי', f.stream)}${chips('השכרה או קנייה', f.store)}
        <p class="watch__src">${f.year ? `לפי הגרסה מ-${f.year}. ` : ''}המידע מ-JustWatch ומתעדכן פעם ביום. <a class="link-btn" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">מחירים ופרטים ${icon('external', { size: 12 })}</a></p>`
        : `<p class="muted">לא מצאנו את זה בשירותים שפועלים בישראל. <a class="link-btn" href="${esc(searchUrl(e))}" target="_blank" rel="noopener noreferrer">חיפוש ב-JustWatch ${icon('external', { size: 12 })}</a></p>`}`);
  }
  async function loadWatch() {
    const e = entity();
    if (!e || !hasWatch(e) || watch?.title === e.title) return;
    const at = spot(e);
    const had = savedWatch(e, at);
    const mine = { title: e.title, state: had ? 'done' : 'loading', found: had?.found ?? null };
    watch = mine;
    if (had?.fresh) return;
    try { mine.found = await findWatch(e, at); mine.state = 'done'; } catch { if (!had) mine.state = 'failed'; }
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
      const inside = `<span class="more__cover">${icon('disc', { size: 26 })}<img src="${esc(a.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-broken="self"></span><b><bdi>${esc(a.name)}</bdi></b><small class="num">${esc(a.year)}</small>`;
      return `<li>${own ? `<a class="more__main" href="#/i/${encodeURIComponent(own)}">${inside}</a><span class="more__own">${icon('check', { size: 13 })} ברשימה</span>`
        : `<div class="more__main">${inside}</div><button type="button" class="px-btn px-btn--sm" data-action="add-album" data-name="${esc(a.name)}" data-focus-key="add-${esc(a.name)}" aria-label="הוספה לרשימה: ${esc(a.name)}">+ הוספה</button>`}</li>`;
    };
    const list = more.all ? more.list : more.list.slice(0, MORE);
    put('more', `<h2>עוד של <bdi>${esc(more.artist)}</bdi></h2>${more.state === 'loading' ? '<p class="muted"><span class="spinner"></span> מחפש אלבומים…</p>'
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
    toast(`${quoted(displayTitle(item))} נוסף לאלבומים`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
  }

  /** Draws a part of the page only when it changed, so its pictures don't blink. True when it was drawn. */
  const drawn = {};
  function put(name, html) {
    if (drawn[name] === html) return false;
    drawn[name] = html;
    renderInto(ref(name), html);
    return true;
  }
  /** The poster stays in place whatever else changes; only another picture replaces it. */
  let art = '';
  function renderArt(e) {
    const now = [e.category, e.title, resolvePoster(e)].join('|');
    if (now === art) return;
    art = now;
    ref('art').innerHTML = poster(e, { cls: 'poster--fill', large: true });
    hydratePosters(ref('art'));
  }

  function render() {
    const state = store.getState();
    const e = entity();
    if (!e || (e.category === 'starwars') !== isSw) { if (!gone) { gone = true; location.replace(categoryHref(cat.id)); } return; }
    loadDetails(); // first: what is kept is part of the first drawing
    renderArt(e);
    put('main', heroHTML(e, state));
    put('season', seasonHTML(e, state));
    ref('notesbox').hidden = Boolean(e.guest);
    renderPlace(e);
    if (e.category === 'albums') put('tracks', tracksHTML(e, state));
    renderAbout();
    if (!typed && notes.value.trim() !== e.notes.trim()) notes.value = e.notes;
    loadAbout();
    loadTracks();
    loadWatch();
    loadMore();
    renderWatch();
    if (e.category === 'albums') renderMore();
  }

  // Only what was typed here is saved: an open box may hold older notes than the ones that arrived from another device.
  let typed = false;
  function saveNotes() {
    if (!typed) return;
    typed = false;
    const e = entity();
    if (!e || e.guest || e.notes === notes.value.trim()) return;
    if (isSw) store.updateSwTitle(id, { notes: notes.value }); else store.updateItem(id, { notes: notes.value });
    ref('saved').textContent = 'נשמר';
  }
  const saveSoon = debounce(() => { if (!gone) saveNotes(); }, 900);
  const onNotes = () => { typed = true; ref('saved').textContent = ''; saveSoon(); };

  function remove() {
    const out = isSw ? store.removeSwTitle(id) : store.removeItem(id);
    if (!out) return;
    toast(`${quoted(displayTitle(out.removed))} הוסר מהרשימה`, { actionLabel: 'ביטול', onAction: () => (isSw ? store.restoreSwTitle : store.restoreItem)(out.removed, out.index) });
  }

  async function edit() {
    const e = entity();
    saveNotes();
    const res = isSw ? await swDialog({ title: e }) : await itemDialog({ item: entity(), current: entity, media: store.getState().media, worlds: store.getState().worlds, releases: releases.list() });
    if (res?.action === 'delete') remove();
    else if (res?.action === 'save') {
      const before = e.category;
      const next = isSw ? store.updateSwTitle(id, res.data) : store.updateItem(id, res.data);
      if (!next) toast('הפריט הוסר בינתיים במכשיר אחר, אז השינוי לא נשמר', { tone: 'error' });
      else if (!isSw && next.category !== before) window.dispatchEvent(new HashChangeEvent('hashchange')); // another world: rebuild the page
    }
  }

  function onClick(ev) {
    const el = ev.target.closest('[data-action]');
    if (!el || el.tagName === 'SELECT') return;
    const { action } = el.dataset;
    if (action === 'mark') markTitle(store, world, params.title, el.dataset.status);
    else if (action === 'done') toggleDone(isSw ? 'sw' : 'item', id);
    else if (action === 'watching') store.toggleSwWatching(id);
    else if (action === 'season') store.toggleSwSeason(id, Number(el.dataset.index));
    else if (action === 'rate') { const n = Number(el.dataset.n); store.updateItem(id, { rating: entity().rating === n ? null : n }); }
    else if (action === 'progress') progress.edit(id);
    else if (action === 'progress-bump') progress.bump(id);
    else if (action === 'edit') edit();
    else if (action === 'remove') { saveNotes(); remove(); }
    else if (action === 'about') { aboutState = ''; loadAbout(); renderAbout(); }
    else if (action === 'add-album') addAlbum(el.dataset.name);
    else if (action === 'more-all') { more.all = true; renderMore(); }
    else if (action === 'tracks') { tracksState = ''; render(); }
    else if (action === 'rewatch') { const before = entity(); store.updateItem(id, { status: 'to_watch' }); toast(`${quoted(entity().title)} חזר לרשימת הצפייה`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.revertStatus(before) }); }
  }
  const onChange = (ev) => {
    if (ev.target.dataset.action === 'quick-status') store.updateItem(id, { status: ev.target.value });
    else if (ev.target === notes) saveNotes();
  };
  // Closing the tab or leaving the app does not wait for the pause after typing.
  const onLeave = () => { if (!gone && document.visibilityState === 'hidden') saveNotes(); };
  const onPageHide = () => { if (!gone) saveNotes(); };
  document.addEventListener('visibilitychange', onLeave);
  window.addEventListener('pagehide', onPageHide);
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  notes.addEventListener('input', onNotes);
  const worldPosters = loadWorldPosters(); // the saved ones are put on the titles at once, before the first drawing
  render();
  const unsubscribe = releases.subscribe(render);
  worldPosters.then((changed) => { if (changed && !gone) render(); });

  return {
    update: render,
    updateMedia: render,
    openEditor: edit,
    /** `replaced`: the data was reset or restored, so what is typed here belongs to the old list. */
    destroy({ replaced = false } = {}) {
      if (!gone && !replaced) saveNotes();
      gone = true;
      document.removeEventListener('visibilitychange', onLeave);
      window.removeEventListener('pagehide', onPageHide);
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      unsubscribe();
    },
  };
}
