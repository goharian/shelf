# מדף — Personal Entertainment Dashboard

A personal backlog for games, books, movies, TV series, podcasts, albums, experiences and a Star Wars
release-order checklist. Hebrew, RTL, dark theme. No backend, no build step, no dependencies.

## Run locally

Requires Node.js 18+.

```bash
npm start
```

Then open <http://localhost:5173>. Use `node server.js 8080` for another port.
Any static server works too, for example `python -m http.server 5173`. Opening `index.html` straight from disk
does **not** work, because browsers block ES modules on `file://`.

## Features

- **Dashboard:** total, completed and in-progress counts, overall completion ring, category cards
  with progress and poster previews, an "in progress now" list, and a Marvel card that links to
  marvelwatchlist.com.
- **Categories:** add, edit and delete items (deleting offers undo); search by title; filter by status and
  priority; sort by status, priority, title or recently added; switch between a poster grid and a list.
- **Item page:** every item has its own page with a large poster, a short summary (Hebrew Wikipedia when there is an
  article, otherwise English Wikipedia or TVmaze), a trailer search, rating, progress and notes that save themselves.
- **Title suggestions:** while typing a name in the add form, matching titles appear with a poster and a year
  (upcoming list, Wikipedia, TVmaze, Open Library, iTunes; no keys). Picking one fills in the poster and the release date.
- **Star Wars:** release-order checklist with films and series shown apart. You can mark titles as
  watched or currently watching, track seasons, and see progress for films, series and the whole franchise.
- **Posters:** found automatically by title whenever an item is added or renamed (Wikipedia, TVmaze, Open Library,
  iTunes; experiences get photos from Wikimedia Commons or Hebrew Wikipedia; no API keys).
  The edit dialog can search for other posters, use an image URL, or show no poster.
- **Progress:** games (percent), books (page), series and podcasts (episode) can record where you stopped. It shows
  as a small bar in the quest log and on the world pages, with a quick "+1" for episodes. For series, the number of
  seasons and episodes is filled in from TVmaze.
- **Coming soon:** upcoming films, series and games by month and year (five years ahead), from a list refreshed once a day. "Waiting for it" adds the title
  to the backlog with its release date; the dashboard counts down to the next three and says when something is out.
  Series you started or finished are checked once a week on TVmaze and get a badge when a new season is coming or out.
  "תזכורת ביומן" adds an exact release date to Google Calendar or as an `.ics` file.
- **Time left:** the dashboard estimates how many hours the backlog holds, per world. Film lengths come from Wikidata,
  book pages from Open Library and episode lengths from TVmaze; games use a short built-in list or a typical length.
  Any item can be given its own number of hours.
- **Looked up once:** poster links and episode counts are saved with the data (synced and backed up), so they are
  not fetched again on load. The image files themselves are kept on each device by the service worker.
- **Install as an app:** a web app manifest and a service worker let the site be installed on a phone or computer
  and opened offline. Files are fetched from the network first, so a new deploy shows up on the next load.
- **Command bar:** `Ctrl+K` (`⌘K` on Mac) finds any item, page or action. `Enter` opens the result;
  `Ctrl+Enter` marks an item as done (with undo).
- **Keyboard shortcuts:** `/` search this page, `N` new item, `0` dashboard, `1`–`8` categories,
  `G` toggle poster grid / list, `?` list of shortcuts. They match the physical key, so they also work
  with a Hebrew keyboard layout.
- **Activity map:** the dashboard shows the last six months, one square per day you finished something.
  Completion dates are recorded from now on (items completed before this feature have no date).
- **Sync between devices:** in the sidebar, "חיבור בין מכשירים" asks for a GitHub token with only the
  `gist` scope. The data is kept in one secret gist (`shelf-data.json`) in that account; every device connected
  with a token from the same account reads and writes it. A connected device can show a QR code that connects a phone
  (the code contains the token). On the first connection both lists are joined and nothing is replaced. Changes are merged per item (the newer edit wins),
  deletions are remembered so they don't come back, and a reset or backup import replaces the data on every
  device. Sync runs after each change, when the page comes back into view, and every 90 seconds.
- **Data:** every change is saved to `localStorage` right away. The sidebar has JSON export and import
  and a reset to the starting data (it asks for confirmation first).

## Structure

```
index.html            App shell
server.js             Zero-dependency static server
css/styles.css        Base layout and component styles
css/theme-pixel.css   The pixel-art "save point" look (overrides styles.css)
manifest.webmanifest, sw.js, icons/   Installable app + offline support
js/main.js            Bootstrap + hash router
tools/fetch-releases.mjs   Collects upcoming films, series and games (TMDB, TVmaze, IGDB, RAWG, Wikidata). Run daily by
                        .github/workflows/releases.yml, which saves releases.json on the `data` branch.
                        Repository secrets: TMDB_KEY, RAWG_KEY and optionally IGDB_ID + IGDB_SECRET
js/data/              Data layer (no DOM)
  constants.js          Categories, statuses, priorities (labels/colors/icons)
  seed.js               Initial data
  schema.js             Validation & normalization (used for storage and imports)
  storage.js            Persistence adapter (localStorage)
  store.js              State + actions + subscriptions
  selectors.js          Derived stats, filtering, sorting
  posters.js            Poster lookup
  media.js              Posters and episode counts found online, saved with the data
  releases.js           The upcoming list, release dates and matching with the backlog
  time.js               Time estimates per item and for the backlog
  lengths.js            Background lookup of film lengths, book pages and episode lengths
  progress.js           Progress inside an item (page / episode / percent)
  episodes.js           Seasons and episode counts from TVmaze
  merge.js              Merging two versions of the data (per item, newest wins)
  achievements.js       Achievements, levels and ranks (derived from the data, nothing stored)
  sync.js               Sync with a secret GitHub Gist
js/ui/                Shared UI (components, dialogs, toasts, sidebar, backup,
                        palette.js = command bar, dialogue.js = easter-egg dialogue box and 8-bit sounds,
                        picker.js = "what now?" slot machine, celebrate.js = level-up and unlocks,
                        progressDialog.js = "where did I stop?", install.js = install as an app)
js/views/             dashboard.js, category.js, starwars.js, trophies.js (trophy room),
                        pagetop.js (banner + page head)
js/pixel/             Pixel-art engine: pixel.js (canvas helpers, shared animation clock),
                        sprites.js, art.js, world.js (save-point panorama), dioramas.js
                        (world cards), scenes.js + banner.js (per-page banners and easter eggs),
                        empties.js (empty-page scenes), theme.js (world tints and icons), hall.js (trophy-room hall)
```

### Adding cloud sync later

The store only talks to an adapter with `load()`, `save(state)` and `subscribe(cb)` (see `js/data/storage.js`).
To sync, write an adapter with the same interface (for example API-backed, with localStorage as an
offline cache) and pass it to `createStore()` in `js/main.js`. The UI doesn't need to change.

### Adding a category

Add an entry to `CATEGORIES` in `js/data/constants.js`, plus seed items in `seed.js` if you want them.
To give it posters, add a case in `searchPosters()` in `js/data/posters.js`.
