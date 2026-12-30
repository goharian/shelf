// Credits: where the information and pictures come from, and how to ask for a picture to be removed.
// The footer in index.html links to the same sources from every page, which RAWG and TVmaze ask for.

import { contactText } from './privacy.js';

const TMDB_LOGO = 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';

const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

const SOURCES = [
  ['TMDB', 'https://www.themoviedb.org', 'סרטים וסדרות שעומדים לצאת, תאריכים ופוסטרים, ופרטי סרטים וסדרות: שנת יציאה, ז׳אנר, אורך, יוצרים, מספר עונות ופרקים וטריילר. בפרנצ׳ייזים גם פוסטרים ותקצירים.'],
  ['JustWatch', 'https://www.justwatch.com/il', 'איפה אפשר לצפות בישראל. המידע מגיע דרך TMDB.'],
  ['TVmaze', 'https://www.tvmaze.com', `עונות, פרקים, תאריכי שידור, ז׳אנרים ופוסטרים של סדרות. המידע ברישיון ${link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}.`],
  ['IGDB', 'https://www.igdb.com', 'משחקים שעומדים לצאת, תאריכים ועטיפות, ופרטי משחקים: עטיפה, שנת יציאה, ז׳אנר, מפתח, פלטפורמות, טריילר ומשך.'],
  ['RAWG', 'https://rawg.io', 'מידע ותמונות של משחקים שעומדים לצאת.'],
  ['Wikipedia', 'https://www.wikipedia.org', `תקצירים ותמונות. הטקסטים ברישיון ${link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}.`],
  ['Wikidata', 'https://www.wikidata.org', 'תאריכי יציאה, מזהים, שמות של סופרים, ופרטים של ספרים, אלבומים ופודקאסטים, ושל סרטים, סדרות ומשחקים פחות מוכרים.'],
  ['Open Library', 'https://openlibrary.org', 'ספרים, כריכות, שנות יציאה ומספרי עמודים.'],
  ['Steam', 'https://store.steampowered.com', 'עטיפות של משחקים בפרנצ׳ייזים.'],
  ['libretro-thumbnails', 'https://github.com/libretro-thumbnails', 'עטיפות של משחקים ישנים.'],
  ['TheAudioDB', 'https://www.theaudiodb.com', 'עטיפות של אלבומים, שנת יציאה, ז׳אנר וחברת תקליטים.'],
  ['MusicBrainz', 'https://musicbrainz.org', `פרטי אלבומים, רשימות שירים ואורכם. עטיפות מגיעות גם מ-${link('https://coverartarchive.org', 'Cover Art Archive')}.`],
  ['gpodder.net', 'https://gpodder.net', 'חיפוש פודקאסטים ועטיפות, כפי שהיוצרים מפרסמים אותן.'],
  ['fyyd', 'https://fyyd.de', 'פרטים של פודקאסטים: יוצרים, נושאים, שפה ופרקים, וחיפוש כשאין תשובה מ-gpodder.net.'],
];

export function mountCredits(root) {
  root.innerHTML = `
    <div class="credits reveal">
      <header><p class="eyebrow">כתוביות סיום</p><h1 class="page-title">קרדיטים</h1></header>

      <section class="credits__box px-frame">
        <h2>מאיפה מגיע המידע</h2>
        <ul class="credits__list">
          ${SOURCES.map(([name, url, what]) => `<li><b dir="ltr">${link(url, name)}</b><span>${what}</span></li>`).join('')}
        </ul>
        <div class="credits__tmdb">
          <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer"><img src="${TMDB_LOGO}" alt="TMDB" height="16"></a>
          <p dir="ltr" lang="en">This product uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
        </div>
      </section>

      <section class="credits__box px-frame">
        <h2>זכויות</h2>
        <p>הפוסטרים, העטיפות, השמות והסימנים המסחריים שייכים לבעליהם. האתר הוא פרויקט אישי, חינמי ובלי פרסומות, ואינו קשור לאולפנים, למוציאים לאור או למקורות שלמעלה.</p>
        <p>ציורי הפיקסלים צוירו במיוחד לאתר.</p>
      </section>

      <section class="credits__box px-frame">
        <h2>בקשה להסרת תמונה</h2>
        <p>יש לך זכויות בתמונה שמופיעה כאן, והיא צריכה לרדת? כותבים איזו תמונה ובאיזה עמוד: ${contactText()}</p>
      </section>
    </div>`;
  return { update() {}, destroy() {} };
}
