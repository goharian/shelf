// Installing the site as an app: registers the service worker (offline support) and runs the install flow.

import { openDialog } from './dialogs.js';
import { icon } from './icons.js';
import { toast } from './toast.js';

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let deferred = null; // Chrome / Edge / Android hand us the install prompt to show later

/** Whether to offer the install button: never inside the installed app. */
export const canInstall = () => !standalone() && (Boolean(deferred) || isIOS());

export function setupInstall({ onChange }) {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; onChange(); });
  addEventListener('appinstalled', () => { deferred = null; onChange(); });
  // Ask the browser not to clear the installed app's data when space runs low.
  if (standalone()) navigator.storage?.persist?.().catch(() => {});
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'updated') toast('יש גרסה חדשה של האתר', { duration: 15000, actionLabel: 'רענון', onAction: () => location.reload() });
  });
  const register = async () => {
    try {
      await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      const reg = await navigator.serviceWorker.ready;
      const urls = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith('http'));
      reg.active?.postMessage({ type: 'precache', urls });
    } catch { /* offline support is a bonus; the site works without it */ }
  };
  if (document.readyState === 'complete') register();
  else addEventListener('load', register, { once: true });
}

export async function installApp() {
  if (deferred) {
    const prompt = deferred;
    deferred = null;
    await prompt.prompt();
    return;
  }
  await openDialog(`
    <div class="modal__card progd">
      <header class="modal__head">
        <div><h2 class="modal__title">התקנה כאפליקציה</h2><p class="modal__sub">באייפון ובאייפד, דרך Safari</p></div>
        <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button>
      </header>
      <div class="modal__body">
        <ol class="install-steps">
          <li>לוחצים על כפתור השיתוף (ריבוע עם חץ למעלה).</li>
          <li>בוחרים <b>הוספה למסך הבית</b> ואז <b>הוספה</b>.</li>
          <li>פותחים את "מדף" מהאייקון החדש ומחברים אותו לסנכרון. לאפליקציה יש שמירה נפרדת מ-Safari, אז בלי סנכרון או גיבוי היא תתחיל מנתוני ההתחלה.</li>
        </ol>
      </div>
      <footer class="modal__foot"><span class="spacer"></span><button type="button" class="btn btn--primary" data-dialog="close">הבנתי</button></footer>
    </div>`);
}
