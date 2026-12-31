# Baklo — Personal Entertainment Dashboard

A personal backlog for games, books, movies, TV series and a Star Wars release-order checklist,
with optional lists for podcasts and albums. Hebrew, RTL, dark theme. No backend, no build step, no dependencies.

## Run locally

Requires Node.js 18+.

```bash
npm start
```

Then open <http://localhost:5173>. Use `node server.js 8080` for another port.
Any static server works too, for example `python -m http.server 5173`. Opening `index.html` straight from disk
does **not** work, because browsers block ES modules on `file://`.

## Features

- **Home page:** a pixel-art world whose sky follows the hour of the day (and the title's colour follows the sky), "ממשיכים מכאן" with everything in progress (a card per
  title in the colour of its poster, with "+1", "where did I stop?" and "done"; with one or two titles it also offers what to start next),
  a row of what comes out soon, and a row of posters for every list and every franchise that was added. The Marvel row links to
  marvelwatchlist.com.
- **Categories:** add, edit and delete items (deleting offers undo); search by title; filter by status and
  priority; sort by status, priority, title or recently added; switch between a poster grid and a list. What is in progress is a card,
  as on the home page. "⋯" on a title changes its status, edits it, adds a calendar reminder or removes it.
- **Item page:** every item has its own page with a large poster, a short summary (Hebrew Wikipedia when there is an
  article, otherwise English Wikipedia or TVmaze), a trailer search, rating, progress and notes that save themselves.
- **Title suggestions:** while typing a name in the add form, matching titles appear with a poster and a year
  (upcoming list, Wikipedia, TVmaze, Open Library, MusicBrainz, gpodder.net, fyyd; no keys). Picking one fills in the poster and the release date.
- **Star Wars:** release-order checklist with films and series shown apart. You can mark titles as
  watched or currently watching, track seasons, and see progress for films, series and the whole franchise.
- **Franchises:** a page per world (Middle-earth, Marvel, DC, The Witcher, Dune, Star Trek, Harry Potter, Game of Thrones, Alien and Predator, sci-fi classics, Doctor Who, games that became series, Zelda, Final Fantasy, Pokémon, Dragon Ball and Ghost in the Shell) with its books, films, series and games in a recommended order or by
  release. Ticking a title updates the same item in the normal lists, or adds it. Worlds are opt-in: a button on each card and
  on the world's own page adds it to the backlog or removes it, and the ones added also get a row on the home page.
  Star Wars works the same way, and is also added once something in it is marked. What was ticked is always kept. The lists are in `js/data/franchise-lists.js`.
- **Optional lists:** podcasts and albums are not shown until they are added, under "עוד רשימות" in the menu (on a phone, in "הרשימות שלי").
  Removing a list only hides it: its items are kept, and what was completed still counts.
- **Posters:** found automatically by title whenever an item is added or renamed (Wikipedia, TVmaze, Open Library,
  MusicBrainz, gpodder.net, fyyd; no API keys).
  The edit dialog can search for other posters, use an image URL, or show no poster.
- **Progress:** games (percent), books (page), series and podcasts (episode) can record where you stopped. It shows
  as a small bar on the home page and on the world pages, with a quick "+1" for episodes. For series, the number of
  seasons and episodes is filled in from TVmaze.
- **Coming soon:** upcoming films, series and games as one timeline, from this week to five years ahead (tabs jump between months), with a countdown to the next title you wait for and a log of dates that moved, from a list refreshed once a day. "Waiting for it" adds the title
  to the backlog with its release date; the page says when it is out. The home page shows a row of other titles that come out soon.
  Series you started or finished are checked once a week on TVmaze and get a badge when a new season is coming or out.
  "תזכורת ביומן" (on the category pages, the coming-soon page and the item's page) adds an exact release date to Google Calendar or as an `.ics` file.
- **How long it takes:** every item shows an estimate of its length. Film lengths come from Wikidata,
  book pages from Open Library and episode lengths from TVmaze; games use a short built-in list or a typical length.
  Any item can be given its own number of hours.
- **Looked up once:** poster links and episode counts are saved with the data (synced and backed up), so they are
  not fetched again on load. The image files themselves are kept on each device by the service worker.
- **Install as an app:** a web app manifest and a service worker let the site be installed on a phone or computer
  and opened offline. It opens from the saved copy; a new deploy is fetched in the background and the page offers to refresh.
- **Command bar:** `Ctrl+K` (`⌘K` on Mac) finds any item, page or action. `Enter` opens the result;
  `Ctrl+Enter` marks an item as done (with undo).
- **Keyboard shortcuts:** `/` search this page, `N` new item, `0` home page, `1`–`7` categories (in the order of the menu), `8` franchises, `H` history,
  `G` toggle poster grid / list, `?` list of shortcuts. They match the physical key, so they also work
  with a Hebrew keyboard layout.
- **History:** a page (`#/history`) that works as a time machine: the posters stand one behind the other, what is open now in front, and the older
  ones out of focus. Move with the wheel, a drag, the arrow keys or the wave below, which is taller on days when more was open; a far jump leafs
  through what is on the way. Each title says how long it took, what else was open, and the level or trophy it brought. "הכול" (`G`) shows all of it, month by month.
  Dates are kept from the moment a title changes status; the page says how many titles have none, from before dates were kept.
- **Sync between devices:** each device signs in once with Google. Anyone can; each account sees only its own list,
  kept in the site's Firebase project (Firestore), and changes appear on the other devices within seconds. Changes are merged per item (the newer edit
  wins), deletions are remembered, and the first time a device signs in its list is joined with the shared one.
  To use your own project: put its web config in `js/data/firebase-config.js`, enable Google sign-in, add the site's
  address to the authorized domains, and publish `firestore.rules`. An account and its list can be deleted
  from the sync window; other devices then disconnect instead of saving the list again.
- **For visitors:** a short introduction until the first item is added, a privacy and contact page (`#/privacy`), and a
  picture for shared links. For a contact form that needs no account, put its address in `js/data/contact.js`.
  The picture is made from `tools/share-image.html` (the command is inside).
- **Data:** every change is saved to `localStorage` right away. The command bar has JSON export, import
  and a reset to the starting data (it asks for confirmation first).

## Structure

```
index.html            App shell
server.js             Zero-dependency static server
css/styles.css        Base layout and component styles
css/theme-pixel.css   The pixel-art "save point" look (overrides styles.css)
manifest.webmanifest, sw.js, icons/   Installable app + offline support
tools/preload.mjs     Lists the modules in index.html; run it after adding or removing a file
js/main.js            Bootstrap + hash router
js/views/credits.js        Sources, rights and image removal requests; add new sources here and in the footer
tools/fetch-releases.mjs   Collects upcoming films, series and games (TMDB, TVmaze, IGDB, RAWG, Wikidata). Run daily by
                        .github/workflows/releases.yml, which saves releases.json on the `data` branch.
                        Repository secrets: TMDB_KEY, RAWG_KEY and optionally IGDB_ID + IGDB_SECRET
tools/fetch-posters.mjs    Finds the franchise titles in TMDB and IGDB (poster, page, seasons), in the same daily job
tools/fetch-games.mjs      Saves names, covers and details of known games (IGDB: release, genres, developer, platforms, trailer,
                        time to finish), for games people add; once a week, in the same job
tools/fetch-screen.mjs     Saves details of known films and series (TMDB: release, genres, length, seasons, makers, trailer), for
                        the ones people add; in the same daily job, a part of them every day
tools/fetch-watch.mjs      Collects what streaming services and stores in Israel have (JustWatch data through TMDB), in the
                        same daily job. Saved as small files under watch/ on the `data` branch
tests/                Run with `npm test`; GitHub runs them on every update (.github/workflows/tests.yml)
js/data/              Data layer (no DOM)
  constants.js          Categories, statuses, priorities (labels/colors/icons)
  seed.js               Starting state: an empty list and the Star Wars checklist
  schema.js             Validation & normalization (used for storage and imports)
  storage.js            Persistence adapter (localStorage)
  store.js              State + actions + subscriptions
  selectors.js          Derived stats, filtering, sorting
  posters.js            Poster lookup
  media.js              Posters and episode counts found online, saved with the data
  releases.js           The upcoming list, release dates and matching with the backlog
  time.js               Time estimates per item
  lengths.js            Background lookup of film lengths, book pages and episode lengths
  progress.js           Progress inside an item (page / episode / percent)
  titles.js             How names are shown (albums: artist first)
  same.js               Is a title in the list already (asked while adding)
  artists.js            Artists and their albums for the album form (MusicBrainz)
  authors.js            Authors and their books for the book form (Open Library, Wikidata, Hebrew Wikipedia)
  watch.js              Where to watch in Israel: reads the files of tools/fetch-watch.mjs
  details.js            Details, places to watch and summaries for an item's page, found ahead of time in the background
  kept.js               What item pages show, kept on the device only, so they open complete
  tracks.js             The songs of an album and their lengths (MusicBrainz)
  covers.js             Album and podcast covers (TheAudioDB, Wikipedia, MusicBrainz, Cover Art Archive, gpodder.net, fyyd)
  episodes.js           Seasons and episode counts from TVmaze
  merge.js              Merging two versions of the data (per item, newest wins)
  achievements.js       Achievements, levels and ranks (derived from the data, nothing stored)
  history.js            What was finished and what is open: dates, lengths and what else was going on (derived)
  sync.js               Sync engine; cloud.js is its Firebase storage and Google sign-in
js/ui/                Shared UI (components, dialogs, toasts, sidebar, backup,
                        palette.js = command bar, dialogue.js = easter-egg dialogue box and 8-bit sounds,
                        picker.js = "what now?" slot machine, wave.js = the line of time in the history, celebrate.js = level-up and unlocks,
                        progressDialog.js = "where did I stop?", install.js = install as an app,
                        strip.js = a row that scrolls sideways, tone.js = the main colour of a poster,
                        progressCard.js = the card of a title in progress, itemMenu.js = the "⋯" menu on the list pages)
js/views/             privacy.js, credits.js, dashboard.js (home page; its parts are homeContinue.js and homeWorlds.js), category.js, starwars.js, trophies.js (trophy room),
                        history.js (the time machine: what was finished and what is open),
                        pagetop.js (the scenes at the top of the pages, and the page head)
js/pixel/             Pixel-art engine: pixel.js (canvas helpers, shared animation clock),
                        sprites.js, art.js, world.js (the home page's world, by the hour), dioramas.js
                        (world cards), scenes.js + banner.js (per-page banners and easter eggs),
                        empties.js (empty-page scenes), theme.js (world tints and icons), hall.js (trophy-room hall)
```

### Adding a category

Add an entry to `CATEGORIES` in `js/data/constants.js`.
To give it posters, add a case in `searchPosters()` in `js/data/posters.js`.
