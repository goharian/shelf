// חדר הגביעים — the hall of fame: an animated hall banner, your rank and score, the trophy closest
// to unlocking, and every achievement as a plaque (secret ones stay hidden until earned).

import { evaluate, summary, nextUp, SECTIONS, TIERS, TIER_ORDER, levelOf } from '../data/achievements.js';
import { overallStats } from '../data/selectors.js';
import { esc } from '../ui/dom.js';
import { say, chiptune } from '../ui/dialogue.js';
import { mountBanner } from '../pixel/banner.js';
import { createHall } from '../pixel/hall.js';
import { pixelIcon, segBar, trophyIcon } from '../pixel/theme.js';

const dateFmt = (iso) => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'short', year: 'numeric' });

function plaque(a, i) {
  const hidden = a.secret && !a.unlocked;
  const pct = a.goal ? Math.round((a.progress / a.goal) * 100) : 0;
  const foot = a.unlocked
    ? `<span class="ach__done">✓ ${a.at ? `הושג ב־${dateFmt(a.at)}` : 'הושג'}</span>`
    : a.goal > 1 && !hidden
      ? `<span class="ach__prog">${segBar(pct, 12)}<span class="num">${a.progress}/${a.goal}</span></span>`
      : `<span class="ach__lock">${hidden ? 'הישג סודי' : 'נעול'}</span>`;
  return `
    <article class="ach ach--${a.tier} ${a.unlocked ? 'is-unlocked' : 'is-locked'}" style="--tier:${TIERS[a.tier].color};--i:${Math.min(i, 20)}">
      <span class="ach__icon" aria-hidden="true"><img src="${trophyIcon(a.tier, a.unlocked, 3)}" alt="" width="36" height="36">
        ${a.world && !hidden ? `<img class="ach__world" src="${pixelIcon(a.world, 1)}" alt="" width="9" height="9">` : ''}</span>
      <div class="ach__body">
        <h3 class="ach__name">${hidden ? '???' : esc(a.name)}</h3>
        <p class="ach__desc">${hidden ? 'הישג סודי. ימשיך להיות סוד עד שמגיעים אליו.' : esc(a.desc)}</p>
        <div class="ach__foot">${foot}<span class="ach__tier">${TIERS[a.tier].label} · <span class="num">${TIERS[a.tier].points}</span></span></div>
      </div>
    </article>`;
}

function bodyHTML(state) {
  const list = evaluate(state);
  const sum = summary(list);
  const next = nextUp(list);
  const lvl = levelOf(overallStats(state).completed);
  const rankPct = sum.next ? Math.round(((sum.score - sum.rank.min) / (sum.next.min - sum.rank.min)) * 100) : 100;

  const tiers = TIER_ORDER.map((t) => `
    <div class="tierbox tierbox--${t}" style="--tier:${TIERS[t].color}">
      <img src="${trophyIcon(t, sum.tiers[t].unlocked > 0, 2)}" alt="" width="24" height="24">
      <span class="tierbox__label">${TIERS[t].label}</span>
      <b class="num">${sum.tiers[t].unlocked}/${sum.tiers[t].total}</b>
    </div>`).join('');

  const nextCard = next ? `
    <section class="nextup" style="--tier:${TIERS[next.tier].color}" aria-label="הגביע הבא">
      <span class="nextup__icon" aria-hidden="true"><img src="${trophyIcon(next.tier, false, 4)}" alt="" width="48" height="48"></span>
      <div class="nextup__body">
        <p class="eyebrow">הגביע הבא בתור</p>
        <h2 class="nextup__name">${esc(next.name)}</h2>
        <p class="nextup__desc">${esc(next.desc)}</p>
        <div class="nextup__bar">${segBar(Math.round((next.progress / next.goal) * 100), 24)}<span class="num">${next.progress}/${next.goal}</span></div>
      </div>
      <p class="nextup__left">עוד <b class="num">${next.goal - next.progress}</b></p>
    </section>` : '';

  const sections = SECTIONS.map((sec) => {
    const items = list.filter((a) => a.section === sec.id);
    if (!items.length) return '';
    const got = items.filter((a) => a.unlocked).length;
    return `
      <section class="achsec">
        <div class="block__head"><h2>${sec.label}</h2><span class="block__count num">${got}/${items.length}</span><span class="achsec__sub">${sec.sub}</span></div>
        <div class="achgrid">${items.map(plaque).join('')}</div>
      </section>`;
  }).join('');

  return {
    sum,
    head: `
      <div class="hallhead__id">
        <span class="hallhead__icon" aria-hidden="true"><img src="${trophyIcon('gold', sum.unlocked > 0, 4)}" alt="" width="48" height="48"></span>
        <div><p class="eyebrow">היכל התהילה · כל מה שהשגת</p><h1 class="page-title">חדר הגביעים</h1></div>
      </div>
      <div class="rank">
        <div class="rank__top"><span class="rank__label">דרגה</span><b class="rank__name">${sum.rank.name}</b><span class="xp__lv num">LV ${lvl}</span></div>
        ${segBar(rankPct, 20)}
        <p class="rank__next"><span class="num">${sum.score}</span> נקודות${sum.next ? ` · עוד <span class="num">${sum.next.min - sum.score}</span> ל${sum.next.name}` : ' · הדרגה הגבוהה ביותר'}</p>
      </div>
      <div class="hallhead__count">
        <b class="num">${sum.unlocked}<span>/${sum.total}</span></b>
        <span>גביעים</span>
      </div>`,
    rest: `
      <div class="tiers">${tiers}</div>
      ${nextCard}
      ${sections}`,
  };
}

export function mountTrophies(root, { store }) {
  let data = { list: evaluate(store.getState()) };
  data.sum = summary(data.list);
  const first = bodyHTML(store.getState());
  root.innerHTML = `
    <div class="pagetop reveal" style="--tint:#f2c14e">
      <header class="banner banner--hall" aria-label="היכל התהילה">
        <canvas data-layer="bg" aria-hidden="true"></canvas>
        <canvas data-layer="front" aria-hidden="true"></canvas>
        <div class="banner__spots" aria-hidden="true"></div>
      </header>
      <section class="pagehead hallhead" data-ref="head">${first.head}</section>
    </div>
    <div class="hallbody" data-ref="rest">${first.rest}</div>`;

  const hall = createHall(() => data);
  const banner = mountBanner(root.querySelector('.banner'), hall, { say, extras: { chiptune } });

  return {
    update(state) {
      data = { list: evaluate(state) };
      data.sum = summary(data.list);
      const b = bodyHTML(state);
      root.querySelector('[data-ref="head"]').innerHTML = b.head;
      root.querySelector('[data-ref="rest"]').innerHTML = b.rest;
      banner.redraw();
    },
    destroy() { banner(); },
  };
}
