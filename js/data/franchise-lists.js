// The titles of every franchise. To add a world: a list here, a scene and a card in js/pixel/, a colour in theme.js.
//
// A title: [id, category, title as saved in the list, Hebrew name, first release (YYYY-MM-DD, or less), options]
//   also:    other names it may have in the list
//   bonus:   for devoted fans; shown, but not part of the percentage
//   poster:  when a search by name finds the wrong one, or a plain cover
//   release: its id in the list of upcoming releases
// `path` is the recommended order, in stages. Titles that aren't out yet join the percentage on their release day.
// `sets` are single list entries that stand for several titles ("The Lord of the Rings" as one book).

const TOLKIEN = 'J.R.R. Tolkien';

export const FRANCHISES = [
  {
    id: 'middle-earth',
    label: 'הארץ התיכונה',
    place: 'מהגבעה הירוקה ועד הר האש',
    about: 'הספרים של טולקין, הסרטים והסדרה.',
    keywords: 'middle earth lord of the rings hobbit tolkien שר הטבעות ההוביט טולקין',
    titles: [
      ['hobbit', 'books', `The Hobbit – ${TOLKIEN}`, 'ההוביט', '1937-09-21', { also: ['The Hobbit, or There and Back Again', 'הוביט'] }],
      ['fellowship', 'books', `The Fellowship of the Ring – ${TOLKIEN}`, 'אחוות הטבעת', '1954-07-29', { poster: 'https://covers.openlibrary.org/b/id/15173637-L.jpg' }],
      ['towers', 'books', `The Two Towers – ${TOLKIEN}`, 'שני הצריחים', '1954-11-11', { poster: 'https://covers.openlibrary.org/b/id/14951352-L.jpg' }],
      ['king', 'books', `The Return of the King – ${TOLKIEN}`, 'שיבת המלך', '1955-10-20', { poster: 'https://covers.openlibrary.org/b/id/14951359-L.jpg' }],
      ['silmarillion', 'books', `The Silmarillion – ${TOLKIEN}`, 'הסילמריליון', '1977-09-15'],
      ['unfinished', 'books', `Unfinished Tales – ${TOLKIEN}`, 'סיפורים שלא נשלמו', '1980', { bonus: true, also: ['Unfinished Tales of Númenor and Middle-earth'] }],
      ['hurin', 'books', `The Children of Húrin – ${TOLKIEN}`, 'ילדי הורין', '2007', { also: ['The Children of Hurin'] }],
      ['beren', 'books', `Beren and Lúthien – ${TOLKIEN}`, 'ברן ולותין', '2017', { bonus: true, also: ['Beren and Luthien'] }],
      ['gondolin', 'books', `The Fall of Gondolin – ${TOLKIEN}`, 'מפלת גונדולין', '2018', { bonus: true }],
      ['numenor', 'books', `The Fall of Númenor – ${TOLKIEN}`, 'מפלת נומנור', '2022', { bonus: true, also: ['The Fall of Numenor'] }],
      ['hobbit-1977', 'movies', 'The Hobbit (1977)', 'ההוביט, סרט מצויר', '1977-11-27', { bonus: true, animated: true }],
      ['rings-1978', 'movies', 'The Lord of the Rings (1978)', 'שר הטבעות, סרט מצויר', '1978-11-15', { bonus: true, animated: true }],
      ['film-fellowship', 'movies', 'The Lord of the Rings: The Fellowship of the Ring', 'שר הטבעות: אחוות הטבעת', '2001-12-19', { also: ['The Fellowship of the Ring', 'אחוות הטבעת'] }],
      ['film-towers', 'movies', 'The Lord of the Rings: The Two Towers', 'שר הטבעות: שני הצריחים', '2002-12-18', { also: ['The Two Towers', 'שני הצריחים'] }],
      ['film-king', 'movies', 'The Lord of the Rings: The Return of the King', 'שר הטבעות: שיבת המלך', '2003-12-17', { also: ['The Return of the King', 'שיבת המלך'] }],
      ['film-journey', 'movies', 'The Hobbit: An Unexpected Journey', 'ההוביט: מסע בלתי צפוי', '2012-12-14', { also: ['An Unexpected Journey'] }],
      ['film-smaug', 'movies', 'The Hobbit: The Desolation of Smaug', 'ההוביט: מפלתו של סמאוג', '2013-12-13', { also: ['The Desolation of Smaug'] }],
      ['film-armies', 'movies', 'The Hobbit: The Battle of the Five Armies', 'ההוביט: קרב חמשת הצבאות', '2014-12-17', { also: ['The Battle of the Five Armies'] }],
      ['rohirrim', 'movies', 'The Lord of the Rings: The War of the Rohirrim', 'שר הטבעות: מלחמת הרוהירים', '2024-12-13', { animated: true, also: ['The War of the Rohirrim'] }],
      ['rings-of-power', 'tv', 'The Lord of the Rings: The Rings of Power', 'שר הטבעות: טבעות הכוח', '2022-09-02', { also: ['The Rings of Power', 'Rings of Power', 'טבעות הכוח'] }],
      ['gollum', 'movies', 'The Lord of the Rings: The Hunt for Gollum', 'שר הטבעות: המצוד אחר גולום', '2027-12-16', { release: 'tmdb-movie-1090869', poster: 'https://image.tmdb.org/t/p/w342/aRtIVdlgVNtvcqFUnuhR3V1RQ7o.jpg', also: ['The Hunt for Gollum'] }],
    ],
    path: [
      ['יוצאים לדרך', 'קודם הספרים, ובסדר שבו נכתבו.', ['hobbit', 'fellowship', 'towers', 'king']],
      ['אל המסך הגדול', 'שר הטבעות לפני ההוביט: כך יצאו הסרטים, וכך ההפתעות נשמרות.', ['film-fellowship', 'film-towers', 'film-king', 'film-journey', 'film-smaug', 'film-armies']],
      ['סיפורים מסביב', 'מה קרה לפני, אחרי שכבר מכירים את העולם.', ['rings-of-power', 'rohirrim', 'gollum']],
      ['הימים הקדומים', 'האגדות שמאחורי הכול. קריאה איטית יותר, ושווה את זה.', ['silmarillion', 'hurin']],
      ['למי שעוד לא רוצה לחזור הביתה', 'בונוס. לא נספר באחוזים.', ['unfinished', 'beren', 'gondolin', 'numenor', 'rings-1978', 'hobbit-1977']],
    ],
    sets: [
      { category: 'books', names: ['The Lord of the Rings', 'Lord of the Rings', 'The Lord of the Rings Trilogy', 'שר הטבעות'], ids: ['fellowship', 'towers', 'king'] },
      { category: 'movies', names: ['The Lord of the Rings', 'Lord of the Rings', 'The Lord of the Rings Trilogy', 'שר הטבעות', 'טרילוגיית שר הטבעות'], ids: ['film-fellowship', 'film-towers', 'film-king'] },
      { category: 'movies', names: ['The Hobbit', 'The Hobbit Trilogy', 'ההוביט', 'טרילוגיית ההוביט'], ids: ['film-journey', 'film-smaug', 'film-armies'] },
    ],
  },
].map((w) => ({
  ...w,
  titles: w.titles.map(([id, category, title, he, date, opts = {}]) => ({ id, category, title, he, date, ...opts })),
}));
