// Barcodes, title clean-up, and the two online lookups.

// The last digit of a UPC-A or EAN-13 is a checksum of the others.
export function validCode(c) {
  if (!/^\d{12,13}$/.test(c)) return false;
  const d = [...c.padStart(13, '0')].map(Number);
  const sum = d.slice(0, 12).reduce((t, n, i) => t + n * (i % 2 ? 3 : 1), 0);
  return (10 - sum % 10) % 10 === d[12];
}
// An EAN-13 that starts with 0 is a UPC-A with a zero in front.
export const tidyCode = c => c.length === 13 && c[0] === '0' ? c.slice(1) : c;

export const plain = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const sortKey = s => plain(s).replace(/^(the|an|a) (?=.)/, '');

const HOME = String.raw`(?:\s+(?:home\s+(?:entertainment|video)|entertainment|video|pictures|studios?|films?))*`;
const STUDIO = new RegExp(String.raw`^(?:` + [
  String.raw`sony\s+pictures`, String.raw`columbia\s+(?:pictures|tristar)`, String.raw`tristar\s+pictures`,
  String.raw`warner(?:\s+(?:bros\.?|brothers))?(?=\s+(?:home|bros|pictures|video|entertainment))`, String.raw`warner\s*(?:bros\.?|brothers)`,
  String.raw`universal(?=\s+(?:studios?|pictures|home))`, String.raw`paramount(?=\s+(?:pictures|home|studios?))`,
  String.raw`(?:walt\s+)?disney(?=\s+(?:pictures|home|studios?|video))`, String.raw`walt\s+disney`, String.raw`buena\s+vista`,
  String.raw`(?:20th|twentieth)\s+century\s+(?:fox|studios)`, String.raw`fox(?=\s+(?:home|video|searchlight))`,
  'lionsgate', String.raw`lions\s+gate`, 'mgm', String.raw`touchstone(?=\s+(?:home|pictures))`, 'dreamworks', 'miramax',
  String.raw`new\s+line(?=\s+home)`, String.raw`anchor\s+bay`, String.raw`shout!?\s+factory`, String.raw`criterion\s+collection`,
  String.raw`summit(?=\s+(?:home|entertainment))`, String.raw`image\s+entertainment`, String.raw`hbo(?=\s+(?:home|studios?|video))`, String.raw`bbc(?=\s+(?:home|video))`,
].join('|') + ')' + HOME + String.raw`\s*[-:]?\s+`, 'i');

const FORMAT = String.raw`4k(?:\s*(?:ultra\s*hd|uhd))?|ultra\s*hd|uhd|blu[\s-]?ray(?:\s*3d)?|dvds?|hd[\s-]?dvd|digital(?:\s*(?:hd|copy|code))?|ultraviolet`;
const NOISE = new RegExp(String.raw`\b(?:${FORMAT}|wide\s*screen|full\s*screen|(?:\d+|two|three|four)[\s-]*discs?(?:\s+(?:set|edition))?|`
  + String.raw`(?:\d+(?:st|nd|rd|th)\s+anniversary|special|collector'?s'?|limited|deluxe|ultimate|anniversary|extended|theatrical|unrated|director'?s\s+cut|steelbook)(?:\s+(?:special|collector'?s'?|limited|deluxe|ultimate|anniversary|extended))*\s+(?:edition|version|cut)|`
  + String.raw`director'?s\s+cut|steelbook|region\s*(?:\d|free)|ntsc|brand\s+new|new\s+sealed|factory\s+sealed|combo\s*pack)\b`, 'gi');

// Turns a shop listing such as "Sony Pictures The Da Vinci Code (Widescreen) [DVD]"
// into something TMDB can find.
export function readListing(raw) {
  const text = (raw || '').replace(/\s+/g, ' ').trim();
  const format = /\b(4k|uhd|ultra\s*hd)\b/i.test(text) ? '4K' : /\bblu[\s-]?ray\b/i.test(text) ? 'Blu-ray' : /\bdvds?\b/i.test(text) ? 'DVD' : '';
  const season = text.match(/(?<=\S\s*)\b(?:seasons?|series)\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b|\b(?:the\s+)?(?:complete\s+)?(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|final)\s+season\b/i);
  // A year counts as the release year only in brackets or after the format, so "Blade Runner 2049" survives.
  const year = (text.match(/[([]\s*((?:19|20)\d\d)\s*[)\]]/) || text.match(new RegExp(String.raw`(?:${FORMAT})[\s,)\]-]*((?:19|20)\d\d)\s*$`, 'i')) || [])[1] || '';
  let t = text.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  if (year) t = t.replace(new RegExp(String.raw`((?:${FORMAT})[\s,-]*)${year}\s*$`, 'i'), '$1');
  if (season) t = t.replace(season[0], ' ').replace(/\b(?:the\s+)?complete\s*(?=$|[-:,])/i, ' ');
  t = t.replace(NOISE, ' ').replace(STUDIO, '').replace(/\s+/g, ' ').replace(/(?:\s*[-:,+/&|]\s*)+$/g, '').replace(/^[\s\-:,+/&|]+/, '').trim();
  return { title: t || text, year, format, season: season ? season[0].trim() : '' };
}

export class LookupError extends Error {
  constructor(message, kind) { super(message); this.kind = kind; }
}
const offline = () => new LookupError(navigator.onLine === false ? 'You are offline. Lookups need the internet.' : 'That service could not be reached. Check the internet connection.', 'network');

async function getJSON(url, options = {}) {
  let r;
  try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) }); } catch (e) { throw offline(); }
  return { status: r.status, ok: r.ok, body: await r.json().catch(() => null) };
}

// Returns the shop listing's title, or '' when UPCitemdb does not know the barcode.
export async function barcodeTitle(relay, code) {
  const url = new URL(relay);
  url.searchParams.set('upc', code);
  const { ok, status, body } = await getJSON(url);
  if (body?.code === 'TOO_FAST') throw new LookupError('Barcode lookups are limited to 6 a minute. Wait a moment, or type the title.', 'limit');
  if (status === 429) throw new LookupError("Today's free barcode lookups are used up. Type the title instead.", 'limit');
  if (ok || status === 404 || body?.code === 'INVALID_UPC') return body?.items?.[0]?.title || '';
  throw new LookupError(`The barcode lookup failed (${status}). Type the title instead.`, 'service');
}

const TMDB = 'https://api.themoviedb.org/3/';
async function tmdb(key, path, params = {}) {
  if (!key) throw new LookupError('Add your TMDB key in Settings to get posters and movie info.', 'key');
  const url = new URL(TMDB + path), options = {};
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  // TMDB gives out a short key and a long token. Either works here.
  if (key.length > 40) options.headers = { Authorization: 'Bearer ' + key };
  else url.searchParams.set('api_key', key);
  const { ok, status, body } = await getJSON(url, options);
  if (status === 401) throw new LookupError('TMDB did not accept your key. Check it in Settings.', 'key');
  if (status === 429) throw new LookupError('TMDB is busy. Try again in a few seconds.', 'limit');
  if (!ok || !body) throw new LookupError(`TMDB had a problem (${status}). Try again.`, 'service');
  return body;
}
export const checkKey = key => tmdb(key, 'configuration');

const safePath = p => /^\/[\w.-]+$/.test(p || '') ? p : '';
export const posterURL = (path, size = 'w342') => safePath(path) && `https://image.tmdb.org/t/p/${size}${path}`;

export async function searchTitles(key, listing) {
  const wantYear = listing.year;
  const once = async query => {
    const [movies, shows] = await Promise.all(['movie', 'tv'].map(kind => tmdb(key, 'search/' + kind, { query, include_adult: 'false' })
      .then(b => (b.results || []).map((r, i) => ({
        kind, i, tmdbId: r.id, title: r.title || r.name || '', year: (r.release_date || r.first_air_date || '').slice(0, 4),
        plot: r.overview || '', posterPath: safePath(r.poster_path), votes: r.vote_count || 0,
      })))));
    const q = plain(query);
    const score = r => {
      const t = plain(r.title);
      return (t === q ? 4 : t.startsWith(q) || q.startsWith(t) ? 1.5 : 0) + (wantYear && Math.abs(r.year - wantYear) <= 1 ? 3 : 0)
        + Math.log10(1 + r.votes) * .8 + (r.kind === 'tv' ? (listing.season ? 4 : -1) : 0) - r.i * .15;
    };
    return [...movies, ...shows].map(r => ({ ...r, score: score(r) })).sort((a, b) => b.score - a.score).slice(0, 6);
  };
  const t = listing.title;
  // If the full title finds nothing, try the part before a subtitle, then drop a leading word (often a studio).
  const tries = [t, t.split(/\s*[:–]\s*|\s+-\s+/)[0], t.split(' ').slice(1).join(' ')];
  for (const query of new Set(tries.map(s => s.trim()).filter(s => s.length > 1 || s === t))) {
    const found = await once(query);
    if (found.length) return found;
  }
  return [];
}

export async function movieDetails(key, kind, id) {
  const b = await tmdb(key, `${kind === 'tv' ? 'tv' : 'movie'}/${Number(id)}`, { append_to_response: 'credits' });
  return {
    tmdbId: b.id, tmdbKind: kind, title: b.title || b.name || '', year: (b.release_date || b.first_air_date || '').slice(0, 4),
    plot: b.overview || '', cast: (b.credits?.cast || []).slice(0, 8).map(c => c.name).join(', '),
    runtime: b.runtime || b.episode_run_time?.[0] || null, genre: (b.genres || []).map(g => g.name).join(', '), posterPath: safePath(b.poster_path),
  };
}

export async function fetchPoster(path) {
  let r;
  try { r = await fetch(posterURL(path), { signal: AbortSignal.timeout(15000) }); } catch (e) { throw offline(); }
  if (!r.ok) throw new LookupError('The poster could not be loaded.', 'service');
  return { type: (r.headers.get('content-type') || 'image/jpeg').split(';')[0], data: await r.arrayBuffer() };
}
