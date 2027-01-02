// The game: builds a yard, hides the eggs fairly, and runs the hunt.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  // Reduce Motion (or Windows animations off) calms the eggs, clouds and butterfly. The weather always moves: it is what those levels are about.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAVE = 'easter-egg-hunt-6', PREFS = 'easter-egg-options';
  const LAYOUT = 2; // raise this when the same seed would hide the eggs elsewhere: a saved game then keeps its level and points but gets fresh eggs

  // ---------- Rules. Change the numbers here to tune the game. ----------
  const RULES = { eggs: 12, win: 1, bonusWin: 2, guess: 1, wrongTap: 1,
    noHints: 1, timed: 1, noCount: 1, // extra for clearing a level without a hint, with the timer on, and with the egg count hidden
    quick: 1, quickTime: 2, quickFrom: 3 }; // eggs found less than `quickTime` seconds apart: from the 3rd in a row, each one pays
  const EASY_HINTS = 2; // free on every Easy level. Easy, like Freeplay, pays no points and has no prizes or records.
  // What a hint costs: the first price, how much each one bought adds, and how much a level cleared without a hint takes off. Never below the first price.
  const HINT = { first: 2, up: 2, down: 2 };
  // On timed levels a record time doubles what the level paid. There is one record for each place.
  // Hardness runs from 0 to 10. A game starts at 0 and climbs slowly: `climb` for each level won, twice that for
  // winning it quickly with no hints, and back down by `ease` after a level that went badly. Easy games stay at 0.
  const PACE = { climb: .25, ease: .5, top: 10 };
  const EGG_LEVELS = [['Easiest', 0], ['Easy', 2.5], ['Medium', 5], ['Hard', 7.5], ['Hardest', 10]]; // the choices in Freeplay
  // Egg sizes, largest first. Every level mixes about three of them: the larger ones when it is easy, the smaller ones when it is hard.
  const SIZES = [1.4, 1.2, 1, .84, .7];
  // ---------- Phones play sideways ----------
  // Android can lock the screen sideways once the game is full screen. iPhones allow neither on a web page. So on any phone
  // held upright, the whole page is drawn turned a quarter, which also works when the phone's own rotation is switched off.
  const phone = () => matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 600;
  let side = false; // the page is drawn turned
  // Safari can report a height that includes the part under its bars, so the part that really shows counts.
  const high = () => { const v = window.visualViewport; return v && v.scale < 1.01 ? Math.min(innerHeight, Math.round(v.height)) : innerHeight; };
  const wide = () => side ? high() : innerWidth, tall = () => side ? innerWidth : high(); // use these, never innerWidth and innerHeight
  const onPage = (x, y) => side ? { x: y, y: innerWidth - x } : { x, y }; // from a place on the screen to a place on the page
  const sizeRules = [...document.querySelectorAll('style')].flatMap(s => [...s.sheet.cssRules]).filter(r => r.media && /(width|height)/.test(r.media.mediaText)).map(r => ({ r, text: r.media.mediaText }));
  function turnPage() {
    side = phone() && innerHeight > innerWidth;
    const root = document.documentElement; root.classList.toggle('side', side);
    root.style.setProperty('--vw', wide() / 100 + 'px'); root.style.setProperty('--vh', tall() / 100 + 'px');
    // The browser checks size rules against the upright screen, so for a turned page they are worked out here.
    for (const { r, text } of sizeRules) {
      const fits = [...text.matchAll(/(min|max)-(width|height):\s*([\d.]+)px/g)].every(([, m, d, n]) => { const v = d === 'width' ? wide() : tall(); return m === 'min' ? v >= +n : v <= +n; });
      const want = side ? fits ? 'all' : 'not all' : text; if (r.media.mediaText !== want) r.media.mediaText = want;
    }
    if (!side) $('turn').hidden = true;
  }
  // Browsers go full screen only from a tap, so any tap does it, also after leaving full screen. iPhones can't, and get a tip instead.
  const canFill = () => phone() && document.fullscreenEnabled && !matchMedia('(display-mode:fullscreen)').matches;
  async function fillScreen(e) {
    if (e.target.closest && e.target.closest('a') || document.fullscreenElement || !canFill()) return;
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { /* the page stays drawn sideways */ }
  }
  addEventListener('click', fillScreen, true);
  const needsTip = () => /iPhone|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode:standalone)').matches;

  const lerp = (a, b, t) => a + (b - a) * t;

  // After this many normal levels comes one bonus level. Each place has its own list, played in order,
  // and the last one repeats. `power` (0 to 1) is how wild it is.
  const BONUS_AFTER = 4;
  const BONUS = { backyard: [
    { name: 'light rain',      kind: 'rain',      power: .2 },
    { name: 'heavy rain',      kind: 'rain',      power: .8 },
    { name: 'windy rain',      kind: 'windrain',  power: .3 },
    { name: 'thunderstorm',    kind: 'storm',     power: .5 },
    { name: 'very windy rain', kind: 'windrain',  power: .85 },
    { name: 'windy storm',     kind: 'windstorm', power: .8 },
    { name: 'snow',            kind: 'snow',      power: .25 },
    { name: 'heavy snow',      kind: 'heavysnow', power: .85 },
    { name: 'blizzard',        kind: 'blizzard',  power: 1 },
  ], livingroom: [
    { name: 'power failure',       kind: 'outage',      power: .5 },
    { name: 'party mess',          kind: 'party',       power: .5 },
    { name: 'flood',               kind: 'flood',       power: .6 },
    { name: 'party power failure', kind: 'partyoutage', power: .5 },
    { name: 'storm power cut',     kind: 'stormcut',    power: .6 },
    { name: 'flooded party',       kind: 'partyflood',  power: .6 },
    { name: 'darker storm',        kind: 'blackout',    power: .6 },
    { name: 'flashlight night',    kind: 'torch',       power: .5 },
    { name: 'flashlight party',    kind: 'partytorch',  power: .5 },
  ] };
  BONUS.construction = BONUS.backyard; // the same weather
  BONUS.store = [ // like the living room, with far too many signs in place of the party
    { name: 'power failure',       kind: 'outage',      power: .5 },
    { name: 'sign overload',       kind: 'party',       power: .5 },
    { name: 'ball spill',          kind: 'balls',       power: .5 },
    { name: 'signs, no power',     kind: 'partyoutage', power: .5 },
    { name: 'storm power cut',     kind: 'stormcut',    power: .6 },
    { name: 'ball spill sale',     kind: 'partyballs',  power: .5 },
    { name: 'darker storm',        kind: 'blackout',    power: .6 },
    { name: 'flashlight night',    kind: 'torch',       power: .5 },
    { name: 'flashlight signs',    kind: 'partytorch',  power: .5 },
  ];
  const NORMAL = { backyard: 'sun', livingroom: 'room', construction: 'sun', store: 'room' };
  const withParty = (wx, p) => ({ ...wx, party: true, balloons: lerp(4, 9, p) });
  // drops: how many fall. wind: how far they slant. color: how much color is left.
  // shade: how dark it gets. puddles and leaves: how many.
  const KINDS = {
    sun:       () => ({ base: 'sun', drops: 0, wind: 0, color: 1, shade: 0 }),
    rain:      p => ({ base: 'rain', drops: lerp(45, 210, p), wind: .08, color: lerp(.85, .42, p), shade: lerp(.04, .28, p), puddles: lerp(.4, 1.4, p) }),
    windrain:  p => ({ base: 'rain', drops: lerp(110, 260, p), wind: lerp(.5, 1.15, p), color: lerp(.72, .36, p), shade: lerp(.12, .32, p), puddles: lerp(.7, 1.4, p), leaves: lerp(8, 26, p) }),
    storm:     p => ({ base: 'storm', drops: lerp(140, 240, p), wind: .25, color: lerp(.55, .35, p), shade: lerp(.46, .56, p), puddles: 1.2, lightning: true }),
    windstorm: p => ({ base: 'storm', drops: lerp(190, 300, p), wind: lerp(.7, 1.2, p), color: lerp(.5, .3, p), shade: lerp(.48, .58, p), puddles: 1.3, leaves: lerp(12, 28, p), lightning: true }),
    snow:      p => ({ base: 'snow', drops: lerp(70, 160, p), wind: lerp(.1, .3, p), color: lerp(.3, .15, p), shade: 1, depth: 0 }),
    heavysnow: p => ({ base: 'snow', drops: lerp(180, 290, p), wind: lerp(.25, .5, p), color: 0, shade: 1, depth: 1 }), // depth: how deeply everything is buried
    room:      () => ({ base: 'room', color: 1, shade: 0 }),
    outage:    p => ({ base: 'room', color: lerp(.85, .55, p), shade: lerp(.66, .8, p), dark: true, glow: .62 }),          // glow: how much window light reaches the floor
    stormcut:  p => ({ base: 'room', color: lerp(.6, .4, p), shade: lerp(.7, .8, p), dark: true, glow: .3, rain: 1, lightning: true }), // rain: how hard it rains outside the window
    blackout:  p => ({ ...KINDS.stormcut(p), color: lerp(.45, .3, p), shade: lerp(.9, .95, p), glow: .1 }),                  // almost nothing to see until the lightning
    party:     p => ({ base: 'room', color: 1, shade: 0, party: true, balloons: lerp(6, 14, p) }),
    flood:     p => ({ base: 'room', color: .9, shade: .1, rain: .7, water: lerp(20, 38, p), murk: lerp(.55, .74, p) }),          // water: how deep
    balls:     p => ({ base: 'room', color: 1, shade: 0, balls: lerp(.6, 1, p), bouncers: lerp(5, 10, p) }),                   // balls: how much of the floor they cover
    partyballs: p => withParty(KINDS.balls(p), p),
    torch:     p => ({ base: 'room', color: .9, shade: .97, dark: true, night: true, torch: lerp(.2, .14, p) }),                      // torch: size of the light
    partyoutage: p => withParty(KINDS.outage(p), p),
    partyflood:  p => withParty(KINDS.flood(p), p),
    partytorch:  p => withParty(KINDS.torch(p), p),
    blizzard:  () => ({ base: 'snow', drops: 600, wind: 4, color: 0, shade: 1, depth: 1, whiteout: true }),
  };
  // `step` is the place in the BONUS list, or -1 for a normal sunny yard.
  function levelFor({ h, step, place, free }) {
    const t = h / 10, bonus = BONUS[place][step], power = bonus && Math.min(1, Math.max(0, bonus.power + (free ? 0 : (h - 5) * .03))); // wilder when you are doing well
    const wx = KINDS[bonus ? bonus.kind : NORMAL[place]](power);
    return {
      ...wx, name: bonus ? bonus.name : 'sunny', bonus: !!bonus,
      // How much of each egg stays in view. Snow hides the colors, so it shows more of the shape.
      show: wx.base === 'snow' ? [lerp(.5, .4, t), lerp(.74, .64, t)] : [lerp(.42, .28, t), lerp(.68, .46, t)],
      match: Math.min(.95, t * 1.15),                 // how often an egg copies its hiding place
      seconds: Math.round(120 - 3 * h) + (bonus ? 30 : 0),
    };
  }
  const stepOf = (level, place) => level % (BONUS_AFTER + 1) ? -1 : Math.min(BONUS[place].length, level / (BONUS_AFTER + 1)) - 1;
  const specOf = (level, h) => ({ h, step: game.free ? game.step : game.easy ? -1 : stepOf(level, game.place), place: game.place, free: game.free });
  // After each yard: how much harder or easier the next one should be.
  function stepFor(won, share, misses, hints, secondsPerEgg) {
    if (won) return misses <= 2 && !hints && secondsPerEgg < 8 ? 2 : 1;
    return share >= .7 ? 0 : -1;
  }
  let game = null; // { mode, h, level, points, hints, misses, hinted, time, phase, picked }
  let place = 'backyard', scene = SCENES.backyard; // where the hunt is

  const cSky = $('sky'), cYard = $('yard'), cFx = $('fx');
  const ctxSky = cSky.getContext('2d'), ctxYard = cYard.getContext('2d'), ctxFx = cFx.getContext('2d');
  let yard = null;                       // the current round
  let view = { scale: 1, k: 1, x: 0, y: 0 }; // yard units to screen pixels
  let playing = false, paused = false, effects = [], clouds = [], flutter = null;

  // ---------- Building a yard ----------
  function newSize() {
    const shapeOf = Math.min(2.7, Math.max(.46, wide() / tall()));
    const area = shapeOf > 1.1 ? 1.55e6 : shapeOf > .8 ? 1.3e6 : 1.05e6;
    return [Math.round(Math.sqrt(area * shapeOf)), Math.round(Math.sqrt(area / shapeOf))];
  }

  function placeObjects(r, W, H, weather, wx) {
    const fence = scene.fenceBase(W, H), placed = [];
    for (const want of scene.plan(r, W, H, weather, wx)) {
      const obj = scene.kinds[want.kind](makeRng(r.seed()), wx); if (wx.balls) scene.spill(obj, makeRng(r.seed()));
      const flip = r.chance(.5) || obj.noFlip ? 1 : -1;
      for (let t = 0; t < 70; t++) {
        let y = fence + (H - fence) * r.range(want.from, want.to) + 6;
        y = Math.round(Math.min(y, H - 14)) + placed.length / 1000; // no two share the same depth
        const s = scene.size(y, W, H), hw = obj.hw * s, room = Math.min(hw * .9, W * .45);
        let x = r.range(room, W - room);
        if (want.x) x = W * r.range(...want.x);
        if (want.edge) x = r.chance(.5) ? r.range(.1, .24) * W : r.range(.76, .9) * W;
        const me = { kind: want.kind, x, y, s, flip, ...obj };
        if (placed.every(o => apart(me, o))) { placed.push(me); break; }
      }
    }
    return placed;
  }
  function apart(a, b) {
    const dx = Math.abs(a.x - b.x), small = scene.small.includes(a.kind) || scene.small.includes(b.kind);
    const wide = a.hw * a.s + b.hw * b.s, deep = a.hd * a.s + b.hd * b.s;
    if (dx < wide * .95 && Math.abs(a.y - b.y) < deep + 14) return false;
    // The one in front must not bury the one behind it.
    const [back, front] = a.y < b.y ? [a, b] : [b, a];
    const over = Math.min(back.x + back.hw * back.s, front.x + front.hw * front.s) - Math.max(back.x - back.hw * back.s, front.x - front.hw * front.s);
    if (over <= 0) return true;
    const rise = back.y - (front.y - front.top * front.s);
    const hides = (over / (2 * back.hw * back.s)) * Math.max(0, rise) / (back.top * back.s);
    return hides < (small ? .5 : .22);
  }

  // ---------- Hiding eggs ----------
  // Every picture layer also gets a small map of where it is solid. An egg's visible part
  // is found by checking each of its points against the maps of everything in front of it.
  const STEP = .5;
  function solidMap(layer) {
    const w = Math.ceil(layer.w * STEP), h = Math.ceil(layer.h * STEP);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d', { willReadFrequently: true });
    paintLayer(c, layer, STEP);
    const px = c.getImageData(0, 0, w, h).data, map = new Uint8Array(w * h);
    for (let i = 0; i < map.length; i++) map[i] = px[i * 4 + 3] > 90 ? 1 : 0;
    return { map, w, h };
  }
  function paintLayer(c, layer, k) { // draw with the layer's corner at 0,0
    const { obj } = layer;
    c.save(); c.scale(k, k); c.translate(obj.x - layer.x, obj.y - layer.y); c.scale(obj.s * obj.flip, obj.s);
    layer.draw(c); c.restore();
  }
  function makeLayers(objects) {
    const out = [];
    for (const obj of objects) for (const part of obj.layers) {
      let [x0, y0, x1, y1] = part.box.map((v, i) => v + (i < 2 ? -18 : 18)); // room for outlines
      if (obj.flip < 0) [x0, x1] = [-x1, -x0];
      out.push({ obj, draw: part.draw, depth: obj.y + part.dz * .0009, x: obj.x + x0 * obj.s, y: obj.y + y0 * obj.s, w: (x1 - x0) * obj.s, h: (y1 - y0) * obj.s });
    }
    out.sort((a, b) => a.depth - b.depth);
    for (const l of out) l.solid = solidMap(l);
    return out;
  }
  function isCovered(layers, x, y, depth) {
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (l.depth <= depth) return false;
      const px = ((x - l.x) * STEP) | 0, py = ((y - l.y) * STEP) | 0;
      if (x >= l.x && y >= l.y && px < l.solid.w && py < l.solid.h && l.solid.map[py * l.solid.w + px]) return true;
    }
    return false;
  }
  // The points of an egg that the player can see, and the share of the egg they make up.
  function look(egg, layers, W, H, topEdge) {
    const seen = [], cos = Math.cos(egg.tilt), sin = Math.sin(egg.tilt); let all = 0;
    for (let y = -28; y <= 28; y += 3.5) for (let x = -22; x <= 22; x += 3.5) {
      if (!insideEgg(x, y)) continue;
      all++;
      const wx = egg.x + (x * cos - y * sin) * egg.s, wy = egg.y + (x * sin + y * cos) * egg.s;
      if (wx < 6 || wx > W - 6 || wy < topEdge || wy > H - 6) continue;
      if (!isCovered(layers, wx, wy, egg.depth)) seen.push([wx, wy]);
    }
    return { seen, share: seen.length / all };
  }
  function hideEggs(r, objects, layers, W, H, topEdge, spec) {
    const lv = levelFor(spec), { h } = spec;
    const eggs = [], used = new Map(), least = spec.least || 0;
    // Objects take turns in a random order, whatever number of places they have, so no object is a sure thing.
    const order = [1, 2, 3].flatMap(perObject => r.shuffle([...objects]).flatMap(obj => r.shuffle([...obj.spots]).map(spot => ({ obj, spot, perObject }))));
    const sizeFor = spot => Math.max(least, Math.min(spot.big || 9, SIZES[Math.min(4, Math.max(0, Math.round(lerp(.5, 3.3, h / 10) + r.range(-1.2, 1.2))))]));
    for (const { obj, spot, perObject } of order) {
      if (eggs.length >= RULES.eggs) return eggs;
      if ((used.get(obj) || 0) >= perObject || eggs.some(e => e.spot === spot)) continue;
      const size = sizeFor(spot), s = obj.s * 1.02 * size, goal = r.range(lv.show[0] + .03, lv.show[1] - .05);
      const egg = { s, size, tilt: spot.tilt * obj.flip, spot };
      const bx = obj.x + spot.x * obj.s * obj.flip, by = obj.y + spot.y * obj.s - (spot.mid ? 0 : EGG.h / 2 * s);
      egg.depth = spot.dz === undefined ? obj.y + spot.y * obj.s : obj.y + spot.dz * .0009;
      let found = null;
      // Slide the egg out of its hiding place until enough of it shows.
      for (let d = 0, far = spot.max * Math.max(1, size); d <= far; d += 2) {
        egg.x = bx + spot.dx * d * obj.s * obj.flip; egg.y = by + spot.dy * d * obj.s;
        const v = look(egg, layers, W, H, topEdge);
        if (v.share >= goal) { if (v.share <= lv.show[1]) found = v; break; }
      }
      if (!found || eggs.some(e => Math.hypot(e.x - egg.x, e.y - egg.y) < 42 * (e.s + s))) continue;
      if (r.chance(lv.match)) egg.look = matchLook(r, spot.match || obj.match);
      else { // easy yards avoid the hiding place's colors, and the lawn's
        const clash = h < 3 ? [...obj.tones, ...scene.avoid] : [];
        egg.look = makeEggLook(r, r.pick(scene.eggs[r.pick(Object.keys(scene.eggs).filter(k => !clash.includes(k)))]));
      }
      egg.seen = found.seen; egg.share = found.share; egg.found = false; egg.where = obj.kind;
      eggs.push(egg); used.set(obj, (used.get(obj) || 0) + 1);
    }
    return eggs;
  }

  // The prize trophy hides the way the eggs do, after them, so it never changes where they are.
  function hideTrophy(r, objects, layers, W, H, topEdge, eggs, id) {
    for (const { obj, spot } of r.shuffle(objects.flatMap(obj => obj.spots.map(spot => ({ obj, spot }))))) {
      if (spot.big < .84 || eggs.some(e => e.spot === spot)) continue;
      const size = 1, s = obj.s * 1.02 * size, it = { trophy: id, s, size, spot, tilt: spot.tilt * obj.flip * .35, where: obj.kind, found: false };
      const bx = obj.x + spot.x * obj.s * obj.flip, by = obj.y + spot.y * obj.s - (spot.mid ? 0 : EGG.h / 2 * s);
      it.depth = spot.dz === undefined ? obj.y + spot.y * obj.s : obj.y + spot.dz * .0009;
      for (let d = 0; d <= spot.max; d += 2) {
        it.x = bx + spot.dx * d * obj.s * obj.flip; it.y = by + spot.dy * d * obj.s; const v = look(it, layers, W, H, topEdge);
        if (v.share >= .5) { if (v.share <= .8 && !eggs.some(e => Math.hypot(e.x - it.x, e.y - it.y) < 42 * (e.s + s))) return Object.assign(it, v); break; }
      }
    }
    return null; // no room: it stays in the queue for another level
  }

  const fresh = () => ({ h: 0, step: -1, place });
  function buildYard(seed, W, H, spec = fresh(), topEdge = hudEdge(W, H)) {
    scene = SCENES[spec.place];
    if (!spec.least) spec = { ...spec, least: Math.min(wide() / W, tall() / H) < .7 ? SIZES[3] : SIZES[4] }; // no tiny eggs on a small screen
    const wx = levelFor(spec), weather = wx.base;
    let best = null;
    for (let t = 0; t < 4; t++) {
      const r = makeRng(seed + t * 7919), groundSeed = r.seed();
      const objects = placeObjects(r, W, H, weather, wx), layers = makeLayers(objects);
      const eggs = hideEggs(r, objects, layers, W, H, topEdge, spec);
      const puddles = wx.puddles ? scene.puddles(makeRng(groundSeed + 3), W, H, wx.puddles) : [];
      const made = { seed, W, H, spec, wx, topEdge, weather, groundSeed, objects, layers, eggs, puddles };
      if (!best || eggs.length > best.eggs.length) best = made;
      if (eggs.length >= RULES.eggs) break;
    }
    best.trophy = spec.trophy ? hideTrophy(makeRng(seed + 31), best.objects, best.layers, W, H, topEdge, best.eggs, spec.trophy) : null;
    return best;
  }
  const hidden = () => yard.trophy ? [...yard.eggs, yard.trophy] : yard.eggs;

  const hudEdge = (W, H) => (wide() <= 700 ? 132 : 76) * Math.sqrt(W * H / (wide() * tall())); // keep eggs clear of the buttons

  // ---------- Drawing ----------
  function fit() {
    const { W, H } = yard, dpr = Math.min(2, devicePixelRatio || 1);
    const scale = Math.min(wide() / W, tall() / H) * 1.002;
    view = { scale, k: scale * dpr, x: (wide() - W * scale) / 2, y: (tall() - H * scale) / 2 };
    for (const cv of [cSky, cYard, cFx]) {
      cv.width = Math.round(W * view.k); cv.height = Math.round(H * view.k);
      cv.style.cssText = `left:${view.x}px;top:${view.y}px;width:${W * scale}px;height:${H * scale}px`;
    }
    const snow = yard.weather === 'snow', lv = yard.wx;
    $('shade').style.cssText = cFx.style.cssText; if (snow) $('shade').style.mixBlendMode = 'multiply';
    setShade(restShade()); paintShade(lv); cFx.style.touchAction = lv.torch ? 'none' : '';
    cYard.style.filter = lv.color < 1 ? `saturate(${lv.color})` : ''; cSky.style.filter = snow ? '' : cYard.style.filter;
    const sky = makeRng(yard.groundSeed + 1);
    yard.skyPic = picture(W, H * .45, c => scene.paintSky(c, sky, W, H, yard.weather, lv));
    yard.viewPic = scene.paintView && picture(W, H * .45, c => scene.paintView(c, sky, W, H, lv));
    yard.groundPic = picture(W, H, c => {
      scene.paintGround(c, makeRng(yard.groundSeed), W, H, lv);
      for (const p of yard.puddles) scene.paintPuddle(c, p);
      for (const o of yard.objects) { oval(c, o.x + 9 * o.s, o.y + 1, o.shade[0] * o.s, o.shade[1] * o.s, scene.shadow || 'rgba(22,80,38,.34)'); }
    });
    if (snow) {
      frost(yard.groundPic, view.k, .1, 0, lv.depth);
      const c = yard.groundPic.getContext('2d'); scene.paintDrifts(c, makeRng(yard.groundSeed + 4), W, H, lv.depth);
      for (const o of yard.objects) oval(c, o.x + 9 * o.s, o.y + 1, o.shade[0] * o.s, o.shade[1] * o.s, 'rgba(110,140,180,.32)');
    }
    for (const l of yard.layers) { l.pic = picture(l.w, l.h, c => paintLayer(c, l, 1)); if (snow) { frost(l.pic, view.k, .12, lerp(9, 20, lv.depth), lv.depth); if (lv.depth) bury(l); } if (lv.water) wade(l.pic, l.obj.y - l.y, l.obj.s, lv); if (lv.party) sprinkle(l.pic, l.w * l.h / 2600, l.obj.x); }
    for (const e of hidden()) { e.pic = e.hidden = portrait(e); 
      if (lv.water && (e.spot.dz === undefined || e.spot.y > -20)) { const by = (35 + 29) * e.s; e.hidden = portrait(e); wade(e.hidden, by, e.s, lv, e.tilt); }
      if (lv.party) { e.hidden = portrait(e); sprinkle(e.hidden, 5, e.x); }
      if (snow) { // same gray outline on every egg, matching the objects, so a pale one can't vanish
        e.hidden = frost(portrait(e), view.k, .12, lerp(8, 13, lv.depth), lv.depth);
        if (e.trophy) continue;
        const c = e.hidden.getContext('2d'), p = new Path2D(); c.setTransform(view.k * e.s, 0, 0, view.k * e.s, 35 * e.s * view.k, 35 * e.s * view.k);
        eggPath(p); c.lineWidth = 2.6; c.strokeStyle = '#a9b5c4'; c.stroke(p);
      } }
    const cr = makeRng(yard.groundSeed + 2);
    clouds = [0, 1, 2].map(i => ({ pic: picture(300, 130, c => { c.translate(150, 72); scene.cloud(c, cr); if (scene.indoor && (lv.rain || lv.night)) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = lv.night ? 'rgba(44,58,96,.93)' : lv.lightning ? 'rgba(66,78,98,.8)' : 'rgba(142,156,168,.72)'; c.fillRect(-150, -72, 300, 130); } }), x: W * (i * .38 + cr.range(-.05, .1)), y: scene.indoor ? scene.window(W, H).y + cr.range(-30, 20) : cr.range(10, scene.fenceBase(W, H) * .32), v: cr.range(5, 11) }));
    drawYard(); drawSky(0);
  }
  // Deep snow also hides the bottom of each object. It stays inside the object's own outline,
  // so it never covers any more of an egg.
  function bury(l) {
    const c = l.pic.getContext('2d'), s = l.obj.s, base = l.obj.y - l.y, r = makeRng(Math.round(l.obj.x * 7)), deep = Math.min(20, 8 + l.obj.top * .1) * s;
    c.save(); c.globalCompositeOperation = 'source-atop'; c.beginPath(); c.moveTo(-5, base + 30 * s); c.lineTo(-5, base - deep);
    for (let x = -5; x < l.w + 30 * s; x += 26 * s) c.quadraticCurveTo(x + 13 * s, base - deep - r.range(3, 11) * s, x + 26 * s, base - deep + r.range(-2, 3) * s);
    c.lineTo(l.w + 40 * s, base + 30 * s); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#c3cfdd'; c.lineWidth = 1.6; c.stroke(); c.restore();
  }
  // Flood water: tint whatever stands below the waterline, and draw the line itself.
  function wade(pic, base, s, lv, tilt = 0) {
    const c = pic.getContext('2d'), line = base - lv.water * s, w = pic.width / view.k, h = pic.height / view.k;
    c.save(); c.globalCompositeOperation = 'source-atop'; c.translate(w / 2, h / 2); c.rotate(-tilt); c.translate(-w / 2, -h / 2);
    c.beginPath(); c.moveTo(-60, h + 60); c.lineTo(-60, line); for (let x = -60; x < w + 60; x += 22 * s) c.quadraticCurveTo(x + 11 * s, line - 4 * s, x + 22 * s, line); c.lineTo(w + 60, h + 60); c.closePath();
    c.fillStyle = `rgba(82,150,170,${lv.murk})`; c.fill(); c.strokeStyle = 'rgba(236,250,252,.9)'; c.lineWidth = 3 * s; c.stroke(); c.restore();
  }
  function sprinkle(pic, n, seed) { // party confetti landing on things
    const c = pic.getContext('2d'); c.save(); c.globalCompositeOperation = 'source-atop'; scene.confetti(c, makeRng(Math.round(seed * 13)), 0, 0, pic.width / view.k, pic.height / view.k, Math.round(n)); c.restore();
  }
  function paintShade(lv) { // darkness with the window, and its light on the floor, cut out
    const el = $('shade'), { W, H } = yard; el.width = Math.round(W / 2); el.height = Math.round(H / 2);
    if (lv.torch) return aimTorch(W / 2, H * .55);
    const c = el.getContext('2d'); c.scale(.5, .5); c.fillStyle = lv.base === 'snow' ? '#dfebfb' : lv.dark ? '#0a1024' : '#0e1738'; c.fillRect(0, 0, W, H); // in snow, a cold blue light
    if (!lv.dark) return;
    const v = scene.window(W, H); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
    for (const q of scene.beam(W, H)) { const mx = q.reduce((n, p) => n + p[0], 0) / 4, my = q.reduce((n, p) => n + p[1], 0) / 4; for (let i = 0; i < 10; i++) { const k = 1.14 - i * .035; c.globalAlpha = lv.glow / 6; c.beginPath(); poly(c, q.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k])); c.fill(); } }
    const g = c.createRadialGradient(v.x + v.w / 2, v.y + v.h / 2, v.w * .3, v.x + v.w / 2, v.y + v.h / 2, v.w * 1.15); g.addColorStop(0, `rgba(0,0,0,${lv.glow * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#000'; cutGlass(c, v);
  }
  function cutGlass(c, v) { // opens the darkness over the glass, while the curtains stay dark
    if (scene.glassOnly) return c.fillRect(v.x - 5, v.y - 5, v.w + 10, v.h + 10);
    const R = v.x + v.w, top = v.y - 5, mid = v.y + v.h * .66, low = v.y + v.h + 5;
    c.save(); c.beginPath(); c.rect(v.x - 5, top, v.w + 10, v.h + 10); c.clip();
    c.beginPath(); c.moveTo(v.x + 24, top); c.quadraticCurveTo(v.x + 18, v.y + v.h * .5, v.x - 12, mid); c.lineTo(v.x - 12, low); c.lineTo(R + 12, low); c.lineTo(R + 12, mid); c.quadraticCurveTo(R - 18, v.y + v.h * .5, R - 24, top); c.fill(); c.restore();
  }
  function aimTorch(x, y) { // the flashlight's circle, in yard units
    if (!yard.wx.torch) return;
    const c = $('shade').getContext('2d'), { W, H } = yard, R = Math.sqrt(W * H) * yard.wx.torch * 1.15, light = (...stops) => { const q = c.createRadialGradient(x, y, 0, x, y, R); for (const [at, col] of stops) q.addColorStop(at, col); c.fillStyle = q; c.fillRect(x - R, y - R, R * 2, R * 2); };
    c.setTransform(.5, 0, 0, .5, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.fillStyle = '#05080f'; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.92)'; cutGlass(c, scene.window(W, H)); // moonlit sky
    light([0, 'rgba(0,0,0,1)'], [.62, 'rgba(0,0,0,.97)'], [.86, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,0)']);
    c.globalCompositeOperation = 'source-over'; light([0, 'rgba(255,236,170,.12)'], [.7, 'rgba(255,236,170,.06)'], [1, 'rgba(255,236,170,0)']);
  }
  function picture(w, h, paint) {
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * view.k)); cv.height = Math.max(1, Math.ceil(h * view.k));
    const c = cv.getContext('2d'); c.scale(view.k, view.k); paint(c); return cv;
  }
  const eggPicture = (eggLook, s) => picture(70 * s, 70 * s, c => { c.scale(s, s); c.translate(35, 35); drawEgg(c, eggLook); });
  const portrait = e => e.trophy ? picture(70 * e.s, 70 * e.s, c => { c.scale(e.s, e.s); c.translate(35, 35); drawTrophy(c, prizeById(e.trophy), (bag.won[e.trophy] || 0) + 1); }) : eggPicture(e.look, e.s);
  function putEgg(c, egg, x, y, size = 1, turn = egg.tilt, alpha = 1, pic = egg.pic) {
    const half = 35 * egg.s * view.k;
    c.save(); c.globalAlpha = alpha; c.translate(x * view.k, y * view.k); c.rotate(turn); c.scale(size, size); c.drawImage(pic, -half, -half); c.restore();
  }
  function drawYard(skip) {
    const c = ctxYard, todo = game && game.phase === 'hunt' ? hidden().filter(e => !e.found && e !== skip).sort((a, b) => a.depth - b.depth) : [];
    c.clearRect(0, 0, cYard.width, cYard.height);
    c.drawImage(yard.groundPic, 0, 0);
    for (const l of yard.layers) {
      while (todo.length && todo[0].depth < l.depth) { const e = todo.shift(); putEgg(c, e, e.x, e.y, 1, e.tilt, 1, e.hidden); }
      c.drawImage(l.pic, Math.round(l.x * view.k), Math.round(l.y * view.k));
    }
    for (const e of todo) putEgg(c, e, e.x, e.y, 1, e.tilt, 1, e.hidden);
  }
  function drawSky(dt) {
    const c = ctxSky, v = scene.indoor && scene.window(yard.W, yard.H);
    c.save(); if (v) { c.beginPath(); c.rect(v.x * view.k, v.y * view.k, v.w * view.k, v.h * view.k); c.clip(); } // indoors, only the window shows the sky
    c.drawImage(yard.skyPic, 0, 0);
    for (const q of clouds) { q.x += calm ? 0 : q.v * dt; if (q.x > yard.W + 20) q.x = -310; c.drawImage(q.pic, q.x * view.k, q.y * view.k); }
    if (v) { c.drawImage(yard.viewPic, 0, 0); if (yard.wx.rain) { c.scale(view.k, view.k); drawWindowRain(c, v, dt); } }
    c.restore();
  }
  // Rain seen through the window: a gray haze, thin far streaks, longer near ones, and drops on the glass.
  let streaks = [], beads = [];
  function newWindowRain() {
    const any = Math.random, n = yard.wx.rain || 0, many = (k, make) => Array.from({ length: Math.round(k * n) }, make);
    streaks = many(190, () => { const near = any() ** 2; return { x: any(), y: any(), near, v: 300 + 320 * near + any() * 60, l: 9 + 20 * near + any() * 5 }; });
    beads = many(46, (_, i) => ({ x: any(), y: any(), r: 1.1 + any() * 1.9, slide: i % 5 === 0, wait: any() * 6, trail: 0 }));
  }
  function drawWindowRain(c, v, dt) {
    const LEAN = .1, move = dt, stormy = yard.wx.lightning;
    c.fillStyle = stormy ? 'rgba(70,84,108,.3)' : 'rgba(176,192,204,.34)'; c.fillRect(v.x, v.y, v.w, v.h);
    if (bolt) { c.globalAlpha = bolt.g || 0; c.fillStyle = 'rgba(205,222,255,.5)'; c.fillRect(v.x, v.y, v.w, v.h); paintBolt(c); c.globalAlpha = 1; }
    c.lineCap = 'butt';
    for (const far of [true, false]) {
      c.beginPath();
      for (const s of streaks) { if ((s.near < .3) !== far) continue; s.y += move * s.v / (v.h + 40); if (s.y > 1) { s.y -= 1; s.x = Math.random(); } const x = v.x + s.x * (v.w + 24) - s.y * (v.h + 40) * LEAN, y = v.y - 35 + s.y * (v.h + 40); c.moveTo(x, y); c.lineTo(x - s.l * LEAN, y + s.l); }
      c.strokeStyle = far ? 'rgba(232,241,248,.3)' : 'rgba(238,246,252,.5)'; c.lineWidth = far ? .9 : 1.4; c.stroke();
    }
    for (const b of beads) {
      if (b.slide) { b.wait -= dt; if (b.wait < 0) { b.y += dt * .16; b.trail = Math.min(26, b.trail + dt * 30); if (b.y > 1.1) Object.assign(b, { y: Math.random() * .4, x: Math.random(), wait: 2 + Math.random() * 6, trail: 0 }); } }
      const x = v.x + b.x * v.w, y = v.y + b.y * v.h;
      if (b.trail) strokeLine(c, [[x, y - b.trail], [x, y]], 'rgba(235,244,250,.28)', b.r * 1.1);
      oval(c, x, y, b.r, b.r * 1.25, stormy ? 'rgba(190,206,226,.55)' : 'rgba(225,238,246,.75)'); oval(c, x - b.r * .3, y - b.r * .4, b.r * .35, b.r * .4, 'rgba(255,255,255,.9)');
    }
  }

  // ---------- Moving things ----------
  let last = 0, skyWait = 0;
  function frame(now) {
    requestAnimationFrame(frame); // first, so that one failed frame can't stop the game
    const real = Math.min(1, (now - last) / 1000), dt = Math.min(.05, real); last = now;
    if (playing && !paused) tick(real);
    const c = ctxFx;
    c.clearRect(0, 0, cFx.width, cFx.height);
    if (yard.wx.rain) drawSky(dt); // smooth rain outside the window
    else if (!calm) { skyWait += dt; if (skyWait > .05) { drawSky(skyWait); skyWait = 0; } if (yard.weather === 'sun') drawButterfly(c, now / 1000, dt); }
    drawWeather(c, now / 1000, dt);
    effects = effects.filter(f => { f.t += dt / f.life; if (f.t >= 1) { f.end && f.end(); return false; } f.draw(c, f.t); return true; });
  }
  function drawButterfly(c, t, dt) {
    const { W, H } = yard;
    if (!flutter) flutter = { x: W * .2, y: H * .5, tx: W * .6, ty: H * .6, col: '#ff8f3a' };
    const b = flutter, dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
    if (d < 20) { b.tx = W * (.08 + Math.random() * .84); b.ty = H * (.3 + Math.random() * .6); }
    b.x += dx / d * 52 * dt; b.y += dy / d * 52 * dt + Math.sin(t * 5) * .5;
    c.save(); c.scale(view.k, view.k); c.translate(b.x, b.y); c.rotate(dx > 0 ? .3 : -.3);
    const flap = .35 + Math.abs(Math.sin(t * 11)) * .65;
    for (const side of [-1, 1]) { c.save(); c.scale(side * flap, 1); oval(c, 8, -5, 8, 7, b.col, 1.6, -.5); oval(c, 6, 5, 5.5, 5, light(b.col, .35), 1.6, .5); c.restore(); }
    oval(c, 0, 0, 1.8, 8, '#3a2a26'); c.restore();
  }
  // ---------- Weather ----------
  // Lightning is one soft, slow glow at a time, at least 5 seconds apart. Keep it that way: it runs for everyone.
  let drops = [], bolt = null, nextBolt = 3, splash = 0;
  const restShade = () => yard.wx.shade;
  function setShade(v) { $('shade').style.opacity = v; }
  let leaves = [], gusts = [];
  function newWeather() {
    const many = (n, make) => Array.from({ length: Math.round(n || 0) }, make), any = Math.random, wx = yard.wx;
    drops = many(wx.drops, () => ({ x: any(), y: any(), v: .8 + any() * .4, s: any() }));
    leaves = many(wx.leaves, () => ({ x: any(), y: .25 + any() * .75, v: .7 + any() * .7, a: any() * 6, col: ['#7fa04a', '#a5743c', '#c79a3e', '#5f8a45'][Math.floor(any() * 4)] }));
    gusts = many(wx.whiteout ? 6 : 0, (_, i) => ({ x: any() * 2.1 - .6, y: (i + .5) / 6, v: .5 + any() * .5, s: .6 + any() * .5 }));
    bolt = null; nextBolt = 2.5; if (scene.indoor) newRoom(); else balloons = [];
  }
  const puff = (() => { // one soft cloud of blowing snow
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(246,250,255,1)'); g.addColorStop(.45, 'rgba(244,249,255,.85)'); g.addColorStop(1, 'rgba(240,246,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return cv;
  })();
  const wrap = (v, lo, hi) => v < lo ? v + hi - lo : v > hi ? v - hi + lo : v;
  function drawWeather(c, t, dt) {
    const { W, H, weather, wx } = yard;
    if (weather === 'sun') return;
    if (scene.indoor) return drawRoom(c, t, dt);
    const move = dt, gusty = wx.wind > .4 ? 1 + .22 * Math.sin(t * .9) + .13 * Math.sin(t * 2.3) : 1, wind = wx.wind * gusty;
    c.save(); c.scale(view.k, view.k); c.lineCap = 'round';
    if (weather === 'snow') {
      const fall = wx.whiteout ? .3 : .09;
      if (wx.whiteout) { // the blizzard: a white haze that thickens and thins, with clouds of snow blowing through
        c.fillStyle = `rgba(238,245,254,${.27 + .16 * Math.sin(t * .8)})`; c.fillRect(0, 0, W, H);
        for (const g of gusts) { g.x -= move * g.v * gusty; if (g.x < -.6) { g.x = 1.5; g.y = Math.random(); g.v = .5 + Math.random() * .5; } const s = Math.sqrt(W * H) * 1.25 * g.s; c.drawImage(puff, g.x * W - s * .6, g.y * H - s * .22, s * 1.2, s * .44); }
      }
      c.beginPath();
      for (const d of drops) {
        d.y = wrap(d.y + move * fall * d.v, -.03, 1.03); d.x = wrap(d.x - move * fall * wind * d.v * H / W, -.05, 1.05);
        const x = d.x * W + (wx.whiteout ? 0 : Math.sin(t * .8 + d.s * 9) * 16), y = d.y * H, s = 2 + d.s * 3.6;
        if (wx.whiteout) { c.moveTo(x, y); c.lineTo(x + 14 + d.s * 34, y - (14 + d.s * 34) / wind); } else { c.moveTo(x + s, y); c.arc(x, y, s, 0, TAU); }
      }
      if (wx.whiteout) { c.lineWidth = 7; c.strokeStyle = 'rgba(150,175,205,.35)'; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#ffffff'; c.stroke(); }
      else { c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = 'rgba(140,165,195,.45)'; c.lineWidth = 1; c.stroke(); }
      c.restore(); return;
    }
    c.beginPath();
    for (const d of drops) {
      d.y = wrap(d.y + move * 1.25 * d.v, -.06, 1.05); d.x = wrap(d.x - move * 1.25 * d.v * wind * H / W, -.06, 1.06);
      const x = d.x * W, y = d.y * H, l = (22 + d.s * 24) / Math.hypot(1, wind); c.moveTo(x, y); c.lineTo(x - l * wind, y + l);
    }
    c.strokeStyle = 'rgba(214,232,242,.55)'; c.lineWidth = 2; c.stroke();
    for (const q of leaves) { // leaves tumbling past
      q.x = wrap(q.x - move * .42 * q.v * wind, -.05, 1.05); q.a += move * 5 * q.v;
      c.save(); c.translate(q.x * W, q.y * H + Math.sin(q.a * .7) * 26); c.rotate(q.a); oval(c, 0, 0, 9, 4 + 1.5 * Math.sin(q.a * 1.3), q.col, 1.6); c.restore();
    }
    c.restore();
    splash -= move * (drops.length / 110);
    if (splash <= 0) { // rings where drops land in the puddles
      splash = .07;
      const p = yard.puddles[Math.floor(Math.random() * yard.puddles.length)], a = Math.random() * TAU, k = Math.sqrt(Math.random()) * .7, x = p.x + Math.cos(a) * p.rx * k, y = p.y + Math.sin(a) * p.ry * k;
      if (!isCovered(yard.layers, x, y, p.y) && !isCovered(yard.layers, x, y, y)) addFx(.55, (q, u) => { q.save(); q.scale(view.k, view.k); q.globalAlpha = (1 - u) * .8; q.beginPath(); q.ellipse(x, y, 4 + 15 * u, 1.4 + 5 * u, 0, 0, TAU); q.strokeStyle = '#eaf7fb'; q.lineWidth = 2; q.stroke(); q.restore(); });
    }
    if (wx.lightning) strike(c, dt);
  }
  function paintBolt(c) { for (const f of bolt.forks) { strokeLine(c, f, 'rgba(190,215,255,.45)', 10); strokeLine(c, f, '#fffdf0', 3.5); } strokeLine(c, bolt.pts, 'rgba(190,215,255,.5)', 20); strokeLine(c, bolt.pts, '#fffdf0', 7); }
  function strike(c, dt) {
    const { W, H } = yard, win = scene.indoor && scene.window(W, H);
    nextBolt -= dt;
    if (nextBolt <= 0) {
      nextBolt = 5.5 + Math.random() * 4;
      const x = win ? win.x + win.w * (.25 + Math.random() * .5) : W * (.1 + Math.random() * .8), y = win ? win.y - 10 : -10, low = win ? win.y + win.h * .8 : scene.fenceBase(W, H) - 185;
      const limb = (x0, y0, n, lean) => { const pts = [[x0, y0]]; for (let i = 1; i <= n; i++) pts.push([pts[i - 1][0] + lean + (Math.random() - .5) * 64, y0 + (low - y0) * i / n]); return pts; };
      const pts = limb(x, y, 6, 0); bolt = { t: 0, pts, forks: [limb(...pts[2], 3, 42), limb(...pts[3], 2, -46)] };
      thunder();
    }
    if (!bolt) return;
    bolt.t += dt;
    const glow = bolt.t < .25 ? bolt.t / .25 : Math.max(0, 1 - (bolt.t - .45) / 1.3), g = bolt.g = Math.min(1, glow);
    setShade(restShade() * (1 - g * (win ? .88 : .95)));
    c.save(); c.scale(view.k, view.k); c.globalAlpha = g; c.fillStyle = `rgba(225,235,255,${win ? .1 : .2})`; c.fillRect(0, 0, W, H); if (!win) paintBolt(c); c.restore();
    if (bolt.t > .5 && glow <= 0) { bolt = null; setShade(restShade()); }
  }
  // ---------- Indoors ----------
  let bouncers = [], balloons = [], drips = [], glints = [], dripWait = 0;
  function newRoom() {
    const any = Math.random, { W, H, wx } = yard, f = scene.fenceBase(W, H), many = (n, make) => Array.from({ length: Math.round(n || 0) }, make);
    newWindowRain();
    balloons = many(wx.balloons, () => ({ x: any(), y: any(), v: .5 + any() * .6, s: .8 + any() * .5, a: any() * 6, col: ['#e0503f', '#3f9ad8', '#ffb52e', '#b678e0', '#3fae8c', '#f26d9b'][Math.floor(any() * 6)] }));
    bouncers = many(wx.bouncers, () => ({ x: any(), y: any(), v: (any() < .5 ? -1 : 1) * (.05 + any() * .07), a: any() * 6, high: .7 + any() * .6, look: any() }));
    drips = many(wx.water && 7, () => [W * (.06 + any() * .88), f + (H - f) * (.1 + any() * .85)]);
    glints = many(wx.water && 70, () => ({ x: any() * W, y: f + 14 + any() * (H - f - 20), a: any() * 6 })).filter(g => !isCovered(yard.layers, g.x, g.y, g.y));
  }
  function drawRoom(c, t, dt) {
    const { W, H, wx } = yard, move = dt;
    c.save(); c.scale(view.k, view.k);
    for (const b of balloons) { // drifting up and across
      b.y -= move * .045 * b.v * (scene.flyer ? -1.2 : 1); if (scene.flyer && b.y > 1.1) { b.y = -.1; b.x = Math.random(); } b.x = wrap(b.x + move * .02 * Math.sin(b.a + t * .3), -.05, 1.05); if (b.y < -.2) { b.y = 1.1; b.x = Math.random(); }
      const x = b.x * W + Math.sin(t * .7 + b.a) * 16, y = b.y * H, s = b.s;
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * .7 + b.a) * (scene.flyer ? .5 : .1)); c.scale(s, s); if (scene.flyer) { scene.flyer(c, b); c.restore(); continue; } c.beginPath(); c.moveTo(0, 46); c.bezierCurveTo(14, 74, -14, 96, 4, 128); c.strokeStyle = '#fff8e6'; c.lineWidth = 2.4; c.stroke();
      shape(c, b.col, p => poly(p, [[-5, 50], [5, 50], [0, 40]]), null, 2); shape(c, b.col, p => { p.moveTo(0, 43); p.bezierCurveTo(-26, 30, -36, 8, -34, -10); p.bezierCurveTo(-32, -50, 32, -50, 34, -10); p.bezierCurveTo(36, 8, 26, 30, 0, 43); }, () => { oval(c, 20, 6, 20, 38, dark(b.col, .14)); oval(c, -14, -20, 6, 11, 'rgba(255,255,255,.7)', 0, .4); }, 2.6); c.restore();
    }
    for (const b of bouncers) { // loose balls hopping across the floor
      b.x = wrap(b.x + move * b.v, -.05, 1.05); b.a += move * 2.6 / b.high ** .5;
      const f = scene.fenceBase(W, H), y = f + (H - f) * (.12 + .84 * b.y), s = scene.size(y, W, H), up = Math.abs(Math.sin(b.a)) * 120 * b.high * s, x = b.x * W;
      oval(c, x + 4, y + 2, 15 * s * (1 - up / 300), 4.5 * s * (1 - up / 300), 'rgba(60,45,90,.28)'); scene.ball(c, x, y - up - 15 * s, 16 * s, b.look, b.a * Math.sign(b.v) * 1.4);
    }
    c.restore();
    if (wx.dark && balloons.length) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = +$('shade').style.opacity; c.drawImage($('shade'), 0, 0, cFx.width, cFx.height); c.restore(); } // balloons are as dark as the room
    if (wx.lightning) strike(c, dt);
    c.save(); c.scale(view.k, view.k);
    if (wx.water) {
      c.lineCap = 'round'; c.strokeStyle = '#f2fcfd'; c.lineWidth = 2.6;
      for (const g of glints) { const a = .5 + .5 * Math.sin(t * 1.4 + g.a), s = scene.size(g.y, W, H); c.globalAlpha = a * .6; c.beginPath(); c.moveTo(g.x - 15 * s, g.y); c.quadraticCurveTo(g.x, g.y - 5 * s, g.x + 15 * s, g.y); c.stroke(); }
      c.globalAlpha = 1; dripWait -= move;
      if (dripWait <= 0) { dripWait = .16; const [x, y] = drips[Math.floor(Math.random() * drips.length)]; addFx(.5, (q, u) => { q.save(); q.scale(view.k, view.k); oval(q, x, y * u * u, 3, 8, '#bfe6ee'); q.restore(); }, () => { if (yard.wx.water && !isCovered(yard.layers, x, y, y)) addFx(.8, (q, u) => { q.save(); q.scale(view.k, view.k); q.globalAlpha = 1 - u; q.strokeStyle = '#f2fcfd'; q.lineWidth = 2.5; for (const k of [1, .55]) { q.beginPath(); q.ellipse(x, y, 44 * u * k, 14 * u * k, 0, 0, TAU); q.stroke(); } q.restore(); }); }); }
    }
    c.restore();
  }
  const addFx = (life, draw, end) => effects.push({ t: 0, life, draw, end });
  function burst(x, y, colors) {
    const bits = Array.from({ length: 14 }, (_, i) => ({ a: i / 14 * TAU + Math.random() * .3, d: 45 + Math.random() * 45, s: 4 + Math.random() * 5, col: colors[i % colors.length] }));
    addFx(.6, (c, t) => {
      c.save(); c.scale(view.k, view.k); c.globalAlpha = 1 - t * t;
      for (const b of bits) { const d = b.d * (1 - (1 - t) ** 3); oval(c, x + Math.cos(b.a) * d, y + Math.sin(b.a) * d + 40 * t * t, b.s * (1 - t * .6), b.s * (1 - t * .6), b.col); }
      c.restore();
    });
  }

  // ---------- Sound ----------
  let audio = null, soundOn = true;
  function beep(freqs, gap = .07, type = 'triangle', loud = .16) {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      freqs.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * gap;
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .22);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .25);
      });
    } catch { /* no sound available */ }
  }

  function thunder() {
    if (!soundOn || !audio) return;
    try {
      const n = audio.sampleRate * 2, buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0); let v = 0;
      for (let i = 0; i < n; i++) { v = v * .985 + (Math.random() * 2 - 1) * .12; d[i] = v * (1 - i / n) ** 2; }
      const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = buf; g.gain.value = .35; s.connect(g).connect(audio.destination); s.start(audio.currentTime + .5);
    } catch { /* no sound available */ }
  }

  // ---------- Playing ----------
  const foundCount = () => yard.eggs.filter(e => e.found).length;
  const rule = () => ({ counter: !game.hide, timed: game.timer }); // with no counter, the player says when they are done
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const clock = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
  function showHud() {
    $('num').textContent = rule().counter ? `${foundCount()}/${yard.eggs.length}` : ''; $('num').hidden = !rule().counter; $('count').classList.toggle('bare', !rule().counter);
    $('pts').textContent = game.points; $('points').hidden = game.fun;
    $('time').hidden = !rule().timed; $('clock').textContent = clock(game.time); $('time').classList.toggle('low', game.time <= 15);
    $('price').textContent = game.free ? '' : `${game.spare + game.hints} left`; $('prize').hidden = !yard.trophy; if (yard.trophy) paintPrize(); $('hint').style.opacity = canHint() ? 1 : .6;
    $('finish').hidden = rule().counter;
  }
  const canHint = () => game.free || game.spare + game.hints > 0;
  function paintPrize() { // the trophy hiding in this level: a shadow until it is found
    const cv = $('prize').firstElementChild, c = cv.getContext('2d'), t = yard.trophy; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 96, 96);
    if (t.found) { c.translate(48, 50); c.scale(1.4, 1.4); drawTrophy(c, prizeById(t.trophy), bag.won[t.trophy]); } else ghost(c, prizeById(t.trophy), 48, 50, 1.4, '#8fa58c');
    $('prize').setAttribute('aria-label', t.found ? 'Trophy found' : 'A trophy is hiding here');
  }
  function bump(id) { const el = $(id); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  let toastTimer;
  function toast(text) { $('toast').textContent = text; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2600); }
  function addPoints(n) { if (game.fun) return 0; const was = game.points; game.points = Math.max(0, was + n); return game.points - was; } // never below zero

  let tickWas = 0, saveWait = 0;
  function tick(dt) {
    game.used += dt; saveWait += dt; if (saveWait > 2) { saveWait = 0; save(); }
    if (!rule().timed) return;
    game.time = Math.max(0, game.time - dt);
    const s = Math.ceil(game.time);
    if (s !== tickWas) { tickWas = s; $('clock').textContent = clock(game.time); $('time').classList.toggle('low', s <= 15); if (s <= 10 && s > 0) beep([880], 0, 'sine', .06); }
    if (game.time <= 0) endHunt('time');
  }

  let lastHit = { at: -1e9 }, lastMiss = -1e9;
  function tap(ev) {
    if (!playing || paused) return;
    if (yard.wx.torch && dragged) { dragged = false; return; } // the end of a drag is not a tap
    const unit = 1 / view.scale, now = performance.now(), at = onPage(ev.clientX, ev.clientY), x = (at.x - view.x) * unit, y = (at.y - view.y) * unit;
    let hit = null, near = (ev.pointerType === 'mouse' ? 7 : 16) * unit;
    for (const e of hidden()) if (!e.found) {
      for (const [sx, sy] of e.seen) { const d = Math.hypot(sx - x, sy - y); if (d < near) { near = d; hit = e; } }
      if (!hit) { // the covered part of an egg is still that egg
        const dx = (x - e.x) / e.s, dy = (y - e.y) / e.s, cos = Math.cos(e.tilt), sin = Math.sin(e.tilt);
        if (insideEgg(dx * cos + dy * sin, dy * cos - dx * sin)) hit = e;
      }
    }
    if (hit) { lastHit = { x, y, at: now }; return hit.trophy ? collectTrophy(hit) : collect(hit); }
    // A double tap must not cost a point.
    if (now - lastMiss < 300 || (now - lastHit.at < 600 && Math.hypot(x - lastHit.x, y - lastHit.y) < 60 * unit)) return;
    lastMiss = now; miss(x, y);
  }
  const floatText = (text, x, y, colour) => addFx(.9, (c, t) => { c.save(); c.scale(view.k, view.k); c.globalAlpha = 1 - t * t; c.font = `800 ${26 / view.scale}px Grandstander, sans-serif`; c.textAlign = 'center'; c.lineWidth = 6 / view.scale; c.lineJoin = 'round'; c.strokeStyle = '#1f3d2b'; c.fillStyle = colour; c.strokeText(text, x, y - (14 + 30 * t) / view.scale); c.fillText(text, x, y - (14 + 30 * t) / view.scale); c.restore(); });
  function miss(x, y) {
    game.misses++; if (!game.fun) { bag.clean = 0; keep(); }
    const lost = -addPoints(-RULES.wrongTap);
    game.lost = (game.lost || 0) + lost;
    if (lost) { showHud(); bump('points'); $('say').textContent = `No egg there. ${plural(game.points, 'point')} left.`; }
    save();
    if (lost) floatText('−1', x, y, '#fffef8');
    beep([190], 0, 'sine', .07);
    addFx(.35, (c, t) => { c.save(); c.scale(view.k, view.k); c.globalAlpha = 1 - t; c.beginPath(); c.arc(x, y, 10 + 20 * t, 0, TAU); c.strokeStyle = '#fffef8'; c.lineWidth = 5 * (1 - t) + 1; c.stroke(); c.restore(); });
  }
  function collect(egg) {
    egg.found = true; effects = effects.filter(f => !f.hint);
    game.run = game.run && game.used - game.lastAt < RULES.quickTime ? game.run + 1 : 1; game.lastAt = game.used;
    if (rule().counter) game.shown = true; if (!rule().timed) game.untimed = true; // switched on halfway, these pay from the next level
    if (!game.fun) { bag.clean++; bag.most.clean = Math.max(bag.most.clean, bag.clean); if (game.run >= RULES.quickFrom) bag.most.run = Math.max(bag.most.run, game.run); keep(); }
    if (!game.fun && game.run >= RULES.quickFrom) {
      game.quick = (game.quick || 0) + addPoints(RULES.quick); $('pts').textContent = game.points; bump('points'); floatText(`Quick! +${RULES.quick}`, egg.x, egg.y - 40 * egg.s, '#ffd23f');
    }
    drawYard(); save();
    const n = foundCount(), won = rule().counter && n === yard.eggs.length;
    beep([523, 659, 784, 1047].map(f => f * (1 + n * .02)), .06);
    burst(egg.x, egg.y, [egg.look.base, egg.look.a, '#fffef8', '#ffd23f']);
    const count = $('count'), hud = $('hud'), gx = (hud.offsetLeft + count.offsetLeft + 27 - view.x) / view.scale, gy = (hud.offsetTop + count.offsetTop + 24 - view.y) / view.scale;
    addFx(calm ? .3 : .85, (c, t) => {
      if (calm) return putEgg(c, egg, egg.x, egg.y, 1, egg.tilt, 1 - t);
      const pop = Math.min(1, t / .35), fly = Math.max(0, (t - .4) / .6), e = fly * fly * (3 - 2 * fly);
      putEgg(c, egg, egg.x + (gx - egg.x) * e, egg.y - Math.sin(pop * Math.PI / 2) * 26 * (1 - e) + (gy - egg.y) * e, (1 + Math.sin(pop * Math.PI * .75) * .75) * (1 - e * .55), egg.tilt + e * 5);
    }, () => {
      if (game && !$('hud').hidden) { showHud(); bump('count'); }
      if (won) setTimeout(() => endHunt('all'), 250);
    });
    if (won) playing = false; // stop the clock
    $('say').textContent = rule().counter ? `Egg found. ${n} of ${yard.eggs.length}.` : 'Egg found.';
  }
  function collectTrophy(t) {
    const { name } = prizeById(t.trophy); t.found = true; bag.won[t.trophy] = (bag.won[t.trophy] || 0) + 1; bag.waiting = bag.waiting.filter(id => id !== t.trophy); keep();
    if (game.run) game.lastAt = game.used; // finding the trophy doesn't end a quick run
    drawYard(); save(); showHud(); bump('prize'); beep([659, 784, 988, 1319, 1568], .08); burst(t.x, t.y, ['#ffd23f', '#fffef8', '#ff8f3a', '#f58fb0']);
    addFx(calm ? .6 : 1.1, (c, u) => putEgg(c, t, t.x, t.y - (calm ? 0 : 50 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2)), calm ? 1 : 1 + Math.sin(Math.min(1, u * 2) * Math.PI / 2) * .9, 0, Math.min(1, (1 - u) * 3)));
    toast(`You found ${name}! It's on your prize shelf.`); $('say').textContent = `Trophy found: ${name}.`;
  }
  function hint() {
    const left = yard.eggs.filter(e => !e.found);
    if (!playing || paused || effects.some(f => f.hint)) return;
    if (!left.length) return toast('No eggs left to hint at. Press "I\'m done".');
    if (!canHint()) return toast('No hints left. The store between levels sells them.');
    if (game.free) { /* hints cost nothing in Freeplay */ } else if (game.spare > 0) game.spare--; else game.hints--;
    game.hinted++; showHud(); save();
    const e = left[Math.floor(Math.random() * left.length)], a = Math.random() * TAU, size = 120, x = e.x + Math.cos(a) * 55, y = e.y + Math.sin(a) * 55;
    beep([660, 880], .1, 'sine', .1);
    addFx(3, (c, t) => {
      c.save(); c.scale(view.k, view.k); c.globalAlpha = Math.min(1, t * 8, (1 - t) * 5); c.translate(x, y); c.rotate(calm ? 0 : t * 1.5);
      c.beginPath(); c.arc(0, 0, size, 0, TAU); c.setLineDash([26, 15]); c.lineCap = 'round'; c.lineWidth = 13; c.strokeStyle = '#1f3d2b'; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#ffd23f'; c.stroke(); c.restore();
    });
    effects[effects.length - 1].hint = true;
  }
  // ---------- The end of a yard ----------
  const seconds = s => { const t = Math.floor(s * 10) / 10; return t < 60 ? `${t.toFixed(1)} seconds` : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`; };
  // With the timer and the hidden count both on, a record doubles their points too. With only one of them on, its point comes after the doubling.
  function score(won) { // what the level paid, as a list of [reason, points] for the results card
    const parts = [], pay = (why, n) => parts.push([why, addPoints(n)]), sum = () => parts.reduce((n, p) => n + p[1], 0);
    const timed = won && game.timer && !game.untimed, unseen = won && game.hide && !game.shown, extras = () => { if (timed) pay('Timer on', RULES.timed); if (unseen) pay('Hidden egg count', RULES.noCount); };
    if (won) {
      pay(yard.wx.bonus ? 'Bonus level' : 'All eggs', yard.wx.bonus ? RULES.bonusWin : RULES.win);
      if (!game.hinted) { pay('No hints', RULES.noHints); bag.price = Math.max(HINT.first, bag.price - HINT.down); }
      if (timed && unseen) extras();
    }
    if (game.quick) parts.push(['Quick finds', game.quick]);
    if (game.lost) parts.push(['Wrong taps', -game.lost]);
    const best = bag.best[game.place];
    if (timed && !(game.used >= best)) {
      bag.best[game.place] = game.used; keep();
      if (best) pay(`New record, ${seconds(game.used)}: points doubled!`, Math.max(0, sum())); else parts.push([`Time to beat next: ${seconds(game.used)}`, 0]);
    }
    if (timed !== unseen) extras();
    game.parts = parts; game.gain = sum(); bag.most.points = Math.max(bag.most.points, game.gain); keep();
  }
  function endHunt(why) { // 'all', 'time', 'done' (said so) or 'skip'
    if (game.phase !== 'hunt') return;
    playing = paused = false; $('hud').hidden = $('pause').hidden = true; $('toast').hidden = true;
    const total = yard.eggs.length, n = foundCount(), won = n === total;
    game.phase = 'result'; game.won = won; game.why = why; game.picked = -1; game.prize = nextPrize();
    if (!game.fun) score(won);
    const step = why === 'skip' ? -1 : stepFor(won, n / total, game.misses, game.hinted, game.used / total);
    game.nextH = game.free || game.easy || yard.wx.bonus ? game.h : Math.min(PACE.top, Math.max(0, game.h + step * (step > 0 ? PACE.climb : PACE.ease)));
    save();
    if (won) { beep([523, 659, 784, 1047, 1319], .11); return showResult(); }
    beep([392, 330, 262], .16);
    // Show what was missed.
    const missed = yard.eggs.filter(e => !e.found); effects = [];
    game.phase = 'hunt'; drawYard(); game.phase = 'result'; bolt = null; if (yard.weather !== 'snow') setShade(Math.min(.2, restShade()));
    for (const e of missed) { addFx(1e9, c => { const p = calm ? 1 : 1 + Math.sin(performance.now() / 260) * .06; putEgg(c, e, e.x, e.y, p); c.save(); c.scale(view.k, view.k); c.beginPath(); c.arc(e.x, e.y, 46 * e.s * p, 0, TAU); c.lineWidth = 9; c.strokeStyle = '#1f3d2b'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ffd23f'; c.stroke(); c.restore(); }); }
    $('missedText').textContent = `${why === 'time' ? "Time's up! " : ''}You missed ${plural(missed.length, 'egg')}.`; $('missed').hidden = false; $('missedGo').focus({ preventScroll: true });
  }
  // Two eggs: one is plastic with a prize, the other is real and only makes a sandwich.
  function nextPrize() { // one from this place's set: first the ones not won yet, then the ones to turn silver and gold
    const set = PRIZES.filter(p => p.place === yard.spec.place), free = set.filter(p => !bag.waiting.includes(p.id)), all = free.length ? free : set, n = p => bag.won[p.id] || 0, low = Math.min(...all.map(n));
    const pool = all.filter(p => n(p) === low); return pool[Math.floor(Math.random() * pool.length)].id;
  }
  function choices() {
    const r = makeRng(yard.seed + 99), keys = r.shuffle(Object.keys(scene.eggs));
    return { good: r.int(0, 1), prize: prizeById(game.prize), looks: [0, 1].map(i => makeEggLook(r, r.pick(scene.eggs[keys[i]]))) };
  }
  const signed = n => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
  const bare = prize => prize.name.replace(/^an? /, '');
  const eggButtons = [...$('choice').children];
  function showResult() {
    effects = []; $('missed').hidden = true; drawYard();
    const total = yard.eggs.length, n = foundCount(), { looks } = choices();
    $('doneTitle').textContent = game.won ? `You found all ${total}!` : `You found ${n} of ${total}`;
    $('tally').hidden = game.fun || !(game.parts || []).length; if (!game.fun) $('tally').replaceChildren(...(game.parts || []).map(([why, n]) => { const li = document.createElement('li'); li.textContent = why; li.className = n < 0 ? 'less' : /record/.test(why) ? 'best' : ''; if (n) { const b = document.createElement('b'); b.textContent = signed(n); li.append(' ', b); } return li; }));
    $('choice').hidden = $('pick').hidden = game.fun;
    if (game.fun) { $('doneText').textContent = `Time: ${clock(game.used)}.${game.free ? '' : ` You have ${plural(game.points, 'point')}.`}`; drawBasket(); $('done').hidden = false; $('done').scrollTop = 0; return showNext(); }
    $('doneText').textContent = `${game.gain ? `${signed(game.gain)} ${Math.abs(game.gain) === 1 ? 'point' : 'points'} for this level` : 'No points for this level'}. You have ${game.points}.`;
    if (yard.trophy && !yard.trophy.found) $('doneText').textContent += ` The ${bare(prizeById(yard.trophy.trophy))} got away, but will hide again.`;
    $('pick').textContent = 'Pick one egg. One is plastic with a prize inside. The other is a real egg.';
    drawBasket(); eggButtons.forEach((b, i) => { b.disabled = false; b.className = ''; drawChoice(b.firstChild, looks[i], null, 0); });
    $('after').hidden = true; $('done').hidden = false; $('done').scrollTop = 0;
    if (game.picked >= 0) openEggs(true); else eggButtons[0].focus({ preventScroll: true });
  }
  function pickEgg(i) {
    if (game.picked >= 0) return;
    game.picked = i; if (i === choices().good) { addPoints(RULES.guess); beep([659, 784, 988, 1319], .09); const { id } = choices().prize; bag.waiting = [...bag.waiting.filter(w => w !== id), id]; keep(); } else beep([330, 262], .18);
    save(); openEggs(calm);
  }
  function openEggs(now) {
    const { good, prize, looks } = choices(), mine = game.picked, right = mine === good, t0 = performance.now();
    eggButtons.forEach((b, i) => { b.disabled = true; b.className = i === mine ? '' : 'other'; });
    $('pick').textContent = right ? `You won ${prize.name}! +${RULES.guess} point. Find it in the next level here to put it on your shelf.` : `An egg sandwich. The other egg had ${prize.name}.`;
    showNext();
    (function grow() {
      const t = performance.now() - t0, at = i => now ? 1 : Math.min(1, Math.max(0, (t - (i === mine ? 0 : 450)) / 380)), ease = u => 1 - (1 - u) ** 3;
      eggButtons.forEach((b, i) => drawChoice(b.firstChild, looks[i], i === good ? prize : null, ease(at(i))));
      if (at(1 - mine) < 1 && !$('done').hidden) requestAnimationFrame(grow);
    })();
  }
  function showNext() {
    const level = game.level + 1, lv = levelFor(specOf(level, game.nextH)), d = game.nextH - game.h, wait = BONUS_AFTER + 1 - level % (BONUS_AFTER + 1);
    $('forecast').textContent = game.free ? `Next: ${game.step < 0 ? 'another normal level' : `${lv.name} again`}, with new hiding places.`
      : game.easy ? 'Next level: just as easy.'
      : lv.bonus ? `Next is a bonus level: ${lv.name}! Win it for ${plural(RULES.bonusWin, 'point')}.`
      : `Next level: ${d > 0 ? 'a bit harder' : d < 0 ? 'a bit easier' : 'about as hard'}. Bonus level in ${plural(wait, 'level')}.`;
    if (!game.free && !game.easy && game.timer && bag.best[game.place]) $('forecast').textContent += ` Time to beat: ${seconds(bag.best[game.place])}.`;
    $('leave').textContent = game.free ? 'Choose another level' : 'Main menu'; $('toShop').hidden = $('toShelf').hidden = !!game.free; $('after').hidden = false; $('next').focus({ preventScroll: true });
  }
  function drawBasket() {
    const c = $('basket').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 600, 400); c.translate(300, 380); c.scale(1.5, 1.5);
    const r = makeRng(yard.seed), straw = '#c98d52';
    for (const [w, col] of [[17, inkOf(straw)], [11, straw]]) { c.beginPath(); c.ellipse(0, -108, 108, 128, 0, Math.PI, 0); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    const eggs = yard.eggs.filter(e => e.found), low = Math.min(eggs.length, 5), top = Math.min(4, Math.max(0, eggs.length - 8)); let i = 0;
    const rows = [[top, -142], [Math.max(0, eggs.length - top - low), -118], [low, -94]];
    for (const [n, y] of rows) for (let k = 0; k < n && i < eggs.length; k++, i++) { c.save(); c.translate((k - (n - 1) / 2) * 42, y + r.range(-5, 5)); c.rotate(r.range(-.4, .4)); c.scale(1.1 * Math.sqrt(eggs[i].size), 1.1 * Math.sqrt(eggs[i].size)); drawEgg(c, eggs[i].look); c.restore(); }
    for (let k = 0; k < 46; k++) blade(c, r.range(-106, 106), -72, r.range(10, 26), r.range(-12, 12), 8, r.pick(['#69b845', '#86cb55', '#4fa33e']));
    shape(c, straw, p => { p.moveTo(-120, -82); p.lineTo(-90, 0); p.quadraticCurveTo(0, 12, 90, 0); p.lineTo(120, -82); p.closePath(); }, () => {
      for (let y = 0, j = 0; y < 90; y += 15, j++) for (let x = -130 + (j % 2) * 15; x < 130; x += 30) { c.beginPath(); c.roundRect(x, -84 + y, 28, 13, 5); c.fillStyle = (x + j) % 4 ? light(straw, .22) : light(straw, .1); c.fill(); }
      c.fillStyle = 'rgba(60,35,20,.18)'; c.fillRect(40, -90, 90, 110);
    });
    shape(c, light(straw, .2), p => p.roundRect(-126, -90, 252, 16, 8));
  }

  const freshSeed = () => Math.floor(Math.random() * 1e9);
  function start(seed, spec = fresh(), size = newSize(), topEdge) {
    yard = buildYard(seed, size[0], size[1], spec, topEdge); flutter = null; effects = []; newWeather();
  }
  function show(...ids) { for (const id of ['title', 'hud', 'pause', 'missed', 'done', 'shop', 'shelf', 'help']) $(id).hidden = !ids.includes(id); }
  function newGame(extra) {
    game = purse({ place, easy: prefs.easy, timer: prefs.timer, hide: prefs.hide, h: 0, level: 1, ...extra });
    nextYard(!game.free && !yard.wx.bonus && yard.spec.h === 0 && !foundCount()); // the yard behind the title is ready to use
  }
  function nextYard(keep_) { // keep_: play the yard that is already there
    game.fun = !!(game.free || game.easy); game.spare = game.easy && !game.free ? EASY_HINTS : 0;
    const spec = specOf(game.level, game.h), lv = levelFor(spec); if (!game.fun) spec.trophy = bag.waiting.filter(fromHere).at(-1); if (spec.trophy) keep_ = false;
    Object.assign(game, { misses: 0, hinted: 0, quick: 0, lost: 0, run: 0, lastAt: 0, shown: false, untimed: false, parts: [], used: 0, time: lv.seconds, phase: 'hunt', picked: -1 });
    if (!game.fun) { bag.top[place] = Math.max(bag.top[place] || 0, game.level); keep(); }
    if (!keep_) { start(freshSeed(), spec); fit(); }
    effects = []; playing = true; paused = false; show('hud'); showHud(); drawYard(); save();
    toast(game.free ? `Freeplay: ${game.step < 0 ? 'normal level' : lv.name}` : lv.bonus ? `Level ${game.level}. Bonus: ${lv.name}!${yard.trophy ? ' Find your trophy too.' : ''}` : `Level ${game.level}${yard.trophy ? '. Your trophy is hiding here too!' : ''}`);
    $('say').textContent = `${yard.eggs.length} eggs are hidden.${yard.trophy ? ' So is a trophy.' : ''}`;
  }
  // Each place keeps its own game, so you can leave and continue later, even on another day.
  let games = {}, prefs = { easy: false, timer: false, hide: false, place: 'backyard', eggs: 2 };
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* it still works until the page closes */ } };
  function save() { // Freeplay is not kept
    if (!game || game.free) return;
    games[game.place] = JSON.parse(JSON.stringify({ layout: LAYOUT, game, seed: yard.seed, size: [yard.W, yard.H], spec: yard.spec, topEdge: yard.topEdge, found: yard.eggs.map(e => e.found) })); write(SAVE, games);
  }
  // Points, hints, trophies and decorations belong to the player, whichever place is being played.
  const BAG = 'easter-egg-shelf';
  let bag = { points: 0, hints: 0, price: HINT.first, won: {}, waiting: [], own: [], off: [], best: {}, top: {}, most: { run: 0, points: 0, clean: 0 }, clean: 0 };
  // best: the record time for each place, in seconds. top: the highest level there. clean: eggs found since the last wrong tap.
  const keep = () => write(BAG, bag);
  const purse = g => Object.defineProperties(g, Object.fromEntries(['points', 'hints'].map(k => [k, { enumerable: true, configurable: true, get: () => bag[k], set: v => { bag[k] = v; keep(); } }])));
  function openBag() {
    const old = read(BAG), ids = (list, from) => Array.isArray(list) ? [...new Set(list)].filter(id => from.some(x => x.id === id)) : [];
    for (const [id] of PRIZE_SETS) { const s = games[id], n = Math.max(s && s.game && !s.game.easy && +s.game.level || 0, old && old.top && +old.top[id] || 0); if (n) bag.top[id] = n; }
    if (!old) { bag.points = Object.values(games).reduce((n, s) => n + (s && s.game && +s.game.points || 0), 0); return; } // points from before there was a store
    bag = { points: Math.max(0, +old.points || 0), hints: Math.max(0, +old.hints || 0), price: Math.max(HINT.first, +old.price || 0), won: {}, waiting: ids(old.waiting, PRIZES), own: ids(old.own, DECOR), off: ids(old.off, DECOR), best: {}, top: bag.top, most: { run: 0, points: 0, clean: 0 }, clean: +old.clean || 0 };
    for (const k in bag.most) bag.most[k] = old.most && +old.most[k] || 0;
    for (const [id] of PRIZE_SETS) if (old.best && old.best[id] > 0) bag.best[id] = +old.best[id];
    for (const p of PRIZES) if (old.won && old.won[p.id] > 0) bag.won[p.id] = +old.won[p.id];
  }
  const fromHere = id => prizeById(id).place === place; // a place only ever hides the trophies that were won there
  const pickedUp = old => old.game.phase === 'result' && (old.game.picked >= 0 || old.game.fun); // that level is finished, so the next one is up
  function resume() {
    const old = games[place]; if (!old) return newGame();
    try {
      game = purse(JSON.parse(JSON.stringify(old.game))); game.timer = prefs.timer; game.hide = prefs.hide; game.run = 0;
      const eased = prefs.easy && !game.easy; game.easy = prefs.easy; if (eased) game.h = game.nextH = 0;
      const stale = (old.layout || 1) !== LAYOUT || (phone() && old.size[0] < old.size[1]); // an upright yard from before phones played sideways
      if (pickedUp(old) || (stale && game.phase === 'result')) { game.level++; game.h = game.nextH; return nextYard(); }
      if (game.phase === 'hunt' && !!game.fun !== prefs.easy || stale) return nextYard(); // Easy was switched on or off: this level starts again
      game.fun = !!game.fun; game.spare = game.spare || 0;
      if (old.spec.trophy && !fromHere(old.spec.trophy)) delete old.spec.trophy; // saved by 1.7, which mixed the places up: that trophy goes back to waiting
      start(old.seed, old.spec, old.size, old.topEdge); if (game.phase === 'result' && !(game.prize && fromHere(game.prize))) game.prize = nextPrize();
      if (yard.eggs.length !== old.found.length) return nextYard();
      yard.eggs.forEach((e, i) => { e.found = old.found[i]; }); if (yard.trophy) yard.trophy.found = !bag.waiting.includes(yard.trophy.trophy);
      if (game.phase === 'hunt' && !foundCount() && (wide() > tall()) !== (yard.W > yard.H)) start(old.seed, old.spec); // the screen was turned
      fit(); effects = [];
      if (game.phase !== 'hunt') { show(); return showResult(); }
      if (rule().counter && foundCount() === yard.eggs.length) { show(); return endHunt('all'); }
      playing = true; paused = false; show('hud'); showHud(); drawYard(); save(); toast(`Level ${game.level}${yard.wx.bonus ? `. Bonus: ${yard.wx.name}!` : ''}`);
    } catch { delete games[place]; newGame(); }
  }
  function pause(on) { if (!playing) return; paused = on; game.run = 0; $('pause').hidden = !on; $('skip').hidden = !rule().counter; $('quit').textContent = game.free ? 'Choose another level' : 'Main menu'; if (on) { save(); $('resume').focus({ preventScroll: true }); } }

  cFx.addEventListener('click', tap);
  // ---------- Main screen ----------
  const button = (text, press) => { const b = document.createElement('button'); b.textContent = text; b.addEventListener('click', press); return b; };
  const upper = s => s[0].toUpperCase() + s.slice(1), setPref = (key, v) => { prefs[key] = v; write(PREFS, prefs); paintTitle(); };
  const options = [...document.querySelectorAll('[data-option]')];
  let sure = false; // starting over asks twice
  function paintTitle() {
    for (const b of $('places').children) b.setAttribute('aria-pressed', b.dataset.place === place);
    const old = games[place], level = old && old.game.level + (pickedUp(old) ? 1 : 0);
    for (const c of options) c.checked = prefs[c.dataset.option]; $('mainRule').textContent = prefs.easy ? `Find the 12 hidden eggs just for fun. Easy has ${EASY_HINTS} free hints on every level, but no points, prizes or bonus levels.` : 'Find the 12 hidden eggs to earn points and win trophies. Levels slowly get harder, and every fifth one is a wild bonus.';
    $('go').firstChild.textContent = old ? 'Continue' : 'Start'; $('where').textContent = old ? `Level ${level}, ${plural(bag.points, 'point')}` : ''; $('where').hidden = !old;
    $('again').hidden = !old; $('again').textContent = sure ? `Yes, erase level ${level} and start over` : 'Start over'; $('again').classList.toggle('sure', sure);
    $('eggs').replaceChildren(...EGG_LEVELS.map(([name], i) => { const b = button(name, () => { beep([660], 0); setPref('eggs', i); $('eggs').children[i].focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', i === prefs.eggs); return b; }));
    $('levels').replaceChildren(...[{ name: 'normal level' }, ...BONUS[place]].map((w, i) => { const b = button(upper(w.name), () => { beep([523, 784], .09); newGame({ free: true, easy: false, step: i - 1, h: EGG_LEVELS[prefs.eggs][1] }); }); b.dataset.test = i - 1; return b; }));
  }
  function openTitle(free) {
    playing = paused = false; game = null; sure = false; $('toast').hidden = true; start(freshSeed()); fit();
    $('main').hidden = free; $('free').hidden = !free; paintTitle(); show('title'); $('title').scrollTop = 0;
  }
  const leave = () => { const free = game.free; save(); openTitle(free); };
  for (const b of $('places').children) b.addEventListener('click', () => { if (b.dataset.place === place) return; place = b.dataset.place; sure = false; beep([660], 0); setPref('place', place); start(freshSeed()); fit(); });
  for (const c of options) c.addEventListener('change', () => setPref(c.dataset.option, c.checked));
  $('go').addEventListener('click', () => { beep([523, 784], .09); resume(); });
  $('turn').addEventListener('click', () => { $('turn').hidden = true; });
  $('again').addEventListener('click', () => { if (!sure) { sure = true; return paintTitle(); } sure = false; delete games[place]; write(SAVE, games); beep([523, 784], .09); newGame(); });
  $('toFree').addEventListener('click', () => { sure = false; $('main').hidden = true; $('free').hidden = false; paintTitle(); $('title').scrollTop = 0; });
  $('toMain').addEventListener('click', () => { $('main').hidden = false; $('free').hidden = true; $('title').scrollTop = 0; });
  $('leave').addEventListener('click', leave);
  // ---------- The store and the prize shelf ----------
  let shelfFrom = 'done', shelfCells = [], shelfTimer = 0;
  function openShop() {
    $('coins').textContent = plural(game.points, 'point'); $('hintsHave').textContent = `You have ${game.hints}.`; $('buyHint').textContent = plural(bag.price, 'point'); $('buyHint').setAttribute('aria-label', `Buy a hint for ${plural(bag.price, 'point')}`); $('buyHint').classList.toggle('poor', game.points < bag.price);
    $('hintRule').textContent = `Each one you buy adds ${plural(HINT.up, 'point')} to the price. Each level you clear without a hint takes ${HINT.down} off, down to ${HINT.first}.`;
    $('wares').replaceChildren(...DECOR.map(d => {
      const own = bag.own.includes(d.id), b = button('', () => buy(d)), cv = document.createElement('canvas'), name = document.createElement('b'), price = document.createElement('span'); cv.width = cv.height = 220;
      const c = cv.getContext('2d'); c.scale(2, 2); c.translate(55, 54); d.draw(c, 1); name.textContent = d.name; price.textContent = own ? 'Yours' : plural(d.price, 'point');
      b.append(cv, name, price); b.className = own ? 'own' : game.points < d.price ? 'poor' : ''; b.dataset.ware = d.id; return b;
    }));
    show('shop');
  }
  const short = n => { beep([190], 0, 'sine', .07); toast(`You need ${plural(n, 'more point')}.`); };
  function buy(d) {
    if (bag.own.includes(d.id)) return toast(`${d.name} is already on your shelf.`);
    if (game.points < d.price) return short(d.price - game.points);
    bag.own.push(d.id); for (const o of DECOR) if (d.kind && o.kind === d.kind && o !== d && !bag.off.includes(o.id)) bag.off.push(o.id); bag.off = bag.off.filter(id => id !== d.id);
    game.points -= d.price; save(); beep([523, 784, 1047], .07); const at = $('shop').scrollTop; openShop(); $('shop').scrollTop = at; $('wares').querySelector(`[data-ware="${d.id}"]`).focus({ preventScroll: true }); toast(`${d.name}: it's on your shelf now.`);
  }
  function openShelf(from) { shelfFrom = from; show('shelf'); $('shelf').scrollTop = 0; $('label').textContent = ''; paintRecords(); paintShelf(); paintDecor(); $('fromShelf').focus({ preventScroll: true }); }
  function paintShelf() {
    clearTimeout(shelfTimer); if ($('shelf').hidden) return;
    const big = tall() > wide() * 1.05, [w, h] = shelfSize(big), cv = $('cabinet'), k = Math.min(2, Math.max(1, devicePixelRatio || 1)) * 1.1; if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.style.setProperty('--shape', w / h); }
    const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); shelfCells = drawShelf(c, big, bag, calm ? 1 : performance.now() / 1000);
    if (!calm && ['lights', 'sparkle', 'disco'].some(id => bag.own.includes(id) && !bag.off.includes(id))) shelfTimer = setTimeout(paintShelf, 90);
  }
  const RECORDS = [['Most quick eggs in a row', () => bag.most.run], ['Most points in one level', () => bag.most.points], ['Most eggs, no wrong taps', () => bag.most.clean]]; // take a line out to drop that record
  function paintRecords() {
    const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; }, row = (tag, ...cells) => { const tr = document.createElement('tr'); tr.append(...cells.map((t, i) => el(i ? tag : 'th', t))); return tr; };
    $('byPlace').replaceChildren(row('th', 'Records', 'Fastest time', 'Highest level'), ...PRIZE_SETS.map(([id, label]) => row('td', label, bag.best[id] ? seconds(bag.best[id]) : '–', bag.top[id] || '–')));
    $('most').replaceChildren(...RECORDS.map(([label, value]) => { const li = el('li', label); li.append(el('b', value() || '–')); return li; }));
  }
  $('toRecords').addEventListener('click', () => $('recordBox').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' }));
  function paintDecor() {
    const won = PRIZES.filter(p => bag.won[p.id]).length; $('shelfCount').textContent = `${won} of ${PRIZES.length} trophies`;
    if (!$('label').textContent) $('label').textContent = won ? 'Tap a trophy to see what it is.' : 'Win a prize egg, then find the trophy in the next level.';
    $('decor').replaceChildren(...bag.own.map(id => { const d = decorById(id), b = button(d.name, () => { const off = bag.off.includes(id); bag.off = off ? bag.off.filter(x => x !== id) : [...bag.off, id]; if (off && d.kind) for (const o of DECOR) if (o.kind === d.kind && o !== d && !bag.off.includes(o.id)) bag.off.push(o.id); keep(); beep([660], 0); paintDecor(); paintShelf(); [...$('decor').children].find(x => x.textContent === d.name).focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', !bag.off.includes(id)); return b; }));
    $('decor').hidden = !bag.own.length;
  }
  $('cabinet').addEventListener('click', e => {
    const cv = $('cabinet'), k = shelfSize(tall() > wide() * 1.05)[0] / cv.offsetWidth, x = e.offsetX * k, y = e.offsetY * k, hit = shelfCells.find(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h); if (!hit) return;
    const n = bag.won[hit.prize.id] || 0, where = PRIZE_SETS.find(s => s[0] === hit.prize.place)[1]; beep([n ? 784 : 330], 0);
    $('label').textContent = n ? `${upper(bare(hit.prize))}, ${METALS[Math.min(3, n) - 1][0].toLowerCase()}. Found ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}.${n < 3 ? ` Find it again for ${METALS[n][0].toLowerCase()}.` : ''}` : bag.waiting.includes(hit.prize.id) ? `You won this one. It is waiting for you to find it: ${where}.` : `Not found yet. Win it in a prize egg: ${where}.`;
  });
  $('buyHint').addEventListener('click', () => { if (game.points < bag.price) return short(bag.price - game.points); game.points -= bag.price; bag.price += HINT.up; game.hints++; save(); beep([660, 880], .1, 'sine', .1); const at = $('shop').scrollTop; openShop(); $('shop').scrollTop = at; toast(`You have ${plural(game.hints, 'hint')}.`); });
  $('toShop').addEventListener('click', () => { openShop(); $('shop').scrollTop = 0; $('fromShop').focus({ preventScroll: true }); });
  const backToResult = () => { show('done'); $('next').focus({ preventScroll: true }); };
  $('fromShop').addEventListener('click', backToResult);
  $('shopShelf').addEventListener('click', () => openShelf('shop'));
  $('toShelf').addEventListener('click', () => openShelf('done'));
  $('titleShelf').addEventListener('click', () => openShelf('title'));
  $('fromShelf').addEventListener('click', () => { if (shelfFrom === 'shop') openShop(); else if (shelfFrom === 'title') show('title'); else backToResult(); });
  // ---------- The page about points and prizes ----------
  function openHelp() {
    const row = ([n, title, text]) => { const li = document.createElement('li'), b = document.createElement('b'), d = document.createElement('div'), h = document.createElement('strong'); b.textContent = n; h.textContent = title; d.append(h, ` ${text}`); li.append(b, d); if (n[0] === '−') li.className = 'less'; return li; };
    $('hintPrice').textContent = `The first hint costs ${plural(HINT.first, 'point')}. Each one you buy adds ${HINT.up} to the price, and each level you clear without a hint takes ${HINT.down} off, down to ${HINT.first}. The next one costs ${plural(bag.price, 'point')}.`;
    $('easyRule').textContent = `Easy has no points, prizes or records, and gives ${EASY_HINTS} free hints on every level. You can still use the store and your prize shelf, but Easy levels don\'t lower the price of hints. A trophy you haven't found yet waits until Easy is off.`;
    $('ways').replaceChildren(...[
      [`+${RULES.win}`, 'Clear a level.', `Find all ${RULES.eggs} eggs. A bonus level pays ${RULES.bonusWin}.`],
      [`+${RULES.noHints}`, 'Use no hints.', 'Clear the level without one.'],
      [`+${RULES.timed}`, 'Turn on the Timer.', 'Find every egg before the time runs out.'],
      [`+${RULES.noCount}`, 'Hide the egg count.', 'Keep it hidden for the whole level, find every egg, then press "I\'m done".'],
      [`+${RULES.quick}`, 'Find eggs quickly.', `Find them less than ${RULES.quickTime} seconds apart. The ${RULES.quickFrom}rd in a row pays, and so does every one after it until you slow down or pause.`],
      ['×2', 'Beat your record time.', 'With the Timer on, clear a level faster than your record for that place to double what the level paid. The Timer point is added after the doubling, unless the egg count is hidden too: then both points are doubled. Your first time in a place sets the record.'],
      [`+${RULES.guess}`, 'Pick the prize egg.', 'After each level, one of two eggs holds a prize. This point is never doubled.'],
      [`−${RULES.wrongTap}`, 'Tap where there\'s no egg.', 'Your points never go below 0.']].map(row));
    show('help'); $('help').scrollTop = 0; $('fromHelp').focus({ preventScroll: true });
  }
  $('toHelp').addEventListener('click', openHelp);
  $('fromHelp').addEventListener('click', () => { show('title'); $('toHelp').focus({ preventScroll: true }); });
  // The flashlight follows a mouse. On a touch screen only a drag moves it, so it holds still for a tap.
  let press = null, dragged = false;
  cFx.addEventListener('pointerdown', e => { if (!e.isPrimary) return; press = { x: e.clientX, y: e.clientY }; dragged = false; });
  cFx.addEventListener('pointermove', e => {
    if (!e.isPrimary || !yard.wx.torch || paused) return;
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) dragged = true;
    const touch = e.pointerType === 'touch'; if (touch && !dragged) return;
    const at = onPage(e.clientX, e.clientY); aimTorch((at.x - view.x) / view.scale, (at.y - view.y - (touch ? 46 : 0)) / view.scale); // on a phone, the light sits just above the finger
  });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, e => { if (e.isPrimary) press = null; });
  eggButtons.forEach((b, i) => b.addEventListener('click', () => pickEgg(i)));
  $('next').addEventListener('click', () => { game.level++; game.h = game.nextH; nextYard(); });
  $('missedGo').addEventListener('click', showResult);
  $('finish').addEventListener('click', () => { if (playing && !paused) endHunt('done'); });
  $('menu').addEventListener('click', () => pause(true));
  $('resume').addEventListener('click', () => pause(false));
  $('skip').addEventListener('click', () => endHunt('skip'));
  $('quit').addEventListener('click', leave);
  for (const a of document.querySelectorAll('a.plain')) a.addEventListener('click', save); // the game is waiting when the player comes back
  addEventListener('keydown', e => { if (e.key === 'Escape' && playing) pause(!paused); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing && rule().timed) pause(true); });
  $('hint').addEventListener('click', hint);
  const paintMute = () => { $('waves').style.display = soundOn ? '' : 'none'; $('cross').style.display = soundOn ? 'none' : ''; $('mute').setAttribute('aria-pressed', soundOn); };
  $('mute').addEventListener('click', () => { soundOn = !soundOn; paintMute(); beep([660]); });
  paintMute();
  let waiting;
  const resized = () => {
    turnPage(); clearTimeout(waiting);
    waiting = setTimeout(() => {
      // Before anything is found, a turned screen gets a yard made to fit it.
      const turned = (wide() > tall()) !== (yard.W > yard.H);
      const loose = phone() && Math.abs(newSize()[0] / yard.W - 1) > .03; // going full screen changes the shape a little
      if ((turned || (loose && (!game || game.used < 4))) && !foundCount() && (!game || game.phase === 'hunt')) start(yard.seed, yard.spec);
      fit(); paintShelf(); if (playing) { showHud(); save(); }
    }, 150);
  };
  addEventListener('resize', resized); if (window.visualViewport) visualViewport.addEventListener('resize', resized);

  games = read(SAVE) || {}; openBag(); prefs = { ...prefs, ...read(PREFS) }; if (!SCENES[prefs.place]) prefs.place = 'backyard'; if (!EGG_LEVELS[prefs.eggs]) prefs.eggs = 2; place = prefs.place;
  turnPage(); $('turn').hidden = !side; $('tip').hidden = !needsTip(); document.documentElement.classList.toggle('swipe', needsTip());
  openTitle(false);
  { const asked = /^#yard-(\d+)$/.exec(location.hash); if (asked) { start(+asked[1]); fit(); } }
  if (document.fonts) document.fonts.load('800 20px Grandstander').then(f => { if (f.length && scene.signs) fit(); }).catch(() => {}); // redraw the store's signs once their lettering has arrived
  requestAnimationFrame(t => { last = t; frame(t); });
  window.eggHunt = { get bag() { return bag; }, get game() { return game; }, levelFor, stepFor, stepOf, BONUS, get yard() { return yard; }, get view() { return view; }, get playing() { return playing; }, drawYard, buildYard, look };
})();
