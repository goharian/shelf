// "Continue from here" on the home page: what is in progress, for any number of titles.
// Up to three are wide cards, four and five stand in one row, and from six on the row scrolls or opens to a grid.
// The place that is left with one, two or four offers what to start next.

import { CATEGORY_MAP } from '../data/constants.js';
import { resolvePoster } from '../data/posters.js';
import { nowPlaying, upNext } from '../data/selectors.js';
import { displayTitle } from '../data/titles.js';
import { hydratePosters, poster, refreshSeasons, seasonsTag } from '../ui/components.js';
import { esc, renderInto } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { moveOn, stopHTML, tintCards, whereOf } from '../ui/progressCard.js';
import { strip, wireStrips } from '../ui/strip.js';
import { diceIcon } from '../pixel/theme.js';

const href = (id) => `#/i/${encodeURIComponent(id)}`;

function details(e, media) {
  const id = esc(e.id);
  const name = esc(displayTitle(e));
  const at = whereOf(e);
  return `<a class="ccard__title" href="${href(e.id)}" data-focus-key="open-${id}" title="${name}" dir="auto">${name}</a>
      <span class="ccard__kind">${CATEGORY_MAP[e.category].singular ?? CATEGORY_MAP[e.category].label}${seasonsTag(e, media, 'ccard__seasons')}</span>
      ${stopHTML(e, at)}
      <div class="ccard__acts">${moveOn(e, at)}<button type="button" class="cbtn" data-action="quest-done" data-kind="${e.kind}" data-id="${id}" data-focus-key="done-${id}" aria-label="סיימתי: ${name}">${icon('check', { size: 16 })} סיימתי</button></div>`;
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

  const tint = () => tintCards(root, nowPlaying(store.getState()));
  draw();
  return {
    update: draw,
    updateMedia() { refreshSeasons(root, store.getState()); tint(); }, // a poster was found
    toggleAll() { all = !all; draw(); },
  };
}
