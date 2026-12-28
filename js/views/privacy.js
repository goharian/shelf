// Privacy: what is kept, where, who else is asked for information, and how to delete it. Plus how to write to the owner.
// Keep it in step with the code: a new outside service or a new saved detail belongs here too.

import { CONTACT_FORM, CONTACT_ISSUES } from '../data/contact.js';

const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

/** How to reach the owner; also on the credits page. */
export const contactText = () => (CONTACT_FORM
  ? `${link(CONTACT_FORM, 'טופס יצירת קשר')}, בלי צורך בחשבון. אפשר גם ${link(CONTACT_ISSUES, 'לפתוח פנייה ב-GitHub')}, שגלויה לכולם.`
  : `${link(CONTACT_ISSUES, 'פותחים פנייה ב-GitHub')}. הפנייה גלויה לכולם, אז לא כותבים בה פרטים אישיים.`);

export function mountPrivacy(root) {
  root.innerHTML = `
    <div class="credits reveal">
      <header><p class="eyebrow">מה נשמר ואיפה</p><h1 class="page-title">פרטיות ויצירת קשר</h1></header>

      <section class="credits__box px-frame">
        <h2>בקצרה</h2>
        <p>אין באתר פרסומות, ואין בו כלי מעקב או סטטיסטיקה. בלי התחברות, הרשימה נשמרת רק בדפדפן שלך.</p>
      </section>

      <section class="credits__box px-frame">
        <h2>בלי התחברות</h2>
        <p>הרשימה, הדירוגים וההערות נשמרים בזיכרון של הדפדפן במכשיר הזה. נשמרים בו גם תמונות, פרטים על כותרים וקבצים של האתר, כדי שייפתח מהר וגם בלי אינטרנט. ניקוי נתוני האתר בדפדפן מוחק הכול, אז כדאי לשמור גיבוי מדי פעם: <button type="button" class="link-btn" data-action="export">הורדת גיבוי</button>. אותו קישור נמצא גם בתחתית כל עמוד.</p>
      </section>

      <section class="credits__box px-frame">
        <h2>עם התחברות דרך Google</h2>
        <p>ההתחברות היא רשות, ונועדה לסנכרן את הרשימה בין מכשירים. הסיסמה נשארת אצל Google ולא מגיעה לאתר.</p>
        <p>ב-Firebase, שירות האחסון של Google, נשמרים: שם, כתובת מייל, תמונת הפרופיל ומועדי ההתחברות של החשבון, והרשימה עם הדירוגים וההערות. חשבונות אחרים לא יכולים לקרוא אותה. למנהל האתר יש גישה טכנית לאחסון, אז לא כותבים בהערות סיסמאות או מידע רגיש.</p>
        <p>המידע משמש רק להתחברות ולסנכרון, ולא נמכר או נמסר לאחרים. Google מטפלת בו לפי ${link('https://firebase.google.com/support/privacy', 'מדיניות הפרטיות של Firebase')}.</p>
      </section>

      <section class="credits__box px-frame" id="delete">
        <h2>מחיקת המידע</h2>
        <p><b>מהחשבון:</b> לוחצים בתפריט על מצב הסנכרון ואז על "מחיקת החשבון". החשבון באתר והרשימה השמורה בו נמחקים מיד. חשבון Google עצמו לא מושפע.</p>
        <p><b>מהמכשיר:</b> מחפשים "איפוס הרשימה" בחיפוש של האתר (Ctrl+K, או סמל החיפוש בטלפון). הפעולה מרוקנת את הרשימה, וניקוי נתוני האתר בדפדפן מוחק את כל השאר.</p>
      </section>

      <section class="credits__box px-frame">
        <h2>שירותים אחרים שהדפדפן פונה אליהם</h2>
        <p>כדי להציג פוסטרים, תקצירים ותוצאות חיפוש, הדפדפן פונה ישירות לשירותים חיצוניים. כמו בכל אתר, הם רואים את כתובת ה-IP, ובחיפוש גם את השם שחיפשת או הוספת. שאר הרשימה, הדירוגים וההערות לא נשלחים אליהם.</p>
        <p>השירותים: GitHub (שמארח את האתר), Google Fonts, Wikipedia ו-Wikidata, TMDB, TVmaze, IGDB, RAWG, Steam, Open Library, TheAudioDB, MusicBrainz ו-Cover Art Archive, gpodder.net ו-fyyd. לכל אחד מדיניות פרטיות משלו, והקישורים אליהם נמצאים ב<a href="#/credits">עמוד הקרדיטים</a>.</p>
      </section>

      <section class="credits__box px-frame" id="contact">
        <h2>יצירת קשר</h2>
        <p>שאלה, תקלה, רעיון או בקשה לגבי המידע שלך: ${contactText()}</p>
        ${CONTACT_FORM ? '<p>הטופס באנגלית, ואפשר לכתוב בו גם בעברית. מה שכותבים בו נשמר ב-Google Forms ומגיע רק למנהל האתר. כתובת מייל משאירים רק אם רוצים תשובה.</p>' : ''}
        <p class="muted">עודכן ב-27 בדצמבר 2026</p>
      </section>
    </div>`;
  return { update() {}, destroy() {} };
}
