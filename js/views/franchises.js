// Franchises: a page with a card per world, and a page per world with its books, films and series in order.
// Everything ticked here is an item in the user's own list (see js/data/franchises.js), so nothing is kept twice.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP, statusLabel } from '../data/constants.js';
import { categoryStats } from '../data/selectors.js';
import { FRANCHISES, FRANCHISE_MAP, franchiseHref, isWorldOn, titleHref, worldStats, worldsOn, worldTitles } from '../data/franchises.js';
import { seasonCount, seasonsText } from '../data/episodes.js';
import { countdown, dateLabel } from '../data/releases.js';
import { esc, renderInto, prefersReducedMotion } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { progressBar, setBar, animateIn, poster, hydratePosters, ratingBadge } from '../ui/components.js';
import { progressLine } from '../ui/progressDialog.js';
import { DOING, DONE, markTitle, toggleWorld, worldButtonText } from '../ui/markTitle.js';
import { mountDioramas } from '../pixel/dioramas.js';
import { resolvePoster } from '../data/posters.js';
import { loadWorldPosters } from '../data/world-posters.js';
import { worldFile } from '../data/title-details.js';
import { TINT, pixelIcon, segBar, worldLogo } from '../pixel/theme.js';
import { pagetopHTML, updatePagehead, mountPagetop } from './pagetop.js';

const TYPES = ['books', 'movies', 'tv', 'games'];

// ---------------------------------------------------------------------------
// All worlds
// ---------------------------------------------------------------------------

/** One world as a card, here and on the dashboard. */
export function franchiseCard(state, w, on = true) {
  const s = worldStats(state, w);
  return `<a class="wcard ${on ? '' : 'wcard--off'}" href="${franchiseHref(w.id)}" style="--tint:${TINT[w.id]}" data-world="${w.id}">
      <span class="wcard__scene"><canvas data-diorama="${w.id}" aria-hidden="true"></canvas></span>
      <span class="wcard__body">
        <span class="wcard__head">${worldLogo(w.id)}<span class="wcard__title">${w.label}</span>${on ? `<span class="wcard__pct num">${s.percent}%</span>` : ''}</span>
        ${on ? segBar(s.percent) : `<span class="wcard__ext">${w.about}</span>`}
        <span class="wcard__meta"><span><b class="num">${on ? `${s.completed}/${s.total}` : s.total}</b> ${on ? 'הושלמו' : 'כותרים'}</span>${''}
          ${s.inProgress ? `<span class="dot-active"><b class="num">${s.inProgress}</b> בתהליך</span>` : ''}</span>
      </span>
    </a>`;
}

function starWarsCard(state, on) {
  const s = categoryStats(state, 'starwars');
  return `<a class="wcard ${on ? '' : 'wcard--off'}" href="#/star-wars" style="--tint:${TINT.starwars}">
      <span class="wcard__scene"><canvas data-diorama="starwars" aria-hidden="true"></canvas></span>
      <span class="wcard__body">
        <span class="wcard__head"><img src="${pixelIcon('starwars')}" alt="" width="18" height="18"><span class="wcard__title">${CATEGORY_MAP.starwars.label}</span>${on ? `<span class="wcard__pct num">${s.percent}%</span>` : ''}</span>
        ${on ? segBar(s.percent) : '<span class="wcard__ext">כל הסרטים והסדרות, לפי סדר היציאה.</span>'}
        <span class="wcard__meta"><span><b class="num">${on ? `${s.completed}/${s.total}` : s.total}</b> ${on ? 'נצפו' : 'כותרים'}</span></span>
      </span>
    </a>`;
}

/** A card with the button that adds its franchise to the backlog or takes it out. The button is beside the link, not in it. */
const cardWithButton = (id, label, on, card) => `<div class="wbox" style="--tint:${TINT[id]}">${card}
      <button type="button" class="wbox__btn ${on ? '' : 'wbox__btn--add'}" data-action="world" data-id="${id}" data-focus-key="world-${id}" aria-label="${on ? 'הסרה מהבקלוג' : 'הוספה לבקלוג'}: ${esc(label)}">${worldButtonText(on)}</button></div>`;

const labelOf = (id) => (FRANCHISE_MAP[id] ?? CATEGORY_MAP[id]).label;

export function mountFranchises(root, { store }) {
  let stop = () => {};
  // Those in the backlog come first. The order is kept during the visit, so a card stays put when its button is pressed.
  const start = store.getState();
  const order = [...worldsOn(start), null, ...FRANCHISES.filter((w) => !isWorldOn(start, w.id))]; // null: Star Wars
  function render(state) {
    stop();
    renderInto(root, `
      <section class="pagehead pagehead--solo" style="--tint:${TINT.franchises}">
        <div class="pagehead__id">
          <span class="pagehead__icon" aria-hidden="true"><img src="${pixelIcon('franchises', 4)}" alt=""></span>
          <div><p class="eyebrow">עולמות שלמים, מההתחלה ועד הסוף</p><h1 class="page-title">פרנצ׳ייזים</h1></div>
        </div>
        <p class="pagehead__about">ספרים, סרטים, סדרות ומשחקים של אותו עולם במקום אחד, בסדר שכדאי. מה שכבר ברשימה שלך מסומן גם כאן.</p>
      </section>
      <div class="worlds">${order.map((w) => {
    const id = w?.id ?? 'starwars';
    const on = isWorldOn(state, id);
    return cardWithButton(id, labelOf(id), on, w ? franchiseCard(state, w, on) : starWarsCard(state, on));
  }).join('')}</div>`);
    stop = mountDioramas(root);
  }
  function onClick(e) {
    const id = e.target.closest('[data-action="world"]')?.dataset.id;
    if (id) toggleWorld(store, id, labelOf(id));
  }
  root.addEventListener('click', onClick);
  render(start);
  return { update: render, destroy() { stop(); root.removeEventListener('click', onClick); } };
}

// ---------------------------------------------------------------------------
// One world
// ---------------------------------------------------------------------------
const views = {}; // world id → { type, order }, survives navigation within the session

export function mountFranchise(root, { store, params, progress }) {
  const w = FRANCHISE_MAP[params.id];
  const ui = (views[w.id] ??= { type: 'all', order: w.path ? 'path' : 'release' });
  const parts = TYPES.filter((c) => w.titles.some((t) => t.category === c)).map((c) => ({ id: c, label: CATEGORY_MAP[c].label, color: TINT[c], icon: CATEGORY_MAP[c].icon }));
  const toneOf = (t) => parts.find((p) => p.id === t.category).color;
  const storyYear = new Map(w.story ?? []);
  const orders = [w.path && ['path', w.pathLabel ?? 'סדר מומלץ'], w.story && ['story', 'סדר הסיפור'], ['release', 'סדר יציאה']].filter(Boolean);
  // A stage that was already finished starts folded; one that is finished now stays open.
  const folded = new Set((() => {
    const byId = new Map(worldTitles(store.getState(), w).map((t) => [t.id, t]));
    return (w.path ?? []).filter(([, , ids]) => ids.some((id) => byId.get(id).done) && ids.every((id) => byId.get(id).done || byId.get(id).upcoming)).map(([name]) => name);
  })());
  const inOrder = (t) => ui.order !== 'story' || storyYear.has(t.id);
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  let first = true;

  const counted = parts.filter((p) => w.titles.some((t) => t.category === p.id && !t.bonus)); // no bar for what is only a bonus
  const meter = (id, label, iconName, color) => `
    <div class="sw-meter" style="--mc:${color}">
      <div class="sw-meter__head">
        <span class="sw-meter__label">${icon(iconName, { size: 15 })}${label}</span>
        <span class="sw-meter__val"><b data-ref="n-${id}"></b><span data-ref="p-${id}" class="muted"></span></span>
      </div>
      <div data-ref="bar-${id}">${progressBar(0, { color, label })}</div>
    </div>`;

  root.innerHTML = `
    ${pagetopHTML(w.id, { label: w.label, button: '<button type="button" class="px-btn" data-action="world" data-ref="world" data-focus-key="world"></button>' })}
    <section class="sw-progress card reveal">
      <div class="sw-progress__meters sw-progress__meters--fit" style="--n:${counted.length + 1}">
        ${counted.map((p) => meter(p.id, p.label, p.icon, p.color)).join('')}
        ${meter('all', 'כל העולם', 'sparkle', TINT[w.id])}
      </div>
      <p class="fr-bonus"><span data-ref="bonus"></span>${w.link ? `<a class="link-btn" href="${w.link[1]}" target="_blank" rel="noopener noreferrer">${w.link[0]} ${icon('external', { size: 12 })}</a>` : ''}</p>
    </section>
    <div class="reveal" data-ref="next"></div>
    <div class="toolbar fr-toolbar">
      <div class="tabs fr-types" role="group" aria-label="סוג">
        ${[{ id: 'all', label: 'הכול' }, ...parts].map((p) => `<button type="button" class="tab" data-action="type" data-type="${p.id}">${p.label}<span class="tab__count"></span></button>`).join('')}
      </div>
      ${orders.length > 1 ? `<div class="tabs" role="group" aria-label="סדר">
        ${orders.map(([id, label]) => `<button type="button" class="tab" data-action="order" data-order="${id}">${label}</button>`).join('')}
      </div>` : ''}
    </div>
    <div class="fr-list" data-ref="list"></div>`;

  /** One entry shows the same number here and in the list; the rest use what TMDB says. */
  const seasonsOf = (t) => (t.category !== 'tv' || t.upcoming ? null : (t.item && !t.via ? seasonCount(t.item, store.getState().media) : null) ?? t.seasons);

  function row(t, n) {
    const { item } = t;
    const cat = CATEGORY_MAP[t.category];
    const id = esc(t.id);
    const waiting = t.upcoming && !t.done;
    const release = { date: t.date, precision: t.precision ?? 'day' };
    const tags = [
      `<span class="tag fr-type">${icon(cat.icon, { size: 12 })}${cat.singular}</span>`,
      seasonsOf(t) ? `<span class="tag">${seasonsText(seasonsOf(t))}</span>` : '',
      t.animated ? '<span class="tag tag--anim">אנימציה</span>' : '',
      t.bonus ? '<span class="tag">בונוס</span>' : '',
      waiting ? `<span class="tag">${dateLabel(release)}${countdown(release) ? ` · ${countdown(release)}` : ''}</span>` : '',
      t.active ? `<span class="tag tag--live"><i></i>${DOING[t.category]}</span>` : '',
      item && !t.done && !t.active ? `<span class="tag">${icon('bookmark', { size: 12 })}ברשימה · ${statusLabel(item.status, item.category)}</span>` : '',
      t.via ? `<span class="tag fr-via" title="אותו פריט ברשימה מסמן כמה כותרים">מתוך <bdi>${esc(displayTitle(item).replace(/ – [^–]+$/, ''))}</bdi></span>` : '',
      item ? ratingBadge(item.rating) : '',
    ].join('');
    const name = shortName(t);
    const to = titleHref(w.id, t.id);
    const own = item && !t.via && resolvePoster(item) ? item : null; // an entry without a picture borrows the title's
    const art = poster(own ?? { category: t.category, title: t.title, poster: item?.poster === 'none' && !t.via ? 'none' : t.poster });
    const btn = (action, on, ic, label) => `<button type="button" class="sw-btn sw-btn--${action === 'done' ? 'watched' : 'watching'}" data-action="${action}" data-id="${id}" data-focus-key="${action}-${id}" aria-pressed="${on}" aria-label="${label}: ${esc(t.title)}">${icon(ic, { size: 14 })}<span>${label}</span></button>`;
    const add = item ? '' : `<button type="button" class="sw-btn" data-action="list" data-id="${id}" data-focus-key="list-${id}" aria-label="${waiting ? 'מחכים לזה' : 'לרשימה'}: ${esc(t.title)}">${icon(waiting ? 'hourglass' : 'bookmark', { size: 14 })}<span>${waiting ? 'מחכים לזה' : 'לרשימה'}</span></button>`;
    return `
      <article class="sw-item ${t.done ? 'sw-item--watched' : ''} ${t.active ? 'sw-item--watching' : ''}" data-title="${id}" style="--i:${Math.min(n, 14)};--tone:${toneOf(t)}">
        <div class="sw-item__rail"><span class="sw-item__n">${n + 1}</span><span class="sw-item__year">${ui.order === 'story' ? storyYear.get(t.id) || '—' : t.date.slice(0, 4)}</span></div>
        <a class="sw-item__poster" href="${to}" tabindex="-1" aria-hidden="true">${art}</a>
        <div class="sw-item__main">
          <h3 class="sw-item__title"><a href="${to}">${name}</a></h3>
          ${t.he ? `<p class="fr-he">${esc(t.he)}</p>` : ''}
          <div class="sw-item__tags">${tags}</div>
          ${item && t.active && !t.via ? progressLine(item) : ''}
        </div>
        <div class="sw-item__actions">${add}${waiting ? '' : `${btn('doing', t.active, 'play', DOING[t.category])}${btn('done', t.done, 'check', DONE[t.category])}`}</div>
      </article>`;
  }

  const show = (t) => ui.type === 'all' || t.category === ui.type;
  /** What to go on with, in the order on screen: something already started, or the first main title that wasn't seen. */
  function nextTitle(titles) {
    const byId = new Map(titles.map((t) => [t.id, t]));
    const ids = ui.order === 'path' ? w.path.flatMap(([, , list]) => list) : ui.order === 'story' ? w.story.map(([id]) => id)
      : [...titles].sort((a, b) => a.date.localeCompare(b.date)).map((t) => t.id);
    const list = ids.map((id) => byId.get(id)).filter((t) => show(t) && !t.done && !t.upcoming);
    return list.find((t) => t.active) ?? list.find((t) => !t.bonus) ?? null;
  }
  const shortName = (t) => `<bdi>${esc(t.title.replace(/ – [^–]+$/, '').replace(/ \(\d{4}\)$/, '').replace(/^(Marvel|DC)'s /, ''))}</bdi>`;
  function goTo(id) {
    const stage = ui.order === 'path' && w.path.find(([, , ids]) => ids.includes(id));
    if (stage && folded.delete(stage[0])) render(store.getState());
    const el = root.querySelector(`[data-title="${id}"]`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    el.classList.add('is-target');
    setTimeout(() => el.classList.remove('is-target'), 2600);
    el.querySelector('.sw-item__actions button')?.focus({ preventScroll: true });
  }

  function listHTML(titles) {
    let n = 0;
    if (ui.order === 'release') {
      return `<div class="sw-list">${titles.filter(show).sort((a, b) => a.date.localeCompare(b.date)).map((t) => row(t, n++)).join('')}</div>`;
    }
    const byId = new Map(titles.map((t) => [t.id, t]));
    if (ui.order === 'story') {
      return `<p class="fr-note">${w.storyNote}</p><div class="sw-list">${w.story.map(([id]) => byId.get(id)).filter(show).map((t) => row(t, n++)).join('')}</div>`;
    }
    return w.path.map(([name, why, ids]) => {
      const part = ids.map((id) => byId.get(id)).filter(show);
      if (!part.length) return '';
      const out = part.filter((t) => !t.upcoming);
      const open = !folded.has(name);
      const rows = part.map((t) => row(t, n++)).join('');
      return `<section class="fr-stage">
        <header class="fr-stage__head"><h2><button type="button" data-action="fold" data-stage="${esc(name)}" data-focus-key="fold-${esc(name)}" aria-expanded="${open}">${icon('chevronDown', { size: 18 })}${name}</button></h2><span class="num">${out.filter((t) => t.done).length}/${out.length}</span>${open ? `<p>${why}</p>` : ''}</header>
        ${open ? `<div class="sw-list">${rows}</div>` : ''}</section>`;
    }).join('');
  }

  function render(state) {
    const all = worldStats(state, w);
    updatePagehead(root, all);
    for (const c of [...counted.map((p) => p.id), 'all']) {
      const s = c === 'all' ? all : worldStats(state, w, c);
      ref(`n-${c}`).textContent = `${s.completed}/${s.total}`;
      ref(`p-${c}`).textContent = ` · ${s.percent}%`;
      setBar(ref(`bar-${c}`).firstElementChild, s.percent);
    }
    ref('bonus').innerHTML = all.bonus.total ? `ועוד בונוס, למי שרוצה: <b class="num">${all.bonus.completed}/${all.bonus.total}</b>` : '';
    const on = isWorldOn(state, w.id);
    const button = ref('world');
    button.classList.toggle('px-btn--primary', !on);
    button.textContent = worldButtonText(on);
    root.querySelectorAll('[data-type]').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.type === ui.type));
      b.querySelector('.tab__count').textContent = w.titles.filter((t) => inOrder(t) && (b.dataset.type === 'all' || t.category === b.dataset.type)).length;
    });
    root.querySelectorAll('[data-order]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.order === ui.order)));
    root.querySelectorAll('.fr-toolbar .tab').forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('aria-selected')));
    const list = ref('list');
    list.classList.toggle('is-animating', first);
    const pressed = list.contains(document.activeElement) ? document.activeElement.dataset.focusKey : null;
    const titles = worldTitles(state, w);
    renderInto(list, listHTML(titles));
    const next = nextTitle(titles);
    renderInto(ref('next'), next ? `<button type="button" class="fr-next px-frame" data-action="next" data-id="${esc(next.id)}" data-focus-key="next" style="--tone:${toneOf(next)}">
      <span class="fr-next__k">${next.active ? 'באמצע' : 'הבא שלי'}</span><b>${shortName(next)}</b><span class="tag fr-type">${icon(CATEGORY_MAP[next.category].icon, { size: 12 })}${CATEGORY_MAP[next.category].singular}</span>${icon('chevronDown', { size: 18 })}</button>` : '');
    // "Add to list" is gone once pressed: stay on the same row.
    if (pressed?.startsWith('list-') && !list.contains(document.activeElement)) {
      const id = pressed.slice(5);
      (list.querySelector(`[data-focus-key="done-${id}"]`) ?? list.querySelector(`[data-title="${id}"] .sw-item__title a`))?.focus({ preventScroll: true });
    }
    hydratePosters(list);
    if (first) animateIn(root);
    first = false;
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action, id } = el.dataset;
    switch (action) {
      case 'next': goTo(id); break;
      case 'fold': if (!folded.delete(el.dataset.stage)) folded.add(el.dataset.stage); render(store.getState()); break;
      case 'type': ui.type = el.dataset.type; render(store.getState()); break;
      case 'order': ui.order = el.dataset.order; render(store.getState()); break;
      case 'done': markTitle(store, w, id, 'completed'); break;
      case 'doing': markTitle(store, w, id, 'in_progress'); break;
      case 'list': markTitle(store, w, id, 'planned'); break;
      case 'progress': progress.edit(id); break;
      case 'progress-bump': progress.bump(id); break;
      case 'world': toggleWorld(store, w.id, w.label); break;
      default: break;
    }
  }

  root.addEventListener('click', onClick);
  render(store.getState());
  let gone = false;
  loadWorldPosters().then((changed) => { if (changed && !gone) render(store.getState()); });
  worldFile(w.id).catch(() => { /* the title's page asks again */ });
  const stopBanner = mountPagetop(root, w.id);
  return {
    update: render,
    destroy() { gone = true; root.removeEventListener('click', onClick); stopBanner(); },
  };
}
