// Dashboard: the "save point" — a living pixel world, an XP-style HUD, the quest log of what's in
// progress, one card per world (each with its own animated diorama) and the activity map.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP, MARVEL_URL, SW_STATUSES, statusLabel } from '../data/constants.js';
import { overallStats, categoryStats, nowPlaying, upNext, completionsByDay, dayKey, shownCategories } from '../data/selectors.js';
import { esc, renderInto, quoted, textDir } from '../ui/dom.js';
import { poster, hydratePosters, seasonsTag, refreshSeasons } from '../ui/components.js';
import { itemDialog } from '../ui/dialogs.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';
import { progressLine } from '../ui/progressDialog.js';
import { say } from '../ui/dialogue.js';
import { spriteURL } from '../pixel/pixel.js';
import * as S from '../pixel/sprites.js';
import { mountDioramas } from '../pixel/dioramas.js';
import { mountWorld } from '../pixel/world.js';
import { TINT, pixelIcon, worldLogo, segBar, setSeg, trophyIcon, diceIcon } from '../pixel/theme.js';
import { backlogTime, formatTime } from '../data/time.js';
import { buildSoon } from '../data/releases.js';
import { soonBlock, waitFor } from './soon.js';
import { evaluate, summary, levelOf } from '../data/achievements.js';
import { isListOn, isWorldOn, worldsOn } from '../data/franchises.js';
import { franchiseCard } from './franchises.js';

const href = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);
const SW_LABEL = Object.fromEntries(SW_STATUSES.map((s) => [s.id, s.label]));
const NOTE_KEY = 'shelf.syncnote.off';
const HUD_IMG = {};
const hudImg = (k) => (HUD_IMG[k] ??= spriteURL(S.HUD[k].rows, S.HUD[k].pal, 2));

const yearsText = (years) => {
  const n = years.toFixed(1);
  return n === '1.0' ? 'בערך שנה' : n === '2.0' ? 'בערך שנתיים' : `בערך <span class="num">${n}</span> שנים`;
};

function hudHTML(state) {
  const s = overallStats(state);
  const SEG = 40;
  const lit = Math.round((s.percent / 100) * SEG);
  const level = levelOf(s.completed);
  const left = Math.max(0, level * 5 - s.completed);
  const t = summary(evaluate(state));
  const slot = (img, value, label, cls = '') => `
    <div class="slot ${cls}" title="${label}"><span class="slot__icon"><img src="${img}" alt=""></span>
      <span class="slot__v num">${value}</span><span class="slot__l">${label}</span></div>`;
  return `
    <div class="xp">
      <div class="xp__top">
        <span class="xp__lv num">LV ${level}</span>
        <span class="xp__name">התקדמות כללית</span>
        <span class="xp__pct num">${s.completed}/${s.total} · ${s.percent}%</span>
      </div>
      <div class="xp__bar" role="progressbar" aria-valuenow="${s.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="התקדמות כללית">
        ${Array.from({ length: SEG }, (_, i) => `<i class="${i < lit ? 'on' : ''}"></i>`).join('')}</div>
      <p class="xp__hint">${left === 1 ? 'עוד השלמה אחת' : `עוד ${left} השלמות`} לרמה הבאה
        <a class="xp__trophies" href="#/trophies"><img src="${trophyIcon('gold', t.unlocked > 0, 1)}" alt="" width="12" height="12"><span class="num">${t.unlocked}/${t.total}</span> גביעים · ${t.rank.name}</a></p>
    </div>
    <div class="slots">
      ${slot(hudImg('chest'), s.total, 'באוסף')}
      ${slot(hudImg('trophy'), s.completed, 'הושלמו', 'slot--done')}
      ${slot(hudImg('sword'), s.inProgress, 'בתהליך', 'slot--active')}
    </div>`;
}

/** Star Wars series show their seasons (read-only here; they are ticked on the Star Wars page). */
function seasonLine(t) {
  if (t.format !== 'series' || t.seasons.length < 2) return '';
  const done = t.seasons.filter(Boolean).length;
  return `<span class="prog"><span class="prog__open">${segBar((done / t.seasons.length) * 100, t.seasons.length)}<span class="prog__text">עונות ${done}/${t.seasons.length}</span></span></span>`;
}

const QUESTS = 8;
/** `order`: the ids as they were first shown, so a card doesn't jump away when its "+1" is pressed. What is new comes first. */
function questHTML(state, { order = [], all = false } = {}) {
  const place = (e) => order.indexOf(e.id); // -1: new
  const active = nowPlaying(state).sort((a, b) => place(a) - place(b));
  const next = !active.length; // nothing in progress: offer what was added last
  const list = next ? upNext(state) : active;
  const more = list.length - QUESTS;
  const rows = (all ? list : list.slice(0, QUESTS)).map((e) => {
    const cat = CATEGORY_MAP[e.category];
    const status = e.kind === 'sw' ? SW_LABEL.watching : statusLabel(e.status, e.category);
    const doneLabel = 'סיימתי'; // what the button does; "completed" next to "in progress" read like a status
    return `<li class="quest__row" style="--tint:${TINT[e.category]}">
      <a class="quest__poster" href="#/i/${encodeURIComponent(e.id)}" tabindex="-1" aria-hidden="true">${poster(e)}</a>
      <div class="quest__main"><a class="quest__text" href="#/i/${encodeURIComponent(e.id)}" data-action="open" data-cat="${e.category}" data-id="${esc(e.id)}">
        <span class="quest__title"><bdi>${esc(displayTitle(e))}</bdi></span>
        <span class="quest__sub"><img src="${pixelIcon(e.category, 1)}" alt="" width="9" height="9"> ${cat.label}${seasonsTag(e, state.media, 'quest__seasons')}${e.kind === 'sw' && e.format === 'series' && e.seasons.length === 1 ? ' · עונה אחת' : ''} · ${status}${e.notes ? ` · <i dir="${textDir(e.notes)}">${esc(e.notes.slice(0, 40))}</i>` : ''}</span>
      </a>${e.kind === 'sw' ? seasonLine(e) : progressLine(e, { words: true })}
      <span class="quest__act">${next ? `<button type="button" class="px-btn px-btn--sm" data-action="quest-start" data-id="${esc(e.id)}" data-focus-key="start-${esc(e.id)}" aria-label="מתחילים: ${esc(displayTitle(e))}">${icon('play', { size: 14 })} מתחילים</button>` : `<button type="button" class="px-btn px-btn--sm" data-action="quest-done" data-kind="${e.kind}" data-id="${esc(e.id)}" aria-label="${doneLabel}: ${esc(displayTitle(e))}">${icon('check', { size: 14 })} ${doneLabel}</button>`}</span></div>
    </li>`;
  }).join('');
  return `<div class="quest__frame">
      <div class="quest__head"><h2>${next && list.length ? 'מה מתחילים?' : 'ממשיכים מכאן'}</h2><span class="quest__count">${next && list.length ? 'נוספו לאחרונה' : list.length ? (list.length === 1 ? 'אחד בתהליך' : `${list.length} בתהליך`) : ''}</span>
        <button type="button" class="px-btn px-btn--sm quest__pick" data-action="pick" aria-keyshortcuts="R"><img src="${diceIcon(2)}" alt="" width="18" height="18"><span>מה עכשיו?</span></button></div>
      ${list.length ? `<ul class="quest__list">${rows}<li class="quest__rest" aria-hidden="true"><img src="${spriteURL(S.OWL.rows, S.OWL.pal, 5)}" alt=""></li></ul>${more > 0 ? `<button type="button" class="px-btn px-btn--sm quest__more" data-action="quest-more" data-focus-key="quest-more" aria-expanded="${all}">${all ? 'להציג פחות' : more === 1 ? 'עוד אחד בתהליך' : `עוד ${more} בתהליך`}</button>` : ''}` : `<p class="quest__empty">${state.items.length ? 'אין משימות פעילות. זמן טוב לצאת להרפתקה חדשה.' : 'הרשימה עוד ריקה. לוחצים על "פריט חדש" ומוסיפים משחק, סרט, סדרה או ספר ראשון.'}</p>`}
    </div>`;
}

/** For whoever opens the site for the first time: until something is in the list. */
const isNew = (state) => !state.items.length && state.starWars.every((t) => t.status === 'unwatched');
function welcomeHTML(state, status) {
  if (!isNew(state)) return '';
  const step = (id, title, text) => `<li><img src="${pixelIcon(id, 3)}" alt="" width="27" height="27"><p><b>${title}</b>${text}</p></li>`;
  return `<div class="welcome px-frame">
      <h2>ברוכים הבאים ל-Baklo</h2>
      <p>כאן מנהלים את כל מה שרוצים לשחק, לראות ולקרוא, ולא זוכרים איפה רשמנו. חינם ובלי פרסומות.</p>
      <ul class="welcome__steps">
        ${step('games', 'מוסיפים', 'כותבים שם של משחק, סרט, סדרה או ספר. הפוסטר והפרטים מגיעים לבד.')}
        ${step('movies', 'עוקבים', 'מסמנים מה בתהליך ומה הושלם, איפה עצרנו ואיזה ציון זה קיבל.')}
        ${step('soon', 'מגלים', 'מה עומד לצאת, באיזה סדר רואים פרנצ׳ייז, והגרלה כשלא יודעים מה לבחור.')}
      </ul>
      <div class="welcome__acts">
        <button type="button" class="px-btn px-btn--primary" data-action="add">+ פריט ראשון</button>
        <a class="px-btn" href="#/worlds">לפרנצ׳ייזים</a>
        <a class="px-btn" href="#/soon">מה יוצא בקרוב</a>
        ${status.available && !status.connected ? '<button type="button" class="px-btn" data-action="sync">כבר יש לי רשימה</button>' : ''}
      </div>
      <p class="welcome__note">הרשימה נשמרת בדפדפן הזה, בלי הרשמה. ${status.available ? 'מי שרוצה אותה גם בטלפון וגם במחשב מתחבר עם Google. ' : ''}<a href="#/privacy">מה נשמר ואיפה</a></p>
    </div>`;
}

const HOURGLASS = { rows: ['ooooooooo', '.wsssssw.', '.wsssssw.', '..wsssw..', '...wsw...', '...w.w...', '..w.s.w..', '.w..s..w.', '.wsssssw.', 'ooooooooo'], pal: { o: '#a8764a', w: '#8a93a3', s: '#f2c14e' } };

/** "About 380 hours left", split by world. */
function timeHTML(state) {
  const t = backlogTime(state);
  const hours = Math.round(t.left / 60);
  if (!hours) return '';
  const max = t.worlds[0].left;
  return `<div class="timebox px-frame">
      <div class="timebox__sum">
        <img src="${spriteURL(HOURGLASS.rows, HOURGLASS.pal, 4)}" alt="" width="36" height="40">
        <p><span>נשארו בבקלוג בערך</span><b><span class="num">${hours.toLocaleString('en-US')}</span> שעות</b><small>שעה ביום זה ${hours >= 365 ? yearsText(hours / 365) : `<span class="num">${hours}</span> ימים`}</small></p>
      </div>
      <ul class="timebox__worlds">${t.worlds.map((w) => `<li><a href="${href(w.id)}" style="--tint:${TINT[w.id]}">
        <img src="${pixelIcon(w.id)}" alt="" width="18" height="18"><span>${CATEGORY_MAP[w.id].label}</span>${segBar(Math.max(4, (w.left / max) * 100), 24)}<span class="timebox__h">${formatTime(w.left)}</span></a></li>`).join('')}</ul>
      <p class="timebox__note">הערכה בלבד. ${isListOn(state, 'podcasts') ? 'פודקאסט נספר רק כשידוע כמה פרקים יש בו. ' : ''}אפשר לדייק כל פריט בעריכה שלו.</p>
    </div>`;
}

function cardMeta(s, id) {
  const one = s.completed === 1;
  const unit = id === 'starwars' ? 'כותרים' : s.total === 1 ? 'פריט' : 'פריטים';
  return `<span><b class="num">${s.total}</b> ${unit}</span>
    <span class="dot-done"><b class="num">${s.completed}</b> ${id === 'starwars' ? (one ? 'נצפה' : 'נצפו') : one ? 'הושלם' : 'הושלמו'}</span>
    ${s.inProgress ? `<span class="dot-active"><b class="num">${s.inProgress}</b> ${id === 'starwars' ? 'בצפייה' : 'בתהליך'}</span>` : ''}`;
}

const worldCount = (state) => shownCategories(state).length + worldsOn(state).length + (isWorldOn(state, 'marvel') ? 0 : 1);

function worldCards(state) {
  const cards = shownCategories(state).map((c) => {
    const s = categoryStats(state, c.id);
    return `<a class="wcard" href="${href(c.id)}" style="--tint:${TINT[c.id]}" data-cat="${c.id}">
      <span class="wcard__scene"><canvas data-diorama="${c.id}" aria-hidden="true"></canvas></span>
      <span class="wcard__body">
        <span class="wcard__head"><img src="${pixelIcon(c.id)}" alt="" width="18" height="18"><span class="wcard__title">${c.label}</span><span class="wcard__pct num" data-ref="pct">${s.percent}%</span></span>
        ${segBar(s.percent)}
        <span class="wcard__meta" data-ref="meta">${cardMeta(s, c.id)}</span>
      </span>
      ${c.id === 'books' ? `<span class="critter critter--owl" aria-hidden="true"><img src="${spriteURL(S.OWL.rows, S.OWL.pal, 3)}" alt=""></span>` : ''}
    </a>`;
  }).join('');
  const on = worldsOn(state).map((w) => franchiseCard(state, w)).join('');
  if (isWorldOn(state, 'marvel')) return cards + on; // its own page instead of the link
  return `${cards}${on}<a class="wcard wcard--ext" href="${MARVEL_URL}" target="_blank" rel="noopener noreferrer" style="--tint:${TINT.marvel}">
    <span class="wcard__scene"><canvas data-diorama="marvel" aria-hidden="true"></canvas></span>
    <span class="wcard__body">
      <span class="wcard__head">${worldLogo('marvel')}<span class="wcard__title">מארוול</span><span class="wcard__pct">↗</span></span>
      <span class="wcard__ext">רשימת הצפייה המלאה נפתחת באתר חיצוני</span>
    </span>
  </a>`;
}

const WEEKS = 26;
const MONTHS = ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'];
const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

const DAY_LABEL = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long' });
/** Six months of completions, one square per day (weeks start on Sunday). */
function activitySection(state) {
  const byDay = completionsByDay(state);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - today.getDay() - (WEEKS - 1) * 7);

  let total = 0;
  let week = 0;
  let last = null;
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 6);
  const cols = [];
  const months = [];
  for (let w = 0; w < WEEKS; w += 1) {
    const cells = [];
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      if (d === 0 && (w === 0 || date.getDate() <= 7)) months.push({ w, label: MONTHS[date.getMonth()] });
      if (date > today) { cells.push('<i class="heat__cell heat__cell--future"></i>'); continue; }
      const list = byDay.get(dayKey(date)) ?? [];
      total += list.length;
      if (date >= weekAgo) week += list.length;
      if (list.length) last = { date, title: list[list.length - 1].title };
      const level = Math.min(list.length, 4);
      const dateLabel = DAY_LABEL.format(date);
      const tip = list.length ? `${dateLabel}: ${list.map((x) => x.title).join(', ')}` : `${dateLabel}: אין השלמות`;
      cells.push(`<i class="heat__cell" data-level="${level}" title="${esc(tip)}"></i>`);
    }
    cols.push(`<span class="heat__week">${cells.join('')}</span>`);
  }
  // Drop a month label that would collide with the next one.
  const monthLabels = months.filter((m, i) => !months[i + 1] || months[i + 1].w - m.w >= 3)
    .map((m) => `<span class="heat__month ${m.w < 8 ? 'heat__month--old' : ''}" style="--w:${m.w}">${m.label}</span>`).join('');

  const lastText = last
    ? `<bdi>${esc(last.title)}</bdi> · ${last.date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' })}`
    : 'עוד אין — סמנו משהו כהושלם';
  return `
    <section class="section reveal" data-ref="activity">
      <div class="section__head"><h2 class="section__title">פעילות</h2><span class="muted">חצי שנה אחרונה</span></div>
      <div class="activity card">
        <div class="activity__map">
          <div class="heat" style="--weeks:${WEEKS}" role="img" aria-label="${total} השלמות בחצי השנה האחרונה">
            <span class="heat__months" aria-hidden="true">${monthLabels}</span>
            <span class="heat__days" aria-hidden="true">${DAYS.map((d, i) => `<span>${i % 2 === 0 ? d : ''}</span>`).join('')}</span>
            <span class="heat__grid" aria-hidden="true">${cols.join('')}</span>
          </div>
          <div class="heat__legend" aria-hidden="true">פחות<i class="heat__cell" data-level="0"></i><i class="heat__cell" data-level="1"></i><i class="heat__cell" data-level="2"></i><i class="heat__cell" data-level="3"></i><i class="heat__cell" data-level="4"></i>יותר</div>
        </div>
        <dl class="activity__facts">
          <div><dt>השלמות</dt><dd class="num">${total}</dd></div>
          <div><dt>7 ימים אחרונים</dt><dd class="num">${week}</dd></div>
          <div class="activity__last"><dt>האחרונה</dt><dd>${lastText}</dd></div>
        </dl>
      </div>
    </section>`;
}

function template(state, releases) {
  return `
    <header class="world" data-ref="world" aria-label="העולם">
      <canvas data-layer="far" aria-hidden="true"></canvas>
      <canvas data-layer="mid" aria-hidden="true"></canvas>
      <canvas data-layer="front" aria-hidden="true"></canvas>
      <div class="world__spots" aria-hidden="true"></div>
      <div class="world__title">
        <p class="eyebrow">קובץ שמירה · 2027 ואילך</p>
        <h1>הבקלוג שלי</h1>
        <p class="world__sub">מה לשחק, לקרוא ולראות. בקצב שלי.</p>
      </div>
      <canvas data-layer="fx" aria-hidden="true"></canvas>
    </header>
    <section class="block" data-ref="welcome" aria-label="ברוכים הבאים"></section>
    <section class="block" data-ref="quest">${questHTML(state)}</section>
    <section class="hud px-frame" aria-label="התקדמות">
      <div class="hud__stats" data-ref="hud">${hudHTML(state)}</div>
      <button type="button" class="px-btn px-btn--primary hud__add" data-action="add">+ פריט חדש</button>
    </section>
    <div data-ref="syncnote"></div>
    <section class="block" data-ref="soon">${soonBlock(state, releases)}</section>
    <section class="block" data-ref="time" aria-label="זמן שנשאר">${timeHTML(state)}</section>
    <section class="block">
      <div class="block__head"><h2>העולמות</h2><span class="block__count num">${worldCount(state)}</span><a class="block__more" href="#/worlds">עוד פרנצ׳ייזים</a></div>
      <div class="worlds" data-ref="worlds">${worldCards(state)}</div>
    </section>
    <div data-ref="activity-wrap">${activitySection(state)}</div>`;
}

export function mountDashboard(root, { store, toggleDone, openEntity, pick, progress, releases, sync }) {
  root.innerHTML = template(store.getState(), releases);
  const quests = { order: nowPlaying(store.getState()).map((e) => e.id), all: false };
  const renderQuests = () => {
    renderInto(ref('quest'), questHTML(store.getState(), quests));
    quests.order = [...new Set([...nowPlaying(store.getState()).map((e) => e.id).filter((id) => !quests.order.includes(id)), ...quests.order])];
  };
  hydratePosters(root);
  const ref = (name, scope = root) => scope.querySelector(`[data-ref="${name}"]`);

  let stopDioramas = mountDioramas(ref('worlds'));
  const days = Math.max(1, Math.round((Date.now() - new Date('2026-01-01').getTime()) / 864e5));
  const world = mountWorld(ref('world'), {
    onEgg(kind) {
      if (kind === 'fire') say('נקודת שמירה. ההתקדמות נשמרה.', 'מדורה');
      if (kind === 'chest') say('זו לא הייתה תיבה. היא מימיק. בפעם הבאה כדאי לבדוק פעמיים.', 'תיבה?');
      if (kind === 'hole') say(`ליד החור השחור, שעה אחת שווה שבע שנים. כאן הבקלוג חיכה רק <b class="num">${days}</b> ימים.`, 'אופק אירועים');
    },
  });

  async function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action } = el.dataset;
    if (action === 'hide-syncnote') {
      try { localStorage.setItem(NOTE_KEY, '1'); } catch { /* until the next visit */ }
      renderSyncNote();
    } else if (action === 'add') {
      const res = await itemDialog({ category: 'games', media: store.getState().media, worlds: store.getState().worlds, releases: releases.list(), items: store.getState().items });
      if (res?.action === 'save') {
        const item = store.addItem(res.data);
        toast(`${quoted(displayTitle(item))} נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
      }
    } else if (action === 'pick') {
      pick?.();
    } else if (action === 'progress') {
      progress?.edit(el.dataset.id);
    } else if (action === 'progress-bump') {
      progress?.bump(el.dataset.id);
    } else if (action === 'quest-more') {
      quests.all = !quests.all;
      renderQuests();
      hydratePosters(ref('quest'));
      if (!quests.all) ref('quest').scrollIntoView({ block: 'nearest' });
    } else if (action === 'quest-done') {
      toggleDone?.(el.dataset.kind, el.dataset.id);
    } else if (action === 'quest-start') {
      const item = store.getState().items.find((i) => i.id === el.dataset.id);
      if (!item) return;
      store.updateItem(item.id, { status: 'in_progress' });
      toast(`${quoted(displayTitle(item))} בתהליך`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.revertStatus(item) });
    } else if (action === 'wait') {
      waitFor(store, buildSoon(store.getState(), releases.list()), el.dataset.id);
    } else if (action === 'open' && openEntity) {
      e.preventDefault();
      openEntity(el.dataset.cat, el.dataset.id);
    }
  }
  root.addEventListener('click', onClick);
  const renderSoon = () => { renderInto(ref('soon'), soonBlock(store.getState(), releases)); hydratePosters(ref('soon')); };
  const stopReleases = releases.subscribe(renderSoon);
  // Without sync every device keeps its own list, which is easy to miss.
  const renderSyncNote = () => {
    const intro = welcomeHTML(store.getState(), sync.getStatus());
    if (ref('welcome').innerHTML === '' || !intro) ref('welcome').innerHTML = intro;
    ref('welcome').hidden = !intro;
    ref('quest').hidden = Boolean(intro); // it would only say that the list is empty
    let hidden = false;
    try { hidden = localStorage.getItem(NOTE_KEY) === '1'; } catch { /* show it */ }
    ref('syncnote').innerHTML = !sync.getStatus().available || sync.getStatus().connected || hidden || intro ? '' : `<aside class="syncnote px-frame">${icon('phone', { size: 20 })}
      <p><b>הרשימה הזו נשמרת רק במכשיר הזה.</b> מתחברים עם Google, והטלפון והמחשב יראו את אותה רשימה.</p>
      <button type="button" class="px-btn px-btn--sm px-btn--primary" data-action="sync">התחברות</button>
      <button type="button" class="icon-btn" data-action="hide-syncnote" aria-label="להסתיר את ההודעה">${icon('x', { size: 15 })}</button></aside>`;
  };
  renderSyncNote();
  const stopSync = sync.onStatus(renderSyncNote);

  /** The cards of the lists and the franchises; one that was added or removed needs the whole grid again. */
  const shownCards = () => [...root.querySelectorAll('.wcard:is([data-cat], [data-world])')].map((c) => c.dataset.cat ?? c.dataset.world).join();
  function updateCards(state) {
    const on = worldsOn(state);
    const lists = shownCategories(state);
    if ([...lists, ...on].map((x) => x.id).join() !== shownCards()) { ref('worlds').innerHTML = worldCards(state); stopDioramas(); stopDioramas = mountDioramas(ref('worlds')); ref('worlds').previousElementSibling.querySelector('.block__count').textContent = worldCount(state); return; }
    for (const c of lists) {
      const card = root.querySelector(`.wcard[data-cat="${c.id}"]`);
      const s = categoryStats(state, c.id);
      ref('pct', card).textContent = `${s.percent}%`;
      ref('meta', card).innerHTML = cardMeta(s, c.id);
      setSeg(card.querySelector('.seg'), s.percent);
    }
    for (const w of on) {
      const card = root.querySelector(`.wcard[data-world="${w.id}"]`);
      const next = document.createElement('template');
      next.innerHTML = franchiseCard(state, w);
      card.querySelector('.wcard__body').replaceWith(next.content.querySelector('.wcard__body'));
    }
  }

  return {
    update(state) {
      ref('hud').innerHTML = hudHTML(state);
      renderSyncNote();
      const at = ref('quest').querySelector('.quest__list')?.scrollLeft; // on a phone the cards scroll sideways
      renderQuests();
      if (at) ref('quest').querySelector('.quest__list')?.scrollTo({ left: at, behavior: 'instant' });
      ref('time').innerHTML = timeHTML(state);
      renderSoon();
      updateCards(state);
      ref('activity-wrap').innerHTML = activitySection(state).replace('section reveal', 'section');
      hydratePosters(root);
    },
    /** Lengths found online arrived. */
    updateMedia(state) { ref('time').innerHTML = timeHTML(state); refreshSeasons(ref('quest'), state); },
    summonDragon() { world.summonDragon(); },
    destroy() {
      root.removeEventListener('click', onClick);
      stopDioramas();
      stopReleases();
      stopSync();
      world.destroy();
    },
  };
}
