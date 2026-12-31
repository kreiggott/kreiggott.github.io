// The backup file: one JSON document with every movie and its picture.
// The TMDB key and relay address are left out on purpose.
import { posterURL, validCode, tidyCode } from './lookup.js';

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const fromBase64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;

// Built piece by piece so a large collection never becomes one giant string.
export async function writeBackup(movies, getImage) {
  const parts = [`{"app":"my-movies","version":1,"exported":"${new Date().toISOString()}","movies":[`];
  for (const [i, movie] of movies.entries()) {
    const image = movie.posterSource && await getImage(movie.id);
    const entry = image ? { ...movie, image: { type: image.type, data: toBase64(image.data) } } : movie;
    parts.push(new Blob([(i ? ',\n' : '\n') + JSON.stringify(entry)]));
  }
  parts.push('\n]}\n');
  return new Blob(parts);
}

const text = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
const date = v => typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : '';

// Checks every field, so a damaged or edited file cannot put bad records in the collection.
export function readBackup(json) {
  let file;
  try { file = JSON.parse(json); } catch (e) { throw new Error('That file is damaged or is not a backup from this app.'); }
  if (file?.app !== 'my-movies' || !Array.isArray(file.movies)) throw new Error('That file is not a backup from this app.');
  if (file.version !== 1) throw new Error('That backup was made by a newer version of this app. Update the app, then try again.');
  const entries = new Map();
  for (const m of file.movies) {
    if (!m || !text(m.title).trim()) continue;
    const code = text(m.barcode).replace(/\D/g, ''), changed = date(m.changed) || new Date(0).toISOString();
    const movie = {
      id: text(m.id) || crypto.randomUUID(), barcode: validCode(code) ? tidyCode(code) : '', title: text(m.title).trim(),
      year: /^\d{4}$/.test(text(m.year)) ? text(m.year) : '', format: ['DVD', 'Blu-ray', '4K'].includes(m.format) ? m.format : '',
      posterSource: ['tmdb', 'own'].includes(m.posterSource) ? m.posterSource : '', posterPath: posterURL(text(m.posterPath)) ? m.posterPath : '',
      tmdbId: Number.isInteger(m.tmdbId) ? m.tmdbId : null, tmdbKind: ['movie', 'tv'].includes(m.tmdbKind) ? m.tmdbKind : '',
      plot: text(m.plot), cast: text(m.cast), runtime: Number.isInteger(m.runtime) && m.runtime > 0 ? m.runtime : null, genre: text(m.genre),
      shelf: text(m.shelf), ripped: m.ripped === true, notes: text(m.notes), added: date(m.added) || changed, changed,
    };
    let image = null;
    if (movie.posterSource && /^image\/(jpeg|png|webp)$/.test(m.image?.type)) {
      try { image = { type: m.image.type, data: fromBase64(m.image.data) }; } catch (e) { /* the movie is still worth keeping */ }
    }
    entries.set(movie.id, { movie, image });
  }
  if (!entries.size) throw new Error('That backup has no movies in it.');
  return { entries: [...entries.values()] };
}
