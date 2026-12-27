// TheAudioDB comes first for albums; when it refuses, Wikipedia answers and it is left alone for a minute.
import { ok } from './ok.mjs';

const calls = [];
let refuse = false;
globalThis.fetch = async (url) => {
  const u = new URL(url);
  calls.push(u.host);
  const reply = (o) => ({ ok: true, status: 200, json: async () => o });
  if (u.host === 'www.theaudiodb.com') {
    if (refuse) return { ok: false, status: 429 };
    const hit = u.searchParams.get('a') === 'Moon Safari' && u.searchParams.get('s') === 'Air';
    return reply({ album: hit ? [{ strAlbum: 'Moon Safari Remixes', strArtist: 'Air', strAlbumThumb: 'https://r2/x.jpg' }, { strAlbum: 'Moon Safari', strArtist: 'Air', strAlbumThumb: 'https://r2/a.jpg' }] : [{ strAlbum: 'Something Else', strArtist: 'Air', strAlbumThumb: 'https://r2/no.jpg' }] });
  }
  return reply({ query: { pages: { 1: { index: 1, title: u.searchParams.get('gsrsearch').includes('talkie') ? 'Talkie Walkie' : 'Moon Safari', description: 'album by Air', thumbnail: { source: 'https://w/a.jpg' } } } } });
};
const { searchPosters } = await import('../js/data/posters.js');
const find = async (title) => (await searchPosters({ category: 'albums', title }, 1))[0];

ok((await find('Moon Safari – Air')).url === 'https://r2/a.jpg' && calls.length === 1, 'the exact album from TheAudioDB, with no other search');
ok((await find('Talkie Walkie – Air')).source === 'Wikipedia', 'a different album than the one asked for is not taken');
calls.length = 0;
ok((await find('Moon Safari')).source === 'Wikipedia' && !calls.includes('www.theaudiodb.com'), 'without an artist it is not asked');
refuse = true;
ok((await find('Moon Safari – Air')).source === 'Wikipedia', 'over its limit, Wikipedia answers');
await find('Moon Safari – Air');
ok(calls.filter((h) => h === 'www.theaudiodb.com').length === 1, 'and it is not asked again at once');
