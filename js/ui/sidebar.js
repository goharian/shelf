import { CATEGORIES, MARVEL_URL } from '../data/constants.js';
import { categoryStats, overallStats } from '../data/selectors.js';
import { icon } from './icons.js';
import { canInstall } from './install.js';
import { versionLabel } from './updates.js';
import { MOD_LABEL } from './palette.js';
import { relTime } from './syncDialog.js';
import { pixelIcon, TINT } from '../pixel/theme.js';
import { spriteURL, setup, animate } from '../pixel/pixel.js';
import { HUD } from '../pixel/sprites.js';
import { waitingCount } from '../data/releases.js';
import { isWorldOn, worldsOn } from '../data/franchises.js';
import { evaluate, summary } from '../data/achievements.js';

const CHEST = spriteURL(HUD.chest.rows, HUD.chest.pal, 3);

const href = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);

function syncButton(s) {
  if (!s?.available) return '';
  if (!s?.connected) {
    return `<button type="button" class="nav__link nav__btn" data-action="sync"><span class="nav__icon">${icon('cloud', { size: 17 })}</span><span class="nav__label">התחברות עם Google</span></button>`;
  }
  const problem = ['auth', 'error', 'offline'].includes(s.state);
  const label = s.state === 'syncing' || s.state === 'pending' ? 'מסנכרן…'
    : problem ? (s.state === 'offline' ? 'לא מחובר לאינטרנט' : 'בעיה בסנכרון')
    : 'מסונכרן';
  const meta = problem || s.state === 'syncing' || s.state === 'pending' ? '' : relTime(s.lastSyncAt);
  return `<button type="button" class="nav__link nav__btn sync-btn sync-btn--${problem ? 'problem' : s.state}" data-action="sync" title="סנכרון: ${label}">
      <span class="nav__icon">${icon('cloud', { size: 17 })}<i class="sync-btn__dot"></i></span><span class="nav__label">${label}</span>${meta ? `<span class="sync-btn__meta">${meta}</span>` : ''}</button>`;
}

export function renderSidebar(el, state, activeKey, sync = null) {
  const link = (key, to, label, count, keyHint, ext = false) => `
    <a class="nav__link ${activeKey === key ? 'is-active' : ''}" href="${to}" ${activeKey === key ? 'aria-current="page"' : ''}
       ${ext ? 'target="_blank" rel="noopener noreferrer"' : ''} style="--tint:${TINT[key]}">
      <span class="nav__cursor" aria-hidden="true">▶</span>
      <img class="nav__px" src="${pixelIcon(key)}" alt="" width="18" height="18">
      <span class="nav__label">${label}</span>
      ${count !== '' ? `<span class="nav__count">${count}</span>` : ''}
      ${ext ? icon('external', { size: 13, cls: 'nav__ext' }) : ''}
      ${keyHint != null ? `<kbd class="nav__key">${keyHint}</kbd>` : ''}
    </a>`;

  const stats = overallStats(state);
  const trophySum = summary(evaluate(state));
  el.innerHTML = `
    <div class="brand">
      <span class="brand__mark" aria-hidden="true"><img src="${CHEST}" alt="" width="36" height="36"></span>
      <span class="brand__text"><b>מדף</b><small>קובץ שמירה 01</small></span>
      <button type="button" class="icon-btn sidebar__close" data-action="close-nav" aria-label="סגירת תפריט">${icon('x')}</button>
    </div>
    <button type="button" class="cmdk-btn" data-action="palette" aria-keyshortcuts="Control+K Meta+K">
      ${icon('search', { size: 16 })}<span>חיפוש ופקודות</span><span class="cmdk-btn__keys"><kbd class="kbd">${MOD_LABEL}</kbd><kbd class="kbd">K</kbd></span>
    </button>
    <nav class="nav" aria-label="ניווט ראשי">
      <p class="nav__section">מפת העולם</p>
      ${link('dashboard', '#/', 'נקודת השמירה', `${stats.percent}%`, 0)}
      ${link('trophies', '#/trophies', 'חדר הגביעים', `${trophySum.unlocked}/${trophySum.total}`, 9)}
      ${link('soon', '#/soon', 'בקרוב', `x${waitingCount(state)}`, 'S')}
      ${CATEGORIES.map((c, i) => link(c.id, href(c.id), c.label, `x${categoryStats(state, c.id).total}`, i + 1)).join('')}
      ${link('franchises', '#/worlds', 'פרנצ׳ייזים', `x${worldsOn(state).length + 1}`, 8)}
      ${isWorldOn(state, 'marvel') ? '' : link('marvel', MARVEL_URL, 'מארוול', '', null, true)}
    </nav>
    <div class="sidebar__foot">
      ${sync?.available ? '<p class="nav__section">סנכרון</p>' : ''}
      ${syncButton(sync)}
      ${canInstall() ? `<button type="button" class="nav__link nav__btn" data-action="install"><span class="nav__icon">${icon('download', { size: 17 })}</span><span class="nav__label">התקנה כאפליקציה</span></button>` : ''}
      <button type="button" class="nav__link nav__btn" data-action="update" title="הגרסה הזו עלתה ב־${versionLabel()}"><span class="nav__icon">${icon('refresh', { size: 17 })}</span><span class="nav__label">בדיקת עדכון</span><span class="sync-btn__meta num">${versionLabel().split(',')[0]}</span></button>
      <p class="nav__section">גיבוי ונתונים</p>
      <button type="button" class="nav__link nav__btn" data-action="export">${`<span class="nav__icon">${icon('download', { size: 17 })}</span>`}<span class="nav__label">ייצוא ל-JSON</span></button>
      <button type="button" class="nav__link nav__btn" data-action="import">${`<span class="nav__icon">${icon('upload', { size: 17 })}</span>`}<span class="nav__label">ייבוא מגיבוי</span></button>
      <button type="button" class="nav__link nav__btn nav__btn--danger" data-action="reset">${`<span class="nav__icon">${icon('reset', { size: 17 })}</span>`}<span class="nav__label">איפוס הרשימה</span></button>
      <div class="save-note">
        <span class="save-fire" aria-hidden="true"></span>
        <span><b>המשחק נשמר</b><small>${sync?.connected ? 'כל שינוי נשמר ומסונכרן' : 'כל שינוי נשמר בדפדפן'}</small></span>
      </div>
    </div>`;
  mountFire(el.querySelector('.save-fire'));
}

// A tiny campfire next to "game saved". One animation loop for the whole app; re-renders just move the canvas.
let fire = null;
function mountFire(slot) {
  if (!slot) return;
  if (!fire) {
    const cv = document.createElement('canvas');
    const ctx = setup(cv, 14, 14, 2);
    animate((f) => {
      ctx.clearRect(0, 0, 14, 14);
      ctx.fillStyle = '#5b3a24'; ctx.fillRect(2, 12, 10, 1); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(3, 11, 8, 1);
      for (let i = -3; i <= 3; i += 1) {
        const h = Math.max(1, (4 - Math.abs(i)) * 2 - ((f * 7 + i * 3) % 3));
        for (let k = 0; k < h; k += 1) {
          const t = k / h;
          ctx.fillStyle = t < 0.3 ? '#fff1b0' : t < 0.6 ? '#ffad42' : t < 0.85 ? '#f2603a' : '#a8302a';
          ctx.fillRect(7 + i, 10 - k, 1, 1);
        }
      }
    }, cv);
    fire = cv;
  }
  slot.appendChild(fire);
}
