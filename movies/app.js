import * as db from './db.js';
import * as find from './lookup.js';
import { readBackup, writeBackup } from './backup.js';

const $ = id => document.getElementById(id);
const now = () => new Date().toISOString();
// Builds an element. Text always goes in as text, never as HTML.
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) k in e ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.filter(k => k != null && k !== ''));
  return e;
}

const movies = new Map();
const settings = {};
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------- screens ---------- */

// Screens switch without touching the address: iOS asks for camera permission
// again whenever a Home Screen app's address changes.
let screen = 'home', homeScroll = 0, visit = 0;
function show(name) {
  if (screen === 'home') homeScroll = scrollY;
  if (screen === 'scan') stopCamera();
  visit++;
  screen = name;
  for (const v of document.querySelectorAll('.view')) v.hidden = v.id !== name;
  if (name === 'home') drawHome();
  scrollTo(0, name === 'home' ? homeScroll : 0);
  $(name).querySelector('h1')?.focus({ preventScroll: true });
}
// Late answers from a screen the user has left are dropped.
const ticket = () => { const mine = visit; return () => mine === visit; };

let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3000);
}
function ask(title, text, yes, no = 'Cancel') {
  $('askTitle').textContent = title;
  $('askText').textContent = text;
  $('askYes').textContent = yes;
  $('askNo').textContent = no;
  const d = $('ask');
  d.returnValue = '';
  d.showModal();
  return new Promise(done => d.addEventListener('close', () => done(d.returnValue === 'yes'), { once: true }));
}
$('askYes').onclick = () => $('ask').close('yes');
$('askNo').onclick = () => $('ask').close('');
function say(id, text, bad) {
  $(id).textContent = text;
  $(id).classList.toggle('bad', !!bad);
}
const storageTrouble = e => e?.name === 'QuotaExceededError'
  ? 'The phone has no room left for this. Free up some storage and try again.'
  : `The phone could not save this (${e?.message || e}). Try again.`;

/* ---------- pictures ---------- */

const pictures = new Map(); // movie id -> object URL
function forget(id) {
  URL.revokeObjectURL(pictures.get(id));
  pictures.delete(id);
}
const toURL = image => URL.createObjectURL(new Blob([image.data], { type: image.type }));
async function pictureFor(m) {
  if (pictures.has(m.id)) return pictures.get(m.id);
  if (!m.posterSource) return '';
  let image = await db.getImage(m.id);
  // The poster may not have loaded when the movie was added. Fetch it once the internet is back.
  if (!image && m.posterSource === 'tmdb' && m.posterPath && navigator.onLine) {
    const got = await find.fetchPoster(m.posterPath).catch(() => null);
    const current = movies.get(m.id);
    if (got && current?.posterSource === 'tmdb' && current.posterPath === m.posterPath) {
      image = { id: m.id, ...got };
      await db.putImage(image);
    }
  }
  if (!image) return '';
  if (!pictures.has(m.id)) pictures.set(m.id, toURL(image));
  return pictures.get(m.id);
}
const BANDS = { 'DVD': ['', 'DVD'], 'Blu-ray': ['bluray', 'Blu-ray'], '4K': ['uhd', '4K Ultra HD'] };
function picture(title, url) {
  const box = h('span', { className: 'pic' }, h('span', {}, title || 'No picture'));
  box.setPicture = u => { if (u) box.replaceChildren(h('img', { src: u, alt: '', decoding: 'async' })); };
  box.setPicture(url);
  return box;
}
function caseFor(m, lazy) {
  const box = picture(m.title, pictures.get(m.id));
  if (!pictures.has(m.id) && m.posterSource) {
    box.load = () => pictureFor(m).then(box.setPicture, () => {});
    lazy ? watcher.observe(box) : box.load();
  }
  const [cls, name] = BANDS[m.format] || ['', ''];
  return h('span', { className: 'case' }, name && h('span', { className: 'band ' + cls }, name), box);
}
const watcher = new IntersectionObserver(seen => {
  for (const s of seen) if (s.isIntersecting) { watcher.unobserve(s.target); s.target.load(); }
}, { rootMargin: '400px' });

/* ---------- my collection ---------- */

const listOf = text => (text || '').split(',').map(s => s.trim()).filter(Boolean);
const byTitle = (a, b) => find.sortKey(a.title).localeCompare(find.sortKey(b.title), undefined, { numeric: true }) || (a.year || '').localeCompare(b.year || '');
const SORTS = {
  title: byTitle,
  added: (a, b) => b.added.localeCompare(a.added),
  yearDown: (a, b) => (b.year || '0').localeCompare(a.year || '0') || byTitle(a, b),
  yearUp: (a, b) => (a.year || '9999').localeCompare(b.year || '9999') || byTitle(a, b),
  shelf: (a, b) => (!a.shelf - !b.shelf) || a.shelf.localeCompare(b.shelf, undefined, { numeric: true }) || byTitle(a, b),
};
const NO_SHELF = '\u0000none';

function fillSelect(id, first, values, extra) {
  const s = $(id), had = s.value;
  s.replaceChildren(h('option', { value: '' }, first), ...values.map(v => h('option', { value: v }, v)), ...(extra ? [h('option', { value: extra[0] }, extra[1])] : []));
  s.value = [...s.options].some(o => o.value === had) ? had : '';
}
const uniqueSorted = values => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

function drawHome() {
  const all = [...movies.values()];
  fillSelect('fGenre', 'All genres', uniqueSorted(all.flatMap(m => listOf(m.genre))));
  fillSelect('fShelf', 'All shelves', uniqueSorted(all.map(m => m.shelf)), all.some(m => !m.shelf) && [NO_SHELF, 'No shelf set']);
  drawGrid();
}
function drawGrid() {
  const words = find.plain($('search').value).split(' ').filter(Boolean);
  const [format, genre, shelf, ripped] = ['fFormat', 'fGenre', 'fShelf', 'fRipped'].map(id => $(id).value);
  const shown = [...movies.values()].filter(m =>
    (!format || m.format === format) && (!genre || listOf(m.genre).includes(genre))
    && (!shelf || (shelf === NO_SHELF ? !m.shelf : m.shelf === shelf)) && (!ripped || m.ripped === (ripped === 'yes'))
    && (!words.length || (text => words.every(w => text.includes(w)))(find.plain([m.title, m.year, m.format, m.cast, m.genre, m.shelf, m.notes, m.barcode].join(' ')))))
    .sort(SORTS[$('sort').value] || byTitle);
  const active = [format, genre, shelf, ripped].filter(Boolean).length;
  $('openFilters').textContent = active ? `Sort & filter (${active})` : 'Sort & filter';
  $('clearFilters').disabled = !active;
  $('count').textContent = !movies.size ? '' : shown.length === movies.size ? String(movies.size) : `${shown.length} of ${movies.size}`;
  watcher.disconnect();
  $('grid').replaceChildren(...shown.map(m => h('button', { className: 'item', onclick: () => openDetail(m.id) },
    caseFor(m, true), h('b', {}, m.title), h('small', {}, m.year))));
  $('empty').hidden = shown.length > 0;
  if (!shown.length) $('empty').replaceChildren(...(movies.size
    ? [h('h2', {}, 'Nothing matches'), h('p', {}, 'Try a different search, or clear the filters.')]
    : [h('h2', {}, 'No movies yet'), h('p', {}, 'Scan the barcode on a DVD or Blu-ray case to add your first one.'),
      settings.key ? '' : h('p', {}, 'Add your TMDB key first to get posters and movie info.'),
      settings.key ? '' : h('button', { onclick: openSettings }, 'Open Settings')].filter(Boolean)));
}
$('search').oninput = drawGrid;
for (const id of ['fFormat', 'fGenre', 'fShelf', 'fRipped']) $(id).onchange = drawGrid;
$('sort').onchange = () => { drawGrid(); db.setSetting('sort', $('sort').value).catch(() => {}); };
$('openFilters').onclick = () => {
  $('filters').hidden = !$('filters').hidden;
  $('openFilters').setAttribute('aria-expanded', String(!$('filters').hidden));
};
$('clearFilters').onclick = () => { for (const id of ['fFormat', 'fGenre', 'fShelf', 'fRipped']) $(id).value = ''; drawGrid(); };
for (const b of document.querySelectorAll('[data-home]')) b.onclick = () => show('home');

/* ---------- scanning ---------- */

let stream = null, scanRun = 0, detector;
function stopCamera() {
  scanRun++;
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
  $('video').srcObject = null;
}
function getDetector() {
  if (detector) return detector;
  const { BarcodeDetector, prepareZXingModule } = window.BarcodeDetectionAPI;
  prepareZXingModule({ overrides: { locateFile: (p, prefix) => p.endsWith('.wasm') ? new URL('lib/zxing_reader.wasm', document.baseURI).href : prefix + p } });
  return detector = new BarcodeDetector({ formats: ['upc_a', 'ean_13'] });
}
function openScan() {
  show('scan');
  $('code').value = '';
  startCamera();
}
function cameraOff(text, bad) {
  stopCamera();
  $('cam').hidden = true;
  $('scanAgain').hidden = false;
  say('scanMsg', text, bad);
}
async function startCamera() {
  stopCamera();
  const me = scanRun, v = $('video');
  $('scanAgain').hidden = true;
  $('cam').hidden = false;
  say('scanMsg', 'Starting the camera…');
  let s;
  try {
    s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  } catch (e) {
    if (me === scanRun) cameraOff(e.name === 'NotAllowedError'
      ? 'The camera is not allowed for this app. Allow it when the phone asks, or type the barcode number below.'
      : 'The camera could not start. Close other apps that use it, or type the barcode number below.', true);
    return;
  }
  if (me !== scanRun) return s.getTracks().forEach(t => t.stop());
  stream = s;
  v.srcObject = s;
  await v.play().catch(() => {});
  if (me !== scanRun) return;
  say('scanMsg', 'Fit the barcode inside the yellow box.');
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  let last = '';
  while (me === scanRun) {
    if (v.videoWidth && v.clientHeight) {
      // Read only the part of the picture that shows on screen.
      const box = v.clientWidth / v.clientHeight, vw = v.videoWidth, vh = v.videoHeight;
      const w = Math.min(vw, vh * box), t = Math.min(vh, vw / box);
      canvas.width = w; canvas.height = t;
      ctx.drawImage(v, (vw - w) / 2, (vh - t) / 2, w, t, 0, 0, canvas.width, canvas.height);
      let found;
      try { found = await getDetector().detect(canvas); }
      catch (e) { if (me === scanRun) cameraOff('The scanner could not start. Type the barcode number below.', true); return; }
      if (me !== scanRun) return;
      const hit = found.map(f => f.rawValue).find(find.validCode);
      // Two matching reads in a row guard against a misread.
      if (hit && hit === last) return gotCode(find.tidyCode(hit));
      if (hit) last = hit;
    }
    await new Promise(r => setTimeout(r, 60));
  }
}
$('scanBtn').onclick = $('ownedScan').onclick = openScan;
$('scanAgain').onclick = startCamera;
$('codeForm').onsubmit = e => {
  e.preventDefault();
  const code = $('code').value.replace(/\D/g, '');
  if (!find.validCode(code)) return say('scanMsg', 'That is not a complete barcode. Check for a missing or wrong digit.', true);
  gotCode(find.tidyCode(code));
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'scan' && stream) cameraOff('The camera stopped while the app was in the background.');
});

/* ---------- already own it ---------- */

const describe = m => [m.title, m.year && `(${m.year})`].filter(Boolean).join(' ');
const sameCode = code => code ? [...movies.values()].filter(m => m.barcode === code).sort(byTitle) : [];
const sameMovie = c => [...movies.values()].filter(m => m.id !== c.id && (
  (c.tmdbId && m.tmdbId === c.tmdbId && m.tmdbKind === c.tmdbKind)
  || (find.plain(m.title) && find.plain(m.title) === find.plain(c.title) && (!m.year || !c.year || m.year === c.year))));
const copies = list => list.map(m => [m.format, m.shelf].filter(Boolean).join(', ') || 'no format set').join('; ');

function gotCode(code) {
  const have = sameCode(code);
  if (!have.length) return openMatch({ barcode: code, lookUp: true });
  show('owned');
  $('ownedMsg').textContent = have.length === 1 ? `Barcode ${code} is in your collection as:` : `Barcode ${code} is a set of ${have.length} in your collection:`;
  $('ownedList').replaceChildren(...have.map(m => h('button', { className: 'hit', onclick: () => openDetail(m.id) },
    caseFor(m), h('div', {}, h('b', {}, m.title), h('small', {}, [m.year, m.format].filter(Boolean).join(' · ')), h('small', {}, m.shelf)))));
  $('ownedBox').onclick = () => openMatch({ barcode: code, like: have[0] });
  // A second copy starts from the first one, so there is nothing to look up again.
  $('ownedCopy').hidden = have.length > 1;
  $('ownedCopy').onclick = async () => {
    const here = ticket(), image = await db.getImage(have[0].id);
    if (here()) openEdit({ ...have[0], id: '', added: '', shelf: '', ripped: false, notes: '' }, image && { type: image.type, data: image.data });
  };
}

/* ---------- finding the movie ---------- */

let adding = {};      // what is known about the case being added
let searchRun = 0;
function openMatch(from) {
  adding = { barcode: '', format: '', season: '', year: '', title: '', ...from };
  if (adding.like) Object.assign(adding, { format: adding.like.format, shelf: adding.like.shelf, ripped: adding.like.ripped });
  show('match');
  $('matchCode').textContent = adding.barcode ? 'Barcode ' + adding.barcode : '';
  $('query').value = adding.title;
  $('matchList').replaceChildren();
  $('matchKey').hidden = true;
  say('matchMsg', adding.like ? 'Type the title of the next movie in the box set.' : adding.barcode ? '' : 'Type the title of the movie or show.');
  if (adding.lookUp) lookUpCode();
  else $('query').focus();
}
async function lookUpCode() {
  const here = ticket(), run = ++searchRun, current = () => here() && run === searchRun;
  if (!settings.relay) return say('matchMsg', 'Got the barcode. Type the title to find the movie.');
  say('matchMsg', 'Looking up the barcode…');
  let raw;
  try { raw = await find.barcodeTitle(settings.relay, adding.barcode); }
  catch (e) { if (current()) say('matchMsg', e.message, true); return; }
  if (!current()) return;
  if (!raw) return say('matchMsg', 'UPCitemdb does not know this barcode. Type the title instead.');
  const listing = find.readListing(raw);
  Object.assign(adding, listing);
  $('query').value = listing.title;
  search(listing);
}
async function search(listing) {
  const here = ticket(), run = ++searchRun, current = () => here() && run === searchRun;
  $('matchList').replaceChildren();
  $('matchKey').hidden = true;
  say('matchMsg', `Searching for “${listing.title}”…`);
  let found;
  try { found = await find.searchTitles(settings.key, listing); }
  catch (e) {
    if (!current()) return;
    $('matchKey').hidden = e.kind !== 'key';
    return say('matchMsg', e.message, true);
  }
  if (!current()) return;
  if (!found.length) return say('matchMsg', `No matches for “${listing.title}”. Try a different title, or fill in the details yourself.`);
  say('matchMsg', 'Tap the right one.');
  $('matchList').replaceChildren(...found.map(c => {
    const own = sameMovie(c);
    return h('button', { className: 'hit', onclick: () => choose(c) },
      picture('No poster', c.posterPath && find.posterURL(c.posterPath, 'w154')),
      h('div', {}, h('b', {}, c.title), h('small', {}, [c.year, c.kind === 'tv' ? 'TV show' : ''].filter(Boolean).join(' · ')),
        own.length ? h('em', {}, `You own this: ${copies(own)}`) : null, h('small', {}, c.plot)));
  }));
}
$('matchForm').onsubmit = e => {
  e.preventDefault();
  const title = $('query').value.trim();
  if (!title) return say('matchMsg', 'Type a title first.', true);
  $('query').blur();
  // A title typed by hand no longer goes with the listing's year.
  if (title !== adding.title) adding.year = '';
  search({ title, year: adding.year, season: adding.season });
};
$('matchKey').onclick = () => openSettings();
$('typeBtn').onclick = () => openMatch({});

const blank = () => ({
  id: '', barcode: adding.barcode || '', title: '', year: '', format: adding.format || settings.lastFormat || 'DVD',
  posterSource: '', posterPath: '', tmdbId: null, tmdbKind: '', plot: '', cast: '', runtime: null, genre: '',
  shelf: adding.shelf ?? settings.lastShelf ?? '', ripped: !!adding.ripped, notes: '',
});
$('byHand').onclick = () => openEdit({ ...blank(), title: $('query').value.trim(), year: adding.year }, null, true);

async function choose(c) {
  const here = ticket();
  searchRun++;
  for (const b of $('matchList').children) b.disabled = true;
  say('matchMsg', `Getting the details for ${c.title}…`);
  let info;
  try { info = await find.movieDetails(settings.key, c.kind, c.tmdbId); }
  catch (e) {
    if (!here()) return;
    for (const b of $('matchList').children) b.disabled = false;
    return say('matchMsg', e.message, true);
  }
  if (!here()) return;
  const movie = { ...blank(), ...info, posterSource: info.posterPath ? 'tmdb' : '' };
  if (c.kind === 'tv' && adding.season) movie.title += ': ' + adding.season;
  openEdit(movie, null);
  if (info.posterPath) loadTmdbPoster();
}

/* ---------- add and edit ---------- */

let draft, draftImage, draftURL, posterJob, before;
const FIELDS = { eTitle: 'title', eShelf: 'shelf', eNotes: 'notes', eYear: 'year', eRuntime: 'runtime', eGenre: 'genre', eCast: 'cast', ePlot: 'plot', eBarcode: 'barcode' };

// image: { type, data } for a new picture, null for none, undefined to keep the saved one.
async function openEdit(movie, image, openInfo) {
  draft = { ...movie };
  draftImage = image;
  posterJob = null;
  show('edit');
  const isNew = !draft.id;
  $('editTitle').textContent = isNew ? 'Add movie' : 'Edit movie';
  $('addMore').hidden = !isNew;
  $('saveBox').hidden = !draft.barcode;
  $('eMore').open = !!openInfo || !isNew;
  for (const [id, key] of Object.entries(FIELDS)) $(id).value = draft[key] ?? '';
  for (const r of $('editForm').elements.format) r.checked = r.value === draft.format;
  $('eRipped').checked = draft.ripped;
  $('shelves').replaceChildren(...uniqueSorted([...movies.values()].map(m => m.shelf)).map(value => h('option', { value })));
  say('editMsg', '');
  drawOwned();
  before = snapshot();
  if (image !== undefined) return drawPoster(image && toURL(image));
  drawPoster('');
  const mine = draft, url = await pictureFor(movie).catch(() => '');
  if (draft === mine && draftImage === undefined) drawPoster(url);
}
const readForm = () => ({
  ...Object.fromEntries(Object.entries(FIELDS).map(([id, key]) => [key, $(id).value.trim()])),
  format: $('editForm').elements.format.value, ripped: $('eRipped').checked,
});
const snapshot = () => JSON.stringify([readForm(), draft.posterSource === 'own' && draftImage?.data.byteLength]);
function drawOwned() {
  const own = sameMovie({ ...draft, title: $('eTitle').value, year: $('eYear').value.trim() });
  $('editOwned').hidden = !own.length || !!draft.id;
  $('editOwned').textContent = own.length ? `You already own this: ${copies(own)}. Saving adds another copy.` : '';
}
$('eTitle').oninput = $('eYear').oninput = drawOwned;
function drawPoster(url, message) {
  if (draftURL && draftURL !== url && ![...pictures.values()].includes(draftURL)) URL.revokeObjectURL(draftURL);
  draftURL = url || '';
  $('editPoster').replaceChildren(h('span', { className: 'case' }, picture(message || 'No picture', url)));
  $('tmdbPoster').hidden = !draft.posterPath || draft.posterSource === 'tmdb';
  $('noPoster').hidden = !draft.posterSource;
}
function loadTmdbPoster() {
  draft.posterSource = 'tmdb';
  draftImage = null;
  drawPoster('', 'Loading…');
  const mine = draft;
  const job = posterJob = find.fetchPoster(draft.posterPath).then(image => {
    if (draft !== mine || posterJob !== job) return;
    draftImage = image;
    drawPoster(toURL(image));
  }, () => { if (draft === mine && posterJob === job) drawPoster('', 'Poster will load later'); });
}
$('tmdbPoster').onclick = loadTmdbPoster;
$('noPoster').onclick = () => { posterJob = null; draft.posterSource = ''; draftImage = null; drawPoster(''); };
$('photoBtn').onclick = () => $('photo').click();
$('photo').onchange = async () => {
  const file = $('photo').files[0], mine = draft;
  $('photo').value = '';
  if (!file) return;
  try {
    const image = await shrink(file);
    if (draft !== mine) return;
    posterJob = null;
    draft.posterSource = 'own';
    draftImage = image;
    drawPoster(toURL(image));
    say('editMsg', '');
  } catch (e) { say('editMsg', 'That picture could not be opened. Try another one.'); }
};
// Phone photos are several megabytes each. 900 pixels is plenty here and keeps backups small.
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = h('img', { src: url });
    await img.decode();
    const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = h('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', .82));
    return { type: 'image/jpeg', data: await blob.arrayBuffer() };
  } finally { URL.revokeObjectURL(url); }
}
$('editCancel').onclick = async () => {
  const mine = draft;
  if (snapshot() !== before && !await ask('Leave without saving?', 'What you typed on this screen will be lost.', 'Leave', 'Keep editing')) return;
  if (draft !== mine || screen !== 'edit') return;
  draft.id ? openDetail(draft.id) : show('home');
};
// The keyboard's return key closes the keyboard instead of saving early.
$('editForm').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } };

let saving = false;
$('editForm').onsubmit = async e => {
  e.preventDefault();
  if (saving) return;
  const next = e.submitter?.value || 'done', typed = readForm(), isNew = !draft.id;
  const code = typed.barcode.replace(/\D/g, '');
  const wrong = !typed.title ? ['eTitle', 'Add a title before saving.']
    : typed.year && !/^(18|19|20)\d\d$/.test(typed.year) ? ['eYear', 'The year needs four digits, such as 1999.']
    : typed.runtime && !/^\d{1,4}$/.test(typed.runtime) ? ['eRuntime', 'The runtime needs to be a number of minutes.']
    : typed.barcode && !find.validCode(code) ? ['eBarcode', 'The barcode has a missing or wrong digit. Fix it or clear it.'] : null;
  if (wrong) {
    if ($('eMore').contains($(wrong[0]))) $('eMore').open = true;
    say('editMsg', wrong[1]);
    return $(wrong[0]).focus();
  }
  saving = true;
  try {
    const movie = {
      ...draft, ...typed, barcode: find.tidyCode(code), runtime: typed.runtime ? Number(typed.runtime) : null,
      id: draft.id || crypto.randomUUID(), added: draft.added || now(), changed: now(),
    };
    await db.saveMovie(movie, draftImage);
    movies.set(movie.id, movie);
    if (draftImage !== undefined) forget(movie.id);
    if (isNew) {
      settings.lastFormat = movie.format;
      settings.lastShelf = movie.shelf;
      db.setSetting('lastFormat', movie.format).catch(() => {});
      db.setSetting('lastShelf', movie.shelf).catch(() => {});
    }
    keepStorage();
    toast(isNew ? `Added ${movie.title}` : 'Saved');
    if (next === 'scan') openScan();
    else if (next === 'box') openMatch({ barcode: movie.barcode, like: movie });
    else openDetail(movie.id);
  } catch (err) { say('editMsg', storageTrouble(err)); }
  finally { saving = false; }
};

/* ---------- one movie ---------- */

function openDetail(id) {
  const m = movies.get(id);
  if (!m) return show('home');
  show('detail');
  const row = (name, value) => value ? h('div', {}, h('dt', {}, name), h('dd', {}, value)) : null;
  const inBox = sameCode(m.barcode).filter(x => x.id !== id);
  const ripped = h('input', { type: 'checkbox', checked: m.ripped });
  ripped.onchange = async () => {
    const changed = { ...movies.get(id), ripped: ripped.checked, changed: now() };
    try { await db.saveMovie(changed); movies.set(id, changed); }
    catch (e) { ripped.checked = !ripped.checked; toast(storageTrouble(e)); }
  };
  const hours = m.runtime ? [Math.floor(m.runtime / 60) && `${Math.floor(m.runtime / 60)} hr`, m.runtime % 60 && `${m.runtime % 60} min`].filter(Boolean).join(' ') : '';
  $('dBody').replaceChildren(
    h('div', { className: 'hero' }, caseFor(m), h('div', {}, h('h1', { tabIndex: -1 }, m.title),
      h('p', { className: 'soft' }, [m.year, hours].filter(Boolean).join(' · ')), h('p', { className: 'soft' }, m.genre),
      h('p', {}, m.shelf || 'No shelf set'))),
    h('label', { className: 'switch' }, ripped, h('span', {}, 'Ripped to server')),
    h('dl', {}, ...[row('Notes', m.notes), row('Plot', m.plot), row('Cast', m.cast), row('Barcode', m.barcode),
      row('Added', new Date(m.added).toLocaleDateString(undefined, { dateStyle: 'medium' }))].filter(Boolean)),
    ...(inBox.length ? [h('h2', {}, 'Also under this barcode'), h('div', { className: 'list' }, ...inBox.map(x =>
      h('button', { className: 'hit', onclick: () => openDetail(x.id) }, caseFor(x), h('div', {}, h('b', {}, x.title), h('small', {}, x.year)))))] : []));
  $('dBox').hidden = !m.barcode;
  $('dBox').onclick = () => openMatch({ barcode: m.barcode, like: movies.get(id) });
  $('dEdit').onclick = () => openEdit(movies.get(id), undefined);
  $('dDelete').onclick = async () => {
    if (!await ask(`Delete ${describe(m)}?`, 'This removes it from this phone. Only a backup can bring it back.', 'Delete')) return;
    try { await db.removeMovie(id); } catch (e) { return toast(storageTrouble(e)); }
    movies.delete(id);
    forget(id);
    toast('Deleted');
    show('home');
  };
}

/* ---------- settings and backup ---------- */

let backupFile = null;
async function keepStorage() {
  try { return await navigator.storage.persisted() || await navigator.storage.persist(); } catch (e) { return false; }
}
function drawBackupInfo() {
  const last = settings.lastBackup;
  $('backupInfo').textContent = last
    ? `Last backup: ${new Date(last.when).toLocaleDateString(undefined, { dateStyle: 'medium' })}, ${last.count} ${last.count === 1 ? 'movie' : 'movies'}. You have ${movies.size} now.`
    : 'Your movies are only on this phone. Export a backup now and then, and keep the file in iCloud Drive or on your PC.';
}
function openSettings() {
  show('settings');
  $('key').value = settings.key || '';
  $('relay').value = settings.relay || '';
  for (const id of ['keyMsg', 'relayMsg', 'backupMsg']) say(id, '');
  backupFile = null;
  $('export').hidden = false;
  $('shareBackup').hidden = true;
  $('export').disabled = !movies.size;
  drawBackupInfo();
  keepStorage().then(kept => {
    $('storageInfo').textContent = kept ? 'The phone has agreed to keep this app’s storage.' : 'The phone has not promised to keep this app’s storage, so backups matter.';
  });
}
$('openSettings').onclick = openSettings;

$('keyForm').onsubmit = async e => {
  e.preventDefault();
  const key = $('key').value.trim(), here = ticket();
  $('key').blur();
  try { await db.setSetting('key', key); } catch (err) { return say('keyMsg', storageTrouble(err), true); }
  settings.key = key;
  if (!key) return say('keyMsg', 'Key removed.');
  say('keyMsg', 'Testing the key…');
  try { await find.checkKey(key); if (here()) say('keyMsg', 'The key works.'); }
  catch (err) { if (here()) say('keyMsg', err.kind === 'network' ? 'Key saved, but it could not be tested. ' + err.message : err.message, true); }
};
$('relayForm').onsubmit = async e => {
  e.preventDefault();
  $('relay').blur();
  let relay = $('relay').value.trim();
  if (relay && !/^[a-z]+:\/\//i.test(relay)) relay = 'https://' + relay;
  if (relay && !(URL.canParse(relay) && relay.toLowerCase().startsWith('https://'))) return say('relayMsg', 'That is not a full web address. It should start with https://', true);
  try { await db.setSetting('relay', relay); } catch (err) { return say('relayMsg', storageTrouble(err), true); }
  settings.relay = $('relay').value = relay;
  say('relayMsg', relay ? 'Saved. Scan a movie to try it.' : 'Relay removed.');
};

$('export').onclick = async () => {
  const here = ticket();
  $('export').disabled = true;
  say('backupMsg', 'Preparing the backup…');
  try {
    const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const file = new File([await writeBackup([...movies.values()], db.getImage)], `my-movies-${day}.json`, { type: 'application/json' });
    if (!here()) return;
    backupFile = { file, count: movies.size };
    // iOS opens its Save sheet only straight from a tap, so saving is a second button.
    $('export').hidden = true;
    $('shareBackup').hidden = false;
    say('backupMsg', `Ready: ${movies.size} ${movies.size === 1 ? 'movie' : 'movies'}, ${(file.size / 1e6).toFixed(1)} MB. Tap the button, then choose Save to Files.`);
  } catch (e) { say('backupMsg', `The backup could not be made (${e.message}). Try again.`, true); }
  $('export').disabled = !movies.size;
};
$('shareBackup').onclick = async () => {
  const { file, count } = backupFile;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); }
    catch (e) { return say('backupMsg', e.name === 'AbortError' ? 'The backup was not saved.' : `The backup could not be saved (${e.message}). Try again.`, true); }
  } else {
    const a = h('a', { href: URL.createObjectURL(file), download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  settings.lastBackup = { when: now(), count };
  db.setSetting('lastBackup', settings.lastBackup).catch(() => {});
  $('export').hidden = false;
  $('shareBackup').hidden = true;
  say('backupMsg', 'Backup handed over. Check that the file is where you saved it.');
  drawBackupInfo();
};
$('import').onclick = () => $('importFile').click();
$('importFile').onchange = async () => {
  const file = $('importFile').files[0];
  $('importFile').value = '';
  if (!file) return;
  say('backupMsg', 'Reading the backup…');
  let backup;
  try { backup = readBackup(await file.text()); } catch (e) { return say('backupMsg', e.message, true); }
  const added = backup.entries.filter(x => !movies.has(x.movie.id));
  const newer = backup.entries.filter(x => movies.has(x.movie.id) && x.movie.changed > movies.get(x.movie.id).changed);
  if (!added.length && !newer.length) return say('backupMsg', `Nothing to import. This phone already has everything in that backup (${backup.entries.length}).`);
  say('backupMsg', '');
  const parts = [added.length && `add ${added.length}`, newer.length && `update ${newer.length}`].filter(Boolean).join(' and ');
  if (!await ask('Import this backup?', `It will ${parts}. Nothing on this phone will be deleted, and newer changes here are kept.`, 'Import')) return;
  try { await db.importMovies([...added, ...newer]); } catch (e) { return say('backupMsg', storageTrouble(e), true); }
  for (const { movie } of [...added, ...newer]) { movies.set(movie.id, movie); forget(movie.id); }
  keepStorage();
  $('export').disabled = !movies.size;
  drawBackupInfo();
  say('backupMsg', `Import finished: ${added.length} added, ${newer.length} updated.`);
};

/* ---------- start ---------- */

async function start() {
  $('tabWarning').hidden = standalone || !/iPhone|iPad|iPod/.test(navigator.userAgent);
  try {
    for (const m of await db.allMovies()) movies.set(m.id, m);
    for (const key of ['key', 'relay', 'sort', 'lastFormat', 'lastShelf', 'lastBackup']) settings[key] = await db.getSetting(key);
  } catch (e) {
    $('empty').hidden = false;
    $('empty').replaceChildren(h('h2', {}, 'Your movies could not be opened'), h('p', {}, `Close the app and open it again. Nothing has been deleted. (${e?.message || e})`));
    for (const id of ['scanBtn', 'typeBtn', 'openSettings']) $(id).disabled = true;
    return;
  }
  if (SORTS[settings.sort]) $('sort').value = settings.sort;
  drawHome();
  if (movies.size) keepStorage();
}
start();

if ('serviceWorker' in navigator) {
  const hadOne = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadOne) location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const offer = () => {
      if (!reg.waiting || !navigator.serviceWorker.controller) return;
      $('update').hidden = false;
      $('update').onclick = () => reg.waiting?.postMessage('update');
    };
    offer();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offer));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
