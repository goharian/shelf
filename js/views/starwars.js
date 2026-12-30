import { CATEGORY_MAP, SW_STATUSES } from '../data/constants.js';
import { starWarsStats, sortSwByRelease, swSection, matchesQuery } from '../data/selectors.js';
import { seasonsText } from '../data/episodes.js';
import { isWorldOn } from '../data/franchises.js';
import { esc, renderInto, debounce, quoted, textDir } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { askBeforeRemove, progressBar, setBar, animateIn, poster, hydratePosters } from '../ui/components.js';
import { swDialog } from '../ui/dialogs.js';
import { toast } from '../ui/toast.js';
import { toggleWorld, worldButtonText } from '../ui/markTitle.js';
import { emptyScene, mountEmpty } from '../pixel/empties.js';
import { pagetopHTML, updatePagehead, mountPagetop } from './pagetop.js';

const ui = { tab: 'all', query: '', filter: 'all' };

const TABS = [
  { id: 'all', label: 'הכול', hint: 'סדר יציאה' },
  { id: 'films', label: 'סרטים' },
  { id: 'series', label: 'סדרות ואנימציה' },
];

function meter(key, label, iconName) {
  return `
    <div class="sw-meter sw-meter--${key}">
      <div class="sw-meter__head">
        <span class="sw-meter__label">${icon(iconName, { size: 15 })}${label}</span>
        <span class="sw-meter__val"><b data-ref="${key}-count"></b><span data-ref="${key}-pct" class="muted"></span></span>
      </div>
      <div data-ref="${key}-bar">${progressBar(0, { color: `var(--sw-${key})`, label })}</div>
    </div>`;
}

function shell() {
  return `
    ${pagetopHTML('starwars', { button: `<div class="pagehead__acts">
      <button type="button" class="px-btn px-btn--primary" data-action="add">+ כותר חדש</button>
      <button type="button" class="px-btn" data-action="world" data-ref="world"></button></div>` })}

    <section class="sw-progress card reveal">
      <div class="sw-progress__meters">
        ${meter('films', 'סרטים', 'film')}
        ${meter('series', 'סדרות ואנימציה', 'tv')}
        ${meter('all', 'כל הפרנצ׳ייז', 'sparkle')}
      </div>
    </section>

    <div class="toolbar reveal">
      <div class="tabs" role="tablist" aria-label="תצוגה">
        ${TABS.map((t) => `<button type="button" role="tab" class="tab" data-action="tab" data-tab="${t.id}" aria-selected="${ui.tab === t.id}">${t.label}<span class="tab__count" data-ref="tab-${t.id}"></span></button>`).join('')}
      </div>
      <label class="search">
        ${icon('search', { size: 16 })}
        <span class="sr-only">חיפוש לפי שם</span>
        <input type="search" class="input" data-ref="q" placeholder="חיפוש כותר…" value="${esc(ui.query)}" autocomplete="off" dir="auto">
      </label>
      <label class="select-wrap select-wrap--toolbar">
        <span class="sr-only">סינון לפי מצב צפייה</span>
        <select class="input input--sm" data-ref="filter" aria-label="סינון לפי מצב צפייה">
          <option value="all">כל המצבים</option>
          ${SW_STATUSES.map((s) => `<option value="${s.id}" ${ui.filter === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>
        ${icon('chevronDown', { size: 14 })}
      </label>
    </div>
    <div class="sw-list" data-ref="list"></div>`;
}

function row(t, n) {
  const section = swSection(t);
  const isSeries = t.format === 'series';
  const watched = t.status === 'watched';
  const watching = t.status === 'watching';
  const id = esc(t.id);
  const seasonsDone = t.seasons.filter(Boolean).length;
  const tags = [
    `<span class="tag tag--${t.format}">${icon(isSeries ? 'tv' : 'film', { size: 12 })}${isSeries ? 'סדרה' : 'סרט'}</span>`,
    t.animated ? '<span class="tag tag--anim">אנימציה</span>' : '',
    isSeries ? `<span class="tag">${seasonsText(t.seasons.length)}</span>` : '',
    watching ? `<span class="tag tag--live"><i></i>צופה עכשיו</span>` : '',
  ].join('');

  const seasons = isSeries && t.seasons.length > 1 ? `
    <div class="seasons" role="group" aria-label="עונות">
      ${t.seasons.map((on, i) => `<button type="button" class="season ${on ? 'season--on' : ''}" data-action="season" data-id="${id}" data-index="${i}" data-focus-key="season-${id}-${i}" aria-pressed="${on}" aria-label="עונה ${i + 1}" title="עונה ${i + 1}">${i + 1}</button>`).join('')}
      <span class="seasons__count">${seasonsDone}/${t.seasons.length} עונות</span>
    </div>` : '';

  return `
    <article class="sw-item sw-item--${section} ${watched ? 'sw-item--watched' : ''} ${watching ? 'sw-item--watching' : ''}" style="--i:${Math.min(n, 14)}">
      <div class="sw-item__rail">
        <span class="sw-item__n">${n + 1}</span>
        <span class="sw-item__year">${esc(t.released.slice(0, 4))}</span>
      </div>
      <button type="button" class="sw-item__poster" data-action="open" data-id="${id}" tabindex="-1" aria-hidden="true">${poster({ ...t, category: 'starwars' })}</button>
      <div class="sw-item__main">
        <h3 class="sw-item__title"><a href="#/i/${encodeURIComponent(t.id)}"><bdi>${esc(t.title)}</bdi></a></h3>
        <div class="sw-item__tags">${tags}</div>
        ${seasons}
        ${t.notes ? `<p class="item__notes">${icon('notes', { size: 13 })}<span dir="${textDir(t.notes)}">${esc(t.notes)}</span></p>` : ''}
      </div>
      <div class="sw-item__actions">
        <button type="button" class="sw-btn sw-btn--watching" data-action="watching" data-id="${id}" data-focus-key="watching-${id}" aria-pressed="${watching}" title="${watching ? 'הפסקת סימון צפייה' : 'סימון שזה בצפייה עכשיו'}">
          ${icon('play', { size: 14 })}<span>צופה</span>
        </button>
        <button type="button" class="sw-btn sw-btn--watched" data-action="watched" data-id="${id}" data-focus-key="watched-${id}" aria-pressed="${watched}" title="${watched ? 'ביטול סימון נצפה' : 'סימון כנצפה'}">
          ${icon('check', { size: 14 })}<span>נצפה</span>
        </button>
        <span class="sw-item__tools">
          <button type="button" class="icon-btn" data-action="edit" data-id="${id}" aria-label="עריכה: ${esc(t.title)}" title="עריכה">${icon('pencil', { size: 15 })}</button>
          <button type="button" class="icon-btn icon-btn--danger" data-action="delete" data-id="${id}" aria-label="מחיקה: ${esc(t.title)}" title="מחיקה">${icon('trash', { size: 15 })}</button>
        </span>
      </div>
    </article>`;
}

export function mountStarWars(root, { store, openEntity, toggleDone }) {
  root.innerHTML = shell();
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  const asking = askBeforeRemove();
  let firstRender = true;
  let stopEmpty = () => {};

  function render(state) {
    const st = starWarsStats(state);
    updatePagehead(root, { ...st.all, inProgress: state.starWars.filter((t) => t.status === 'watching').length }, { sw: true });
    ref('world').textContent = worldButtonText(isWorldOn(state, 'starwars'));
    for (const key of ['films', 'series', 'all']) {
      ref(`${key}-count`).textContent = `${st[key].completed}/${st[key].total}`;
      ref(`${key}-pct`).textContent = ` · ${st[key].percent}%`;
      setBar(ref(`${key}-bar`).firstElementChild, st[key].percent);
    }
    ref('tab-all').textContent = st.all.total;
    ref('tab-films').textContent = st.films.total;
    ref('tab-series').textContent = st.series.total;
    root.querySelectorAll('[data-action="tab"]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === ui.tab)));

    // Number titles by release order within the active tab (unaffected by search/filter).
    const ordered = sortSwByRelease(state.starWars).filter((t) => ui.tab === 'all' || swSection(t) === ui.tab);
    const visible = ordered
      .map((t, n) => ({ t, n }))
      .filter(({ t }) => (ui.filter === 'all' || t.status === ui.filter) && matchesQuery(t.title, ui.query));

    const listEl = ref('list');
    listEl.classList.toggle('is-animating', firstRender);
    stopEmpty();
    renderInto(listEl, visible.length
      ? visible.map(({ t, n }) => row(t, n)).join('')
      : emptyScene(state.starWars.length ? 'search' : 'starwars'));
    stopEmpty = mountEmpty(listEl);
    hydratePosters(listEl);
    if (firstRender) animateIn(root);
    firstRender = false;
  }

  async function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'SELECT') return;
    const { action, id } = el.dataset;
    if (action !== 'delete-yes') asking.stop();
    switch (action) {
      case 'tab': ui.tab = el.dataset.tab; render(store.getState()); break;
      case 'world': toggleWorld(store, 'starwars', CATEGORY_MAP.starwars.label); break;
      case 'watched': toggleDone('sw', id); break;
      case 'watching': store.toggleSwWatching(id); break;
      case 'season': store.toggleSwSeason(id, Number(el.dataset.index)); break;
      case 'add': {
        const res = await swDialog({ defaultFormat: ui.tab === 'series' ? 'series' : 'film' });
        if (res?.action === 'save') {
          const t = store.addSwTitle({ ...res.data, seasons: Array(res.data.format === 'series' ? res.data.seasonCount : 1).fill(false) });
          toast(`${quoted(t.title)} נוסף לרשימה`, { tone: 'success' });
        }
        break;
      }
      case 'open': openEntity('starwars', id); break;
      case 'edit': openEditor(id); break;
      case 'delete': if (!asking.ask(el, id)) remove(id); break;
      case 'delete-yes': asking.stop(); remove(id); break;
      default: break;
    }
  }

  async function openEditor(id) {
    const t = store.getState().starWars.find((x) => x.id === id);
    if (!t) return;
    const res = await swDialog({ title: t });
    if (res?.action === 'save') {
      if (!store.updateSwTitle(id, res.data)) toast('הפריט הוסר בינתיים במכשיר אחר, אז השינוי לא נשמר', { tone: 'error' });
    } else if (res?.action === 'delete') remove(id);
  }

  function remove(id) {
    const out = store.removeSwTitle(id);
    if (out) toast(`${quoted(out.removed.title)} הוסר`, { actionLabel: 'ביטול', onAction: () => store.restoreSwTitle(out.removed, out.index) });
  }

  function onChange(e) {
    if (e.target.dataset.ref === 'filter') { ui.filter = e.target.value; render(store.getState()); }
  }
  const onSearch = debounce((v) => { ui.query = v; render(store.getState()); }, 120);
  function onInput(e) { if (e.target.dataset.ref === 'q') onSearch(e.target.value); }

  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('input', onInput);
  render(store.getState());
  const stopBanner = mountPagetop(root, 'starwars');

  return {
    update: render,
    openEditor,
    destroy() {
      onSearch.cancel();
      asking.stop();
      stopEmpty();
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      root.removeEventListener('input', onInput);
      stopBanner();
    },
  };
}
