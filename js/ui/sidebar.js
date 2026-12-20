import { CATEGORIES, MARVEL_URL } from '../data/constants.js';
import { categoryStats } from '../data/selectors.js';
import { icon } from './icons.js';
import { MOD_LABEL } from './palette.js';
import { getTheme } from './theme.js';
import { relTime } from './syncDialog.js';

const href = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);

function syncButton(s) {
  if (!s?.connected) {
    return `<button type="button" class="nav__link nav__btn" data-action="sync"><span class="nav__icon">${icon('cloud', { size: 17 })}</span><span class="nav__label">חיבור בין מכשירים</span></button>`;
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
  const link = (key, to, label, iconHtml, count = '') => `
    <a class="nav__link ${activeKey === key ? 'is-active' : ''}" href="${to}" ${activeKey === key ? 'aria-current="page"' : ''}>
      ${iconHtml}<span class="nav__label">${label}</span>${count !== '' ? `<span class="nav__count">${count}</span>` : ''}
    </a>`;

  el.innerHTML = `
    <div class="brand">
      <span class="brand__mark" aria-hidden="true">${icon('layers', { size: 18 })}</span>
      <span class="brand__text"><b>מדף</b><small>הבקלוג האישי שלי</small></span>
      <button type="button" class="icon-btn sidebar__close" data-action="close-nav" aria-label="סגירת תפריט">${icon('x')}</button>
    </div>
    <button type="button" class="cmdk-btn" data-action="palette" aria-keyshortcuts="Control+K Meta+K">
      ${icon('search', { size: 16 })}<span>חיפוש ופקודות</span><span class="cmdk-btn__keys"><kbd class="kbd">${MOD_LABEL}</kbd><kbd class="kbd">K</kbd></span>
    </button>
    <nav class="nav" aria-label="ניווט ראשי">
      ${link('dashboard', '#/', 'לוח בקרה', `<span class="nav__icon">${icon('grid', { size: 17 })}</span>`)}
      <p class="nav__section">קטגוריות</p>
      ${CATEGORIES.map((c) => link(c.id, href(c.id), c.label,
        `<span class="nav__icon" style="color:${c.color}">${icon(c.icon, { size: 17 })}</span>`,
        categoryStats(state, c.id).total)).join('')}
      <a class="nav__link nav__link--ext" href="${MARVEL_URL}" target="_blank" rel="noopener noreferrer">
        <span class="nav__icon" style="color:#f05252">${icon('shield', { size: 17 })}</span>
        <span class="nav__label">מארוול</span>${icon('external', { size: 13, cls: 'nav__ext' })}
      </a>
    </nav>
    <div class="sidebar__foot">
      <p class="nav__section">תצוגה</p>
      <div class="theme-switch" role="group" aria-label="עיצוב">
        <button type="button" class="theme-switch__opt" data-action="theme" aria-pressed="${getTheme() === 'modern'}">מודרני</button>
        <button type="button" class="theme-switch__opt" data-action="theme" aria-pressed="${getTheme() === 'classic'}">קלאסי</button>
      </div>
      <button type="button" class="nav__link nav__btn" data-action="shortcuts"><span class="nav__icon">${icon('help', { size: 17 })}</span><span class="nav__label">קיצורי מקלדת</span><kbd class="kbd">?</kbd></button>
      <p class="nav__section">סנכרון</p>
      ${syncButton(sync)}
      <p class="nav__section">גיבוי ונתונים</p>
      <button type="button" class="nav__link nav__btn" data-action="export">${`<span class="nav__icon">${icon('download', { size: 17 })}</span>`}<span class="nav__label">ייצוא ל-JSON</span></button>
      <button type="button" class="nav__link nav__btn" data-action="import">${`<span class="nav__icon">${icon('upload', { size: 17 })}</span>`}<span class="nav__label">ייבוא מגיבוי</span></button>
      <button type="button" class="nav__link nav__btn nav__btn--danger" data-action="reset">${`<span class="nav__icon">${icon('reset', { size: 17 })}</span>`}<span class="nav__label">איפוס לנתוני ההתחלה</span></button>
      <p class="save-note"><i class="save-dot"></i>${sync?.connected ? 'כל שינוי נשמר ומסונכרן אוטומטית' : 'כל שינוי נשמר אוטומטית בדפדפן'}</p>
    </div>`;
}
