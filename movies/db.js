// Everything the app keeps lives in this phone's IndexedDB.
//   movies   one record per movie, without its picture
//   images   { id, type, data } for the movie with the same id
//   deleted  { id, changed } so a later sync can tell "deleted" from "never seen"
//   settings { key, value }
let opened;
const open = () => opened ||= new Promise((resolve, reject) => {
  const r = indexedDB.open('movie-collection', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('movies', { keyPath: 'id' });
    r.result.createObjectStore('images', { keyPath: 'id' });
    r.result.createObjectStore('deleted', { keyPath: 'id' });
    r.result.createObjectStore('settings', { keyPath: 'key' });
  };
  r.onsuccess = () => {
    // iOS can drop the connection while the app sleeps. Reopen on the next use.
    r.result.onclose = () => { opened = null; };
    resolve(r.result);
  };
  r.onerror = () => { opened = null; reject(r.error); };
});

async function run(stores, mode, work) {
  let db = await open(), tx;
  try { tx = db.transaction(stores, mode); }
  catch (e) { opened = null; db = await open(); tx = db.transaction(stores, mode); }
  return new Promise((resolve, reject) => {
    const request = work(tx);
    tx.oncomplete = () => resolve(request?.result);
    tx.onabort = () => reject(tx.error || new Error('Saving was interrupted'));
  });
}

export const allMovies = () => run(['movies'], 'readonly', t => t.objectStore('movies').getAll());
export const getImage = id => run(['images'], 'readonly', t => t.objectStore('images').get(id));
export const putImage = image => run(['images'], 'readwrite', t => { t.objectStore('images').put(image); });

// image: undefined keeps the stored picture, null removes it, { type, data } replaces it.
export const saveMovie = (movie, image) => run(['movies', 'images'], 'readwrite', t => {
  t.objectStore('movies').put(movie);
  if (image === null) t.objectStore('images').delete(movie.id);
  else if (image) t.objectStore('images').put({ id: movie.id, type: image.type, data: image.data });
});

export const removeMovie = id => run(['movies', 'images', 'deleted'], 'readwrite', t => {
  t.objectStore('movies').delete(id);
  t.objectStore('images').delete(id);
  t.objectStore('deleted').put({ id, changed: new Date().toISOString() });
});

// All or nothing: a failed import leaves the collection as it was.
export const importMovies = entries => run(['movies', 'images', 'deleted'], 'readwrite', t => {
  for (const { movie, image } of entries) {
    t.objectStore('movies').put(movie);
    t.objectStore('deleted').delete(movie.id);
    if (image) t.objectStore('images').put({ id: movie.id, ...image });
    else t.objectStore('images').delete(movie.id);
  }
});

export const getSetting = async (key, otherwise) =>
  (await run(['settings'], 'readonly', t => t.objectStore('settings').get(key)))?.value ?? otherwise;
export const setSetting = (key, value) => run(['settings'], 'readwrite', t => { t.objectStore('settings').put({ key, value }); });
