// "Continue from here" on the home page: what is in progress, for any number of titles.
// Up to three are wide cards, four and five stand in one row, and from six on the row scrolls or opens to a grid.
// The place that is left with one, two or four offers what to start next.

import { CATEGORY_MAP } from '../data/constants.js';
import { resolvePoster } from '../data/posters.js';
import { PROGRESS_UNITS, progressView } from '../data/progress.js';
import { nowPlaying, upNext } from '../data/selectors.js';
import { displayTitle } from '../data/titles.js';
import { hydratePosters, poster, refreshSeasons, seasonsTag } from '../ui/components.js';
import { esc, renderInto } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { strip, wireStrips } from '../ui/strip.js';
import { posterTone } from '../ui/tone.js';
import { diceIcon } from '../pixel/theme.js';

const href = (id) => `#/i/${encodeURIComponent(id)}`;

/** Where it was stopped, in words, and how much is done (null when unknown). */
function whereOf(e) {
  if (e.kind === 'sw') { // seasons are ticked on the Star Wars page
    if (e.format !== 'series' || e.seasons.length < 2) return null;
    const done = e.seasons.filter(Boolean).length;
    return { text: `עונות ${done} מתוך ${e.seasons.length}`, percent: Math.round((done / e.seasons.length) * 100) };
  }
  const unit = PROGRESS_UNITS[e.category];
  const p = unit && progressView(e);
  if (!p) return null;
  const text = !p.cur && unit.step === 1 ? `מתחילים מ${unit.label} 1`
    : p.where !== p.text || !p.total || unit.fixedTotal ? p.where
      : `${unit.label} ${p.cur} מתוך ${p.total}`;
  return { text, percent: p.percent, atEnd: p.atEnd };
}

function details(e, media) {
  const id = esc(e.id);
  const name = esc(displayTitle(e));
  const unit = e.kind === 'sw' ? null : PROGRESS_UNITS[e.category];
  const at = whereOf(e);
  const main = !unit ? ''
    : unit.step === 1 && !at?.atEnd
      ? `<button type="button" class="cbtn cbtn--main" data-action="progress-bump" data-id="${id}" data-focus-key="bump-${id}" aria-label="עוד ${unit.label}: ${name}"><bdi dir="ltr">+1</bdi> ${unit.label}</button>`
      : `<button type="button" class="cbtn cbtn--main" data-action="progress" data-id="${id}" data-focus-key="set-${id}" aria-label="עדכון התקדמות: ${name}">${at ? 'עדכון' : 'איפה עצרתי?'}</button>`;
  const where = !at ? '' : unit
    ? `<button type="button" class="ccard__where" data-action="progress" data-id="${id}" data-focus-key="prog-${id}" title="עדכון התקדמות" aria-label="עדכון התקדמות: ${name}, ${at.text}">${at.text}</button>`
    : `<span class="ccard__where">${at.text}</span>`;
  return `<a class="ccard__title" href="${href(e.id)}" data-focus-key="open-${id}" title="${name}" dir="auto">${name}</a>
      <span class="ccard__kind">${CATEGORY_MAP[e.category].singular ?? CATEGORY_MAP[e.category].label}${seasonsTag(e, media, 'ccard__seasons')}</span>
      <div class="ccard__at">${where}${at?.percent != null ? `<span class="ccard__bar" role="progressbar" aria-valuenow="${at.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="התקדמות"><i style="width:${at.percent ? Math.max(3, at.percent) : 0}%"></i></span>` : ''}</div>
      <div class="ccard__acts">${main}<button type="button" class="cbtn" data-action="quest-done" data-kind="${e.kind}" data-id="${id}" data-focus-key="done-${id}" aria-label="סיימתי: ${name}">${icon('check', { size: 16 })} סיימתי</button></div>`;
}

const card = (e, media) => `<li class="ccard" data-card="${esc(e.id)}">
    <a class="ccard__pic" href="${href(e.id)}" tabindex="-1" aria-hidden="true">${poster(e, { large: true })}</a>
    <div class="ccard__in">${details(e, media)}</div></li>`;

/** What was added last, ready to start with one press. */
function offer(state, count, { cards }) {
  const next = upNext(state, count);
  if (!next.length) return cards ? '' : '<li class="cnext"><h3>אין כרגע שום דבר בתהליך</h3><p>זמן טוב להוסיף משהו חדש.</p></li>';
  return `<li class="cnext"><h3>${cards ? 'ומה הלאה?' : 'מה מתחילים?'}</h3>
      <p>${cards ? 'לחיצה על כותר מתחילה אותו.' : 'אין כרגע שום דבר בתהליך. בוחרים כותר, והוא עובר לכאן.'}</p>
      <ul>${next.map((e) => { const name = esc(displayTitle(e)); return `<li><button type="button" data-action="quest-start" data-id="${esc(e.id)}" data-focus-key="start-${esc(e.id)}" aria-label="מתחילים: ${name}" title="${name}">${poster(e)}<span class="cnext__play">${icon('play', { size: 15 })}</span></button></li>`; }).join('')}</ul></li>`;
}
const OFFERS = { 0: 7, 1: 5, 2: 3, 4: 4 }; // cards in progress → posters that fit in what is left

export function mountContinue(root, store) {
  let order = []; // the ids as they were first shown, so a card doesn't jump away when its "+1" is pressed
  let all = false;
  let drawn = '';

  function list() {
    const active = nowPlaying(store.getState());
    order = [...active.map((e) => e.id).filter((id) => !order.includes(id)), ...order]; // what is new comes first
    return active.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }

  function draw() {
    const state = store.getState();
    const active = list();
    const n = active.length;
    const offered = n in OFFERS ? upNext(state, OFFERS[n]) : [];
    // The same cards: only their text changes, and the pictures stay where they are.
    const look = JSON.stringify([all, [...active, ...offered].map((e) => [e.id, displayTitle(e), resolvePoster(e) ?? '']), n]);
    if (look === drawn) {
      for (const e of active) renderInto(root.querySelector(`[data-card="${CSS.escape(e.id)}"] .ccard__in`), details(e, state.media));
      return;
    }
    drawn = look;
    const many = n > 5;
    const cls = `strip--continue ${n > 3 ? 'is-tall' : ''} ${many ? 'is-many' : ''} ${many && all ? 'is-open' : ''}`;
    renderInto(root, `<div class="hhead"><h2>ממשיכים מכאן</h2>${n ? `<span class="hhead__n">${n}</span>` : ''}
        ${many ? `<button type="button" class="cbtn cbtn--text" data-action="continue-all" data-focus-key="continue-all" aria-expanded="${all}">${all ? 'בשורה אחת' : 'להציג הכול'}</button>` : ''}
        <button type="button" class="cbtn" data-action="pick" data-focus-key="pick" aria-keyshortcuts="R"><img src="${diceIcon(2)}" alt="" width="18" height="18"> מה עכשיו?</button></div>
      ${strip('continue', active.map((e) => card(e, state.media)).join('') + (n in OFFERS ? offer(state, OFFERS[n], { cards: n }) : ''), cls)}`);
    hydratePosters(root);
    wireStrips(root);
    tint();
  }

  /** Each card takes its colour from its poster. */
  function tint() {
    for (const e of nowPlaying(store.getState())) {
      posterTone(e).then((c) => {
        const el = c && root.querySelector(`[data-card="${CSS.escape(e.id)}"]`);
        if (el) { el.style.setProperty('--tone', c.tone); el.style.setProperty('--light', c.light); }
      });
    }
  }
  draw();
  return {
    update: draw,
    updateMedia() { refreshSeasons(root, store.getState()); tint(); }, // a poster was found
    toggleAll() { all = !all; draw(); },
  };
}
