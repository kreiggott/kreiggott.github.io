// Keeps a copy of the app on the phone so it opens without the internet.
// Change VERSION whenever any file in this folder changes, or phones keep the old copy.
const VERSION = '2026-12-31.1';
const CACHE = 'my-movies-' + VERSION;
const FILES = ['./', 'style.css', 'app.js', 'db.js', 'lookup.js', 'backup.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'tmdb.svg',
  'lib/barcode-detector.js', 'lib/zxing_reader.wasm', 'lib/LICENSES.txt'];
const KNOWN = new Set(FILES.map(f => new URL(f, self.registration.scope).href));

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('my-movies-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  url.search = url.hash = '';
  if (url.pathname.endsWith('/index.html')) url.pathname = url.pathname.slice(0, -10);
  if (e.request.method !== 'GET' || !KNOWN.has(url.href)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(url.href)).then(hit => hit || fetch(e.request)));
});
