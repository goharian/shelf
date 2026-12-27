// Sign-in and sync status dialog. The work itself is in data/sync.js.

import { openDialog } from './dialogs.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { toast } from './toast.js';

export function relTime(iso) {
  if (!iso) return 'עוד לא';
  const sec = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (sec < 45) return 'עכשיו';
  const min = Math.round(sec / 60);
  if (min < 60) return min === 1 ? 'לפני דקה' : `לפני ${min} דק׳`;
  const hr = Math.round(min / 60);
  if (hr < 24) return hr === 1 ? 'לפני שעה' : `לפני ${hr} שעות`;
  return new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
}

const head = (title, sub) => `
  <header class="modal__head">
    <div><h2 class="modal__title">${title}</h2>${sub ? `<p class="modal__sub">${sub}</p>` : ''}</div>
    <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button>
  </header>`;

const SIGN_IN = `${icon('user', { size: 16 })}<span>התחברות עם Google</span>`;
const line = (s) => (s.state === 'syncing' ? 'מסנכרן…' : s.error ? s.error : `סנכרון אחרון: ${relTime(s.lastSyncAt)}`);

function signInView(status) {
  return `
    <form class="modal__card modal__card--sm" novalidate>
      ${head('רשימה אחת בכל המכשירים')}
      <div class="modal__body">
        ${status.connected ? `<p class="sync-alert">${icon('ban', { size: 16 })}<span>${esc(status.error)}</span></p>` : ''}
        <p class="modal__text">מתחברים פעם אחת בכל מכשיר עם אותו חשבון Google, ומשם כל שינוי עובר לבד.</p>
        <p class="modal__text">הרשימה שבמכשיר הזה תתאחד עם הרשימה שבחשבון. שום דבר לא נמחק.</p>
        <p class="modal__text">האתר מקבל מ-Google שם, מייל ותמונת פרופיל, ושומר אותם עם הרשימה. <a href="#/privacy" data-dialog="close">מה נשמר ואיך מוחקים</a></p>
        <p class="field__error" data-ref="err" role="alert" hidden></p>
      </div>
      <footer class="modal__foot"><span class="spacer"></span>
        <button type="button" class="btn btn--ghost" data-dialog="close">ביטול</button>
        <button type="submit" class="btn btn--primary" data-ref="submit" disabled><span class="spinner"></span><span>רגע…</span></button>
      </footer>
    </form>`;
}

function statusView(status) {
  return `
    <div class="modal__card modal__card--sm">
      ${head('סנכרון בין מכשירים')}
      <div class="modal__body">
        <div class="sync-card ${status.error ? 'sync-card--error' : ''}">
          <span class="sync-card__icon">${icon(status.error ? 'ban' : 'checkCircle', { size: 20 })}</span>
          <div>
            <p class="sync-card__title">${status.error ? 'יש בעיה בסנכרון' : 'הסנכרון פעיל'}</p>
            <p class="sync-card__sub"><bdi>${esc(status.login ?? '')}</bdi></p>
            <p class="sync-card__sub" data-ref="line">${esc(line(status))}</p>
          </div>
        </div>
        <p class="modal__text">במכשיר נוסף: פותחים את האתר ומתחברים עם אותו חשבון Google.</p>
        <p class="modal__text"><button type="button" class="link-btn" data-sync="erase">מחיקת החשבון</button> · <a href="#/privacy" data-dialog="close">פרטיות</a></p>
      </div>
      <footer class="modal__foot">
        <button type="button" class="btn btn--danger-ghost" data-sync="disconnect">התנתקות</button>
        <span class="spacer"></span>
        <button type="button" class="btn btn--ghost" data-dialog="close">סגירה</button>
        <button type="button" class="btn btn--primary" data-sync="now">${icon('reset', { size: 16 })}<span>סנכרון עכשיו</span></button>
      </footer>
    </div>`;
}

const ERASE = 'למחוק את החשבון';
function eraseDialog(sync) {
  let busy = false;
  return openDialog(`
    <form class="modal__card modal__card--sm" novalidate>
      ${head('למחוק את החשבון?')}
      <div class="modal__body">
        <p class="modal__text">החשבון באתר והרשימה השמורה בו יימחקו לתמיד, והסנכרון ייפסק בכל המכשירים. אי אפשר לבטל את זה.</p>
        <p class="modal__text">הרשימה שבמכשיר הזה תישאר, וחשבון Google עצמו לא מושפע. לפני המחיקה Google תבקש לבחור שוב את החשבון.</p>
        <p class="field__error" data-ref="err" role="alert" hidden></p>
      </div>
      <footer class="modal__foot"><span class="spacer"></span>
        <button type="button" class="btn btn--ghost" data-dialog="close">ביטול</button>
        <button type="submit" class="btn btn--danger" data-ref="submit">${ERASE}</button>
      </footer>
    </form>`, {
    onReady: (d) => d.querySelector('.btn[data-dialog="close"]').focus(),
    onSubmit: (form) => {
      if (busy) return false;
      const [submit, err] = ['submit', 'err'].map((n) => form.querySelector(`[data-ref="${n}"]`));
      busy = true;
      err.hidden = true;
      submit.disabled = true;
      submit.textContent = 'רגע…';
      sync.erase().then(() => {
        toast('החשבון והרשימה השמורה בו נמחקו. הרשימה במכשיר הזה נשארה.', { tone: 'success', duration: 7000 });
        form.querySelector('[data-dialog="close"]').click();
      }).catch((e) => {
        if (e.kind !== 'cancel') { err.textContent = e.message; err.hidden = false; }
        submit.disabled = false;
        submit.textContent = ERASE;
        busy = false;
      });
      return false;
    },
  });
}

export function syncDialog(sync) {
  const status = sync.getStatus();
  if (!status.available) { toast('הסנכרון עוד לא הוגדר באתר'); return null; }
  if (!status.connected || status.state === 'auth') {
    let busy = false;
    return openDialog(signInView(status), {
      onReady: (d) => {
        const ref = (n) => d.querySelector(`[data-ref="${n}"]`);
        // Loaded before the click: browsers only allow Google's window right after one.
        const load = () => sync.prepare().then(() => { ref('submit').disabled = false; ref('submit').innerHTML = SIGN_IN; ref('submit').focus(); })
          .catch(() => { ref('err').textContent = 'אין חיבור ל-Google כרגע. לבדוק את האינטרנט ולפתוח שוב.'; ref('err').hidden = false; ref('submit').hidden = true; });
        load();
      },
      onSubmit: (form) => {
        const submit = form.querySelector('[data-ref="submit"]');
        if (busy || submit.disabled) return false;
        const err = form.querySelector('[data-ref="err"]');
        busy = true;
        err.hidden = true;
        submit.disabled = true;
        submit.innerHTML = '<span class="spinner"></span><span>מתחבר…</span>';
        sync.connect().then(() => {
          toast('מחובר. מעכשיו זו אותה רשימה בכל המכשירים.', { tone: 'success', duration: 7000 });
          form.querySelector('[data-dialog="close"]').click();
        }).catch((e) => {
          if (e.kind !== 'cancel') { err.textContent = e.message; err.hidden = false; }
          submit.disabled = false;
          submit.innerHTML = SIGN_IN;
          busy = false;
        });
        return false;
      },
    });
  }

  return openDialog(statusView(status), {
    onReady: (dialog) => {
      const off = sync.onStatus((s) => { dialog.querySelector('[data-ref="line"]').textContent = line(s); });
      dialog.addEventListener('close', off);
      dialog.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-sync]');
        if (!btn) return;
        if (btn.dataset.sync === 'now') sync.syncNow();
        if (btn.dataset.sync === 'erase') {
          dialog.addEventListener('close', () => eraseDialog(sync), { once: true });
          dialog.querySelector('[data-dialog="close"]').click();
        }
        if (btn.dataset.sync === 'disconnect') {
          sync.disconnect();
          toast('המכשיר התנתק. הרשימה נשארה בו.');
          dialog.querySelector('[data-dialog="close"]').click();
        }
      });
    },
  });
}
