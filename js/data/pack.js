// Makes a long text fit in one Firestore document, which holds up to 1 MiB. Short texts stay as they are, so
// an earlier version of the site on another device can still read them.

const LIMIT = 1_000_000;  // bytes of one document, with a little room for its other fields
const PLAIN = 700_000;    // from here on it is compressed
const MARK = 'gz1:';

const bytesOf = (stream) => new Response(stream).arrayBuffer().then((b) => new Uint8Array(b));

/** The text as it is stored, or null when it does not fit even when compressed. */
export async function pack(text) {
  const raw = new TextEncoder().encode(text);
  if (raw.length <= PLAIN) return text;
  if (typeof CompressionStream === 'undefined') return raw.length <= LIMIT ? text : null;
  const zipped = await bytesOf(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip')));
  let binary = '';
  for (let i = 0; i < zipped.length; i += 8192) binary += String.fromCharCode(...zipped.subarray(i, i + 8192));
  const out = MARK + btoa(binary);
  return out.length <= LIMIT ? out : null;
}

export async function unpack(stored) {
  if (!stored.startsWith(MARK)) return stored;
  if (typeof DecompressionStream === 'undefined') throw Object.assign(new Error('cannot decompress'), { code: 'old-browser' });
  const zipped = Uint8Array.from(atob(stored.slice(MARK.length)), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(await bytesOf(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))));
}
