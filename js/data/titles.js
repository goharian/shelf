// How a name is shown. Saved names are "album – artist" (like "book – author"); albums are shown artist first.

import { splitName } from './wiki.js';

export function displayTitle({ category, title }) {
  if (category !== 'albums') return title;
  const [album, artist] = splitName(title);
  return artist ? `${artist} – ${album}` : title;
}
