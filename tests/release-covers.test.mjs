// Games without a picture get the cover that the site's own catalog has.
import { ok } from './ok.mjs';
import { withCovers } from '../tools/fetch-releases.mjs';

const asked = [];
const find = async (title, year) => {
  asked.push([title, year]);
  if (title === 'Down') throw new Error('offline');
  return title === 'Known' ? [{ url: 'cover' }] : [];
};
const [has, known, open, none, down] = await withCovers([
  { title: 'Has', date: '2027-02-04', poster: 'own' }, { title: 'Known', date: '2027-02-04', poster: null },
  { title: 'Known', date: '9999-12-31', poster: null }, { title: 'None', date: '2027-02-04', poster: null }, { title: 'Down', date: '2027-02-04', poster: null },
], find);
ok(has.poster === 'own' && !asked.some(([t]) => t === 'Has'), 'a game with a picture keeps it');
ok(known.poster === 'cover' && asked[0][1] === 2027, 'a missing cover is found by name and year');
ok(open.poster === 'cover' && asked[1][1] === null, 'without a date only the name counts');
ok(none.poster === null && down.poster === null, 'an unknown game, or no answer, leaves it without a picture');
