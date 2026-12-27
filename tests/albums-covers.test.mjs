// Album covers when the archive is slow: nothing else waits for it, and a chosen album is not searched twice.
import { ok } from './ok.mjs';

const calls = [];
let release;
const stuck = new Promise((r) => { release = r; });
globalThis.fetch = async (url) => {
  const u = new URL(url);
  calls.push(u.host);
  const reply = (o) => ({ ok: true, status: 200, json: async () => o });
  if (u.host === 'musicbrainz.org') {
    if (!u.searchParams.get('query').includes('Offered')) await stuck;
    return reply({ 'release-groups': [{ id: 'g1', title: 'Offered', score: 100, 'artist-credit': [{ name: 'Band' }] }] });
  }
  if (u.host === 'api.tvmaze.com') return reply([{ show: { name: 'Show', image: { original: 'https://tv/x.jpg' } } }]);
  const known = u.searchParams.get('gsrsearch')?.includes('famous');
  return reply({ query: { pages: known ? { 1: { index: 1, title: 'Famous', description: 'album by Band', thumbnail: { source: 'https://w/f.jpg' } } } : {} } });
};
const { lookupPoster, connectPosters } = await import('../js/data/posters.js');
const { suggestAlbums } = await import('../js/data/covers.js');
const media = { posters: {} };
connectPosters({ getState: () => ({ media }), putMedia: (k, key, v) => { media[k][key] = v; }, importMedia() {} });

const rare = Array.from({ length: 6 }, (_, i) => lookupPoster({ category: 'albums', title: `Rare ${i} – Band` }));
const quick = Promise.all([lookupPoster({ category: 'albums', title: 'Famous – Band' }), lookupPoster({ category: 'tv', title: 'Show' })]);
const got = await Promise.race([quick, new Promise((r) => { setTimeout(r, 1500, 'waiting'); })]);
ok(Array.isArray(got) && got[0] === 'https://w/f.jpg' && got[1] === 'https://tv/x.jpg', 'six slow albums do not hold up the other posters');
release();
ok((await rare[0]) === null, 'an album nobody knows ends without a cover');

await suggestAlbums('offered');
const before = calls.filter((h) => h === 'musicbrainz.org').length;
ok((await lookupPoster({ category: 'albums', title: 'Offered – Band' })) === 'https://coverartarchive.org/release-group/g1/front-500'
  && calls.filter((h) => h === 'musicbrainz.org').length === before + 0, 'an album chosen from the list gets its cover without another search');
await Promise.all(rare);
