# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Baklo (formerly "Shelf", a name that survives in the repo, storage keys and cache names) is a personal entertainment backlog: Hebrew, RTL, dark pixel-art look. Vanilla ES modules, no build step, no npm dependencies, no linter. `README.md` describes every feature and has a file-by-file map.

## Commands

```bash
npm start                                  # static server on http://localhost:5173 (node server.js 8080 for another port)
npm test                                   # all tests, then checks that index.html lists every module
node --test tests/moves.test.mjs           # one test file
node --test --test-name-pattern="clock" tests/devices.test.mjs   # tests by name
node tools/preload.mjs                     # rewrite the modulepreload list in index.html
```

- Needs Node 22+ (`package.json`; the "18+" in the README is out of date).
- Run `node tools/preload.mjs` after adding or removing a module, or changing imports. `npm test` and CI fail if the list is stale, and the service worker uses it to find files that are new in a deploy.
- CI also runs `node --check` on every `.js` and `.mjs` file.

## Deployment

GitHub Pages serves the root of `main` as it is, at https://goharian.github.io/shelf/. **A push to `main` is a deploy**, and the tests do not hold it back.

The `data` branch is written only by the daily workflow (`.github/workflows/releases.yml`). `tools/fetch-*.mjs` collect from sources that need secret keys (TMDB, IGDB, RAWG) and save public JSON there; the site reads it from `raw.githubusercontent.com`. So the browser never needs a key, and changing one of these file formats means changing both the tool and its reader in `js/data/` (`releases.js`, `world-posters.js`, `title-details.js`, `games.js`, `watch.js`), while the live site still reads the previous file until the job runs. The tools import shared code from `js/data/`.

`firestore.rules` is published by hand in the Firebase console; editing the file changes nothing live.

## Architecture

**Layers.** `js/data/` has the state and the logic and does not build any page content, so the tests import it directly in Node. `js/ui/` has shared components and dialogs, `js/views/` the pages, `js/pixel/` the canvas art. `js/main.js` creates the store, releases and sync, and holds the hash router, global actions and keyboard shortcuts.

**Data flow.** The store (`js/data/store.js`) is the only owner of the user's data. Views call its intent-level actions; each one replaces the state immutably, saves through the storage adapter and notifies subscribers with `(state, meta)`. `meta` decides what happens next in `main.js`:
- `media`: something was found online, not a user action. Only `view.updateMedia` runs, without a full render.
- `replaced`: reset or restored backup. The page is mounted again.
- `external` / `fromSync` / `undo`: no level-up or achievement celebration. The sync engine also ignores `external` and `fromSync`, so a change is not echoed.

**Views** are `mountX(root, ctx)` functions that return `{ update(state, meta), destroy({ replaced }), updateMedia? }`. HTML is built as strings: pass every piece of data through `esc()`, and re-render with `renderInto()`, which keeps focus by `data-focus-key` (both in `js/ui/dom.js`). Global buttons use `data-action`, handled in `main.js`.

**Two kinds of records.** `state.items` holds the generic backlog items of all categories. `state.starWars` is a separate checklist with its own statuses and per-season flags. Franchises ("worlds") store only whether they are turned on: their titles come from `franchise-lists.js` and are matched by name to `state.items`, so ticking a title there changes the ordinary item.

**`state.media`** is a cache of online lookups (posters, episode counts, lengths, tracks, summaries) keyed by title. It is synced and backed up, but it is the first thing dropped when storage is full. Automatic posters live here; a poster the user chose is on the item.

**Sync** (`sync.js`, `merge.js`, `edits.js`, `cloud.js`). localStorage is the working copy; Firestore holds one shared copy per account. The rules that protect user data:
- Merging is per part of a record, by the times in `record.edits`. Changes to a record go through `stampEdits`, and times through `after()`, so a device with a fast clock does not win forever.
- Changes the site makes by itself (`improvePoster`, `linkRelease`) advance the time by only 1 ms, so a real edit on another device still wins.
- Deletions are remembered in `state.deleted`. A reset or restore starts a new `epoch`, which replaces the data on other devices instead of merging.
- The first sign-in uses `joinStates` and not `mergeStates`: nothing from either side may be lost.
- Merges must give the same result in both directions and change nothing when repeated; `tests/data-safety.test.mjs`, `tests/devices.test.mjs` and `tests/sync.test.mjs` cover this.

**Service worker** (`sw.js`). In production, files come from the saved copy first, and a new deploy replaces the saved set only when all its files have arrived. On localhost it is network first, so edits show on reload. `js/ui/updates.js` is the page's side of this.

## External APIs

**Called from the browser,** without a secret key. Lookups send only the title or the typed text; sync sends the list itself:

| For | Services | Module |
|---|---|---|
| Films | Wikipedia (posters, summaries), Wikidata (lengths) | `posters.js`, `about.js`, `lengths.js` |
| Series | TVmaze, then Wikipedia | `episodes.js`, `posters.js`, `about.js` |
| Games | IGDB data saved on the `data` branch, then Wikipedia | `games.js`, `posters.js` |
| Books, authors | Open Library, Wikidata, Hebrew Wikipedia | `authors.js`, `posters.js`, `lengths.js` |
| Albums | TheAudioDB, Wikipedia, MusicBrainz with Cover Art Archive | `covers.js`, `artists.js`, `tracks.js` |
| Podcasts | Wikipedia, gpodder.net, fyyd | `covers.js` |
| Sync | Firebase Auth (Google sign-in) and Firestore; the SDK is loaded from gstatic only on devices that sync | `cloud.js` |

**Called only by the daily job,** with keys from the repository secrets: TMDB (also the source of the JustWatch data for Israel), IGDB (through a Twitch token) and RAWG. `fetch-releases.mjs` also uses TVmaze, Wikidata and Wikipedia, which need no key.

Go through the shared clients, `getJSON` / `wikiQuery` in `wiki.js` and `musicbrainz()` in `covers.js`. The second one queues requests about a second apart, and `lengths.js` spaces out its background lookups because of TVmaze's limit. Save answers in `state.media` so they are not fetched again. Details of films, series and games, which the daily job refreshes, are kept on the device only (`details.js`, `kept.js`).

## Changes that touch several files

- **A new item field:** everything from storage, imports and sync passes through `normalizeItem` in `schema.js`, which drops unknown fields. Add it there, to `PARTS` in `edits.js`, and to `OPTIONAL_PARTS` in `merge.js` if it may be empty.
- **A new category:** `CATEGORIES` in `constants.js` and a case in `searchPosters()` in `posters.js`, plus the art below.
- **A new franchise:** its list in `franchise-lists.js` (the format is explained at the top), plus the art below.
- **Art for a category or franchise,** all keyed by its id: `SCENES` (`scenes.js`), `DIORAMAS` (`dioramas.js`), `TINT` (`theme.js`) and `ICONS` (`sprites.js`).
- **A new online source:** credit it in `js/views/credits.js` and in the footer of `index.html`. The content security policy in `index.html` allows scripts only from the site itself and Google sign-in.

## Conventions

- Text the user sees is Hebrew. Code, comments, test names and commit messages are plain English. Saved data uses stable English ids; category and status labels live in `constants.js`.
- `css/theme-pixel.css` loads after `styles.css` and overrides it, so check both when a style does not apply. The look is hard pixel edges: no blur, glow or soft gradients.
- Keyboard shortcuts match `e.code`, so they work with a Hebrew layout.
- Tests report through `ok(name, passed, detail)` from `tests/ok.mjs`, and replace `fetch` and storage with fakes instead of using the network.
- `prototype/` is ignored by git and holds old design experiments; the site does not use it.
