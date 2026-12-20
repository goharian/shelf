import { CATEGORIES, CATEGORY_MAP, MARVEL_URL } from '../data/constants.js';
import { overallStats, categoryStats, nowPlaying, sortSwByRelease, completionsByDay, dayKey } from '../data/selectors.js';
import { esc, formatNumber } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { categoryChip, progressBar, progressRing, priorityBadge, animateIn, setBar, setRing, poster, hydratePosters } from '../ui/components.js';
import { itemDialog } from '../ui/dialogs.js';
import { toast } from '../ui/toast.js';

const href = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);

function summary(state) {
  const s = overallStats(state);
  const rest = s.total - s.completed - s.inProgress;
  const w = (n) => (s.total ? (n / s.total) * 100 : 0);
  return `
    <section class="summary card reveal">
      <div data-ref="ring">${progressRing(s.percent, { size: 140, label: `${s.percent}% מהבקלוג הושלמו` })}</div>
      <div class="summary__body">
        <div class="stats">
          <div class="stat"><span class="stat__label">${icon('layers', { size: 15 })}סה״כ פריטים</span><b class="stat__value" data-ref="total">${formatNumber(s.total)}</b></div>
          <div class="stat stat--done"><span class="stat__label">${icon('checkCircle', { size: 15 })}הושלמו</span><b class="stat__value" data-ref="done">${formatNumber(s.completed)}</b></div>
          <div class="stat stat--active"><span class="stat__label">${icon('play', { size: 15 })}בתהליך</span><b class="stat__value" data-ref="active">${formatNumber(s.inProgress)}</b></div>
        </div>
        <div class="stack" aria-hidden="true">
          <span class="stack__seg stack__seg--done" data-ref="seg-done" style="width:${w(s.completed)}%"></span>
          <span class="stack__seg stack__seg--active" data-ref="seg-active" style="width:${w(s.inProgress)}%"></span>
          <span class="stack__seg stack__seg--rest" data-ref="seg-rest" style="width:${w(rest)}%"></span>
        </div>
        <div class="legend">
          <span><i class="dot dot--done"></i>הושלם</span>
          <span><i class="dot dot--active"></i>בתהליך</span>
          <span><i class="dot dot--rest"></i>מחכה בתור</span>
        </div>
      </div>
    </section>`;
}

/** Up to three posters fanned on each category card: in-progress first, then high priority. */
function posterStack(state, catId) {
  const rank = { in_progress: 0, watching: 0, to_watch: 1 };
  const pool = catId === 'starwars'
    ? sortSwByRelease(state.starWars).map((t) => ({ ...t, category: 'starwars' }))
    : state.items.filter((i) => i.category === catId)
      .map((i, n) => ({ ...i, _n: n }))
      .sort((a, b) => (rank[a.status] ?? 2) - (rank[b.status] ?? 2) || (a.priority === 'high' ? 0 : 1) - (b.priority === 'high' ? 0 : 1) || a._n - b._n);
  const picks = pool.filter((x) => x.status !== 'completed' && x.status !== 'watched' && x.status !== 'abandoned').slice(0, 3);
  return picks.map((x) => poster(x, { cls: 'poster--mini' })).join('');
}

function categoryCard(state, c, i) {
  const s = categoryStats(state, c.id);
  const unit = c.id === 'starwars' ? 'כותרים' : 'פריטים';
  const meta = s.total
    ? `${s.total} ${unit} · ${s.completed} הושלמו${s.inProgress ? ` · ${s.inProgress} ${c.id === 'starwars' ? 'בצפייה' : 'בתהליך'}` : ''}`
    : 'עדיין ריק — זה הזמן להוסיף';
  return `
    <a class="cat-card reveal" href="${href(c.id)}" style="--c:${c.color};--i:${i}" data-cat="${c.id}">
      <div class="cat-card__top">
        ${categoryChip(c.id, 42)}
        <span class="cat-card__stack" data-ref="stack">${posterStack(state, c.id)}</span>
      </div>
      <h3 class="cat-card__title">${c.label}</h3>
      <p class="cat-card__meta" data-ref="meta">${meta}</p>
      <div class="cat-card__progress">
        ${progressBar(s.percent, { color: c.color, label: `התקדמות ב${c.label}` })}
        <span class="cat-card__pct" data-ref="pct">${s.percent}%</span>
      </div>
    </a>`;
}

function marvelCard(i) {
  return `
    <a class="cat-card cat-card--marvel reveal" href="${MARVEL_URL}" target="_blank" rel="noopener noreferrer" style="--c:#f05252;--i:${i}">
      <div class="cat-card__top">
        <span class="cat-chip" style="--c:#f05252;--s:42px">${icon('shield', { size: 20 })}</span>
        <span class="ext-badge">${icon('external', { size: 12 })}אתר חיצוני</span>
      </div>
      <h3 class="cat-card__title">מארוול</h3>
      <p class="cat-card__desc">סדר הצפייה המלא ומעקב אחרי מה שכבר נצפה מנוהלים באתר ייעודי — בלי לשכפל כאן קטלוג.</p>
      <span class="cat-card__link">לרשימת הצפייה ${icon('chevronLeft', { size: 14 })}</span>
    </a>`;
}

function nowPlayingSection(state) {
  const list = nowPlaying(state);
  if (!list.length) return '';
  const rows = list.slice(0, 8).map((x) => {
    const c = CATEGORY_MAP[x.category];
    return `
      <a class="np-row" href="${href(x.category)}" style="--c:${c.color}">
        ${poster(x, { cls: 'poster--thumb' })}
        <span class="np-row__text"><span class="np-row__title"><bdi>${esc(x.title)}</bdi></span><span class="np-row__cat">${c.label}</span></span>
        ${x.kind === 'item' ? priorityBadge(x.priority, { withLabel: false }) : ''}
        ${icon('chevronLeft', { size: 16, cls: 'np-row__chev' })}
      </a>`;
  }).join('');
  return `
    <section class="section reveal" data-ref="now">
      <div class="section__head"><h2 class="section__title">${icon('play', { size: 16 })}בתהליך עכשיו</h2><span class="muted">${list.length}</span></div>
      <div class="np-list card">${rows}</div>
    </section>`;
}

const WEEKS = 26;
const MONTHS = ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'];
const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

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
      const dateLabel = date.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' });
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

function template(state) {
  return `
    <section class="page-head reveal">
      <div>
        <p class="eyebrow">2027 ואילך</p>
        <h1 class="page-title">הבקלוג שלי</h1>
        <p class="page-sub">מה לשחק, לקרוא, לראות ולשמוע — בקצב שלי.</p>
      </div>
      <button type="button" class="btn btn--primary" data-action="add">${icon('plus', { size: 16 })}<span>פריט חדש</span></button>
    </section>
    ${summary(state)}
    <section class="section">
      <div class="section__head"><h2 class="section__title">קטגוריות</h2></div>
      <div class="cat-grid">
        ${CATEGORIES.map((c, i) => categoryCard(state, c, i)).join('')}
        ${marvelCard(CATEGORIES.length)}
      </div>
    </section>
    <div data-ref="now-wrap">${nowPlayingSection(state)}</div>
    <div data-ref="activity-wrap">${activitySection(state)}</div>`;
}

export function mountDashboard(root, { store }) {
  root.innerHTML = template(store.getState());
  animateIn(root);
  hydratePosters(root);

  const ref = (name, scope = root) => scope.querySelector(`[data-ref="${name}"]`);

  async function onClick(e) {
    if (!e.target.closest('[data-action="add"]')) return;
    const res = await itemDialog({ category: 'games' });
    if (res?.action === 'save') {
      const item = store.addItem(res.data);
      toast(`"${item.title}" נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success' });
    }
  }
  root.addEventListener('click', onClick);

  return {
    update(state) {
      // Patch values in place so transitions play instead of re-rendering everything.
      const s = overallStats(state);
      setRing(ref('ring').firstElementChild, s.percent);
      ref('total').textContent = formatNumber(s.total);
      ref('done').textContent = formatNumber(s.completed);
      ref('active').textContent = formatNumber(s.inProgress);
      const w = (n) => `${s.total ? (n / s.total) * 100 : 0}%`;
      ref('seg-done').style.width = w(s.completed);
      ref('seg-active').style.width = w(s.inProgress);
      ref('seg-rest').style.width = w(s.total - s.completed - s.inProgress);

      CATEGORIES.forEach((c, i) => {
        const card = root.querySelector(`[data-cat="${c.id}"]`);
        const tmp = document.createElement('div');
        tmp.innerHTML = categoryCard(state, c, i);
        const fresh = tmp.firstElementChild;
        const stack = ref('stack', fresh).innerHTML;
        if (ref('stack', card).dataset.sig !== stack.length + stack.slice(0, 400)) {
          ref('stack', card).innerHTML = stack;
          ref('stack', card).dataset.sig = stack.length + stack.slice(0, 400);
        }
        ref('meta', card).textContent = ref('meta', fresh).textContent;
        ref('pct', card).textContent = ref('pct', fresh).textContent;
        setBar(card.querySelector('.bar'), categoryStats(state, c.id).percent);
      });
      ref('now-wrap').innerHTML = nowPlayingSection(state).replace('section reveal', 'section');
      ref('activity-wrap').innerHTML = activitySection(state).replace('section reveal', 'section');
      hydratePosters(root);
    },
    destroy() { root.removeEventListener('click', onClick); },
  };
}
