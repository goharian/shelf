import { MARVEL_URL } from '../data/constants.js';
import { shownCategories } from '../data/selectors.js';
import { renderInto } from './dom.js';
import { icon } from './icons.js';
import { canInstall } from './install.js';
import { versionLabel } from './updates.js';
import { MOD_LABEL } from './palette.js';
import { relTime } from './syncDialog.js';
import { pixelIcon } from '../pixel/theme.js';
import { isWorldOn } from '../data/franchises.js';

const href = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);

function syncButton(s) {
  if (!s?.available) return '';
  if (!s?.connected) {
    return `<button type="button" class="nav__link sync-btn" data-action="sync" data-focus-key="nav-sync"><span class="nav__icon">${icon('cloud', { size: 17 })}</span><span class="nav__label">התחברות עם Google</span></button>`;
  }
  const problem = ['auth', 'error', 'offline'].includes(s.state);
  const label = s.state === 'syncing' || s.state === 'pending' ? 'מסנכרן…'
    : problem ? (s.state === 'offline' ? 'לא מחובר לאינטרנט' : 'בעיה בסנכרון')
    : 'מסונכרן';
  const meta = problem || s.state === 'syncing' || s.state === 'pending' ? '' : relTime(s.lastSyncAt);
  return `<button type="button" class="nav__link sync-btn sync-btn--${problem ? 'problem' : s.state}" data-action="sync" data-focus-key="nav-sync" title="סנכרון: ${label}">
      <span class="nav__icon">${icon('cloud', { size: 17 })}<i class="sync-btn__dot"></i></span><span class="nav__label">${label}</span>${meta ? `<span class="sync-btn__meta">${meta}</span>` : ''}</button>`;
}

export function renderSidebar(el, state, activeKey, sync = null) {
  const link = (key, to, label, ext = false) => `
    <a class="nav__link ${activeKey === key ? 'is-active' : ''}" href="${to}" data-focus-key="nav-${key}" ${activeKey === key ? 'aria-current="page"' : ''}
       ${ext ? 'target="_blank" rel="noopener noreferrer"' : ''}>
      <img src="${pixelIcon(key)}" alt="" width="18" height="18">
      <span class="nav__label">${label}</span>${ext ? icon('external', { size: 13 }) : ''}
    </a>`;

  renderInto(el, `
    <div class="brand">
      <a class="brand__home" href="#/" data-focus-key="nav-home" aria-label="Baklo, לעמוד הבית"><svg class="logo" aria-hidden="true"><use href="#logo"/></svg></a>
      <button type="button" class="icon-btn sidebar__close" data-action="close-nav" data-focus-key="nav-close" aria-label="סגירת תפריט">${icon('x')}</button>
    </div>
    <button type="button" class="nav__link nav__find" data-action="palette" data-focus-key="nav-palette" aria-keyshortcuts="Control+K Meta+K" title="חיפוש ופקודות (${MOD_LABEL} K)">
      <span class="nav__icon">${icon('search', { size: 17 })}</span><span class="nav__label">חיפוש</span>
    </button>
    <button type="button" class="nav__add" data-action="quick-add" data-focus-key="nav-add" aria-keyshortcuts="N">${icon('plus', { size: 18 })} פריט חדש</button>
    <nav class="nav" aria-label="ניווט ראשי">
      ${link('dashboard', '#/', 'בית')}
      ${link('soon', '#/soon', 'בקרוב')}
      ${link('history', '#/history', 'היסטוריה')}
      ${link('trophies', '#/trophies', 'גביעים')}
      <p class="nav__section">הרשימות</p>
      ${shownCategories(state).map((c) => link(c.id, href(c.id), c.label)).join('')}
      ${link('franchises', '#/worlds', 'פרנצ׳ייזים')}
      ${isWorldOn(state, 'marvel') ? '' : link('marvel', MARVEL_URL, 'מארוול', true)}
      <button type="button" class="nav__link" data-action="lists" data-focus-key="nav-lists" aria-haspopup="dialog"><span class="nav__icon">${icon('plus', { size: 17 })}</span><span class="nav__label">עוד רשימות</span></button>
    </nav>
    <div class="sidebar__foot">
      ${canInstall() ? `<button type="button" class="nav__link" data-action="install" data-focus-key="nav-install"><span class="nav__icon">${icon('download', { size: 17 })}</span><span class="nav__label">התקנה כאפליקציה</span></button>` : ''}
      ${syncButton(sync)}
      <button type="button" class="nav__link nav__update" data-action="update" data-focus-key="nav-update" title="בדיקת עדכון. הגרסה הזו עלתה ב־${versionLabel()}" aria-label="בדיקת עדכון"><span class="nav__icon">${icon('refresh', { size: 17 })}</span><span class="nav__label">בדיקת עדכון</span></button>
    </div>`);
}
