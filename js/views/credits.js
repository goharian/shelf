// Credits: where the information and pictures come from, and how to ask for a picture to be removed.
// The footer in index.html links to the same sources from every page, which RAWG and TVmaze ask for.

const TMDB_LOGO = 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';
const REPORT_URL = 'https://github.com/goharian/shelf/issues/new?title=Image%20removal%20request';

const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

const SOURCES = [
  ['TMDB', 'https://www.themoviedb.org', 'סרטים וסדרות שעומדים לצאת, תאריכים ופוסטרים, ובפרנצ׳ייזים גם פוסטרים, תקצירים, טריילרים ומספר עונות.'],
  ['JustWatch', 'https://www.justwatch.com/il', 'איפה אפשר לצפות בישראל. המידע מגיע דרך TMDB.'],
  ['TVmaze', 'https://www.tvmaze.com', `עונות, פרקים, תאריכי שידור ופוסטרים של סדרות. המידע ברישיון ${link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}.`],
  ['IGDB', 'https://www.igdb.com', 'משחקים שעומדים לצאת, תאריכים ועטיפות, ועטיפות של משחקים.'],
  ['RAWG', 'https://rawg.io', 'מידע ותמונות של משחקים שעומדים לצאת.'],
  ['Wikipedia', 'https://www.wikipedia.org', `תקצירים ותמונות. הטקסטים ברישיון ${link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}.`],
  ['Wikidata', 'https://www.wikidata.org', 'תאריכי יציאה, מזהים ושמות של סופרים.'],
  ['Open Library', 'https://openlibrary.org', 'ספרים, כריכות ומספרי עמודים.'],
  ['Steam', 'https://store.steampowered.com', 'עטיפות של משחקים בפרנצ׳ייזים.'],
  ['libretro-thumbnails', 'https://github.com/libretro-thumbnails', 'עטיפות של משחקים ישנים.'],
  ['MusicBrainz', 'https://musicbrainz.org', `פרטי אלבומים, רשימות שירים ואורכם. עטיפות מגיעות גם מ-${link('https://coverartarchive.org', 'Cover Art Archive')}.`],
  ['gpodder.net', 'https://gpodder.net', 'חיפוש פודקאסטים ועטיפות, כפי שהיוצרים מפרסמים אותן.'],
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
        <p>ציורי הפיקסלים צוירו במיוחד לאתר. הלוגואים של Marvel ו-DC צוירו מחדש בפיקסלים רק כדי לזהות את העולם. הם סימנים מסחריים של בעליהם, והאתר אינו קשור אליהם ואינו מאושר על ידם.</p>
      </section>

      <section class="credits__box px-frame">
        <h2>בקשה להסרת תמונה</h2>
        <p>יש לך זכויות בתמונה שמופיעה כאן ורוצים שתוסר? ${link(REPORT_URL, 'פותחים פנייה ב-GitHub')} וכותבים איזו תמונה ובאיזה עמוד. הפנייה גלויה לכולם, אז לא כותבים בה פרטים אישיים.</p>
      </section>
    </div>`;
  return { update() {}, destroy() {} };
}
