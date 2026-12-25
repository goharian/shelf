// What a new visitor starts with: an empty backlog and the Star Wars checklist, with nothing watched.

// Star Wars, release order. `released` is YYYY-MM and drives ordering.
// format: 'film' | 'series'. Live-action films form the "films" section; everything else is
// "series & animation" (including the 2008 animated Clone Wars film, as requested).
const SEED_STAR_WARS = [
  // Films
  ['ep4',  'Star Wars: Episode IV – A New Hope',              'film', false, '1977-05'],
  ['ep5',  'Star Wars: Episode V – The Empire Strikes Back',  'film', false, '1980-05'],
  ['ep6',  'Star Wars: Episode VI – Return of the Jedi',      'film', false, '1983-05'],
  ['ep1',  'Star Wars: Episode I – The Phantom Menace',       'film', false, '1999-05'],
  ['ep2',  'Star Wars: Episode II – Attack of the Clones',    'film', false, '2002-05'],
  ['ep3',  'Star Wars: Episode III – Revenge of the Sith',    'film', false, '2005-05'],
  ['ep7',  'Star Wars: Episode VII – The Force Awakens',      'film', false, '2015-12'],
  ['rogue-one', 'Rogue One: A Star Wars Story',               'film', false, '2016-12'],
  ['ep8',  'Star Wars: Episode VIII – The Last Jedi',         'film', false, '2017-12'],
  ['solo', 'Solo: A Star Wars Story',                         'film', false, '2018-05'],
  ['ep9',  'Star Wars: Episode IX – The Rise of Skywalker',   'film', false, '2019-12'],
  ['mando-grogu', 'The Mandalorian and Grogu',                'film', false, '2026-05'],
  // Series & animation
  ['clone-wars-film', 'Star Wars: The Clone Wars (Film)',     'film',   true,  '2008-08'],
  ['clone-wars',      'Star Wars: The Clone Wars (Series)',   'series', true,  '2008-10', 7],
  ['rebels',          'Star Wars Rebels',                     'series', true,  '2014-10', 4],
  ['resistance',      'Star Wars Resistance',                 'series', true,  '2018-10', 2],
  ['mandalorian',     'The Mandalorian',                      'series', false, '2019-11', 3],
  ['bad-batch',       'The Bad Batch',                        'series', true,  '2021-05', 3],
  ['boba-fett',       'The Book of Boba Fett',                'series', false, '2021-12', 1],
  ['obi-wan',         'Obi-Wan Kenobi',                       'series', false, '2022-05', 1],
  ['andor',           'Andor',                                'series', false, '2022-09', 2],
  ['tales-jedi',      'Tales of the Jedi',                    'series', true,  '2022-10', 1],
  ['ahsoka',          'Ahsoka',                               'series', false, '2023-08', 1],
  ['tales-empire',    'Tales of the Empire',                  'series', true,  '2024-05', 1],
  ['acolyte',         'The Acolyte',                          'series', false, '2024-06', 1],
  ['skeleton-crew',   'Skeleton Crew',                        'series', false, '2024-12', 1],
  ['tales-underworld','Tales of the Underworld',              'series', true,  '2025-05', 1],
  ['maul',            'Maul – Shadow Lord',                   'series', true,  '2026-04', 1],
];

// Fixed and old on purpose: when two devices sync, a real edit (newer) always beats untouched seed data.
const SEED_TIME = '2026-01-01T00:00:00.000Z';

export function createSeedState() {
  const now = SEED_TIME;
  const starWars = SEED_STAR_WARS.map(([id, title, format, animated, released, seasons = 1], i) => ({
    id: `sw-${id}`,
    title, format, animated, released,
    order: i,
    status: 'unwatched',
    seasons: Array(format === 'series' ? seasons : 1).fill(false),
    notes: '',
    createdAt: now, updatedAt: now,
  }));

  return { version: 1, items: [], starWars, updatedAt: now };
}
