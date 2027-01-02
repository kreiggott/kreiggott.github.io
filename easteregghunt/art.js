// Shared drawing tools: random numbers, colors, leaves, grass and eggs.
'use strict';
const TAU = Math.PI * 2;

// Seeded random numbers, so a yard can be redrawn exactly the same way.
function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
  r.pick = list => list[Math.floor(r() * list.length)];
  r.chance = p => r() < p;
  r.seed = () => Math.floor(r() * 4294967296);
  r.shuffle = list => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  return r;
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const dark = (c, t = .25) => mix(c, '#17331f', t);
const light = (c, t = .25) => mix(c, '#fffbe0', t);
const inkOf = c => mix(c, '#1b2a1e', .62);

// Fill a path, paint shading inside it, then outline it.
function shape(c, fill, path, shade, line = 3) {
  const p = new Path2D();
  path(p);
  c.fillStyle = fill;
  c.fill(p);
  if (shade) { c.save(); c.clip(p); shade(c); c.restore(); }
  if (line) { c.lineWidth = line; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = inkOf(typeof fill === 'string' ? fill : '#666666'); c.stroke(p); }
}
function oval(c, x, y, rx, ry, fill, line = 0, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fillStyle = fill; c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = inkOf(fill); c.stroke(); }
}
function poly(p, pts) { pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); }
function roundBox(p, x, y, w, h, r) { p.roundRect(x, y, w, h, r); }
function strokeLine(c, pts, color, w) {
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke();
}

// A puffy clump of leaves.
function leafClump(c, r, cx, cy, rx, ry, col, flat = 0) {
  const n = Math.max(7, Math.round((rx + ry) / 15)), at = [], off = r() * TAU;
  for (let i = 0; i < n; i++) {
    const a = off + i / n * TAU, k = r.range(.9, 1.03);
    let y = Math.sin(a) * ry * k;
    if (flat && y > ry * flat) y = ry * flat;
    at.push([cx + Math.cos(a) * rx * k, cy + y, a]);
  }
  shape(c, dark(col, .24), p => {
    p.moveTo(at[0][0], at[0][1]);
    for (let i = 0; i < n; i++) {
      const b = at[(i + 1) % n], a = at[i];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      p.bezierCurveTo(a[0] + dy * .5, a[1] - dx * .5, b[0] + dy * .5, b[1] - dx * .5, b[0], b[1]);
    }
    p.closePath();
  }, () => {
    oval(c, cx - rx * .1, cy - ry * .2, rx * 1.02, ry * .98, col);
    oval(c, cx - rx * .3, cy - ry * .48, rx * .62, ry * .52, light(col, .17));
    const marks = Math.round(rx * ry / 120);
    for (let i = 0; i < marks; i++) {
      const a = r() * TAU, k = Math.sqrt(r()) * 1.05, x = Math.cos(a) * k, y = Math.sin(a) * k;
      const lit = (-x * .5 - y) + r.range(-.5, .5);
      oval(c, cx + x * rx, cy + y * ry, r.range(6, 9), r.range(2.6, 3.8), lit > .25 ? light(col, .34) : dark(col, lit > -.35 ? .16 : .36), 0, r.range(-.9, .9));
    }
  });
}
function blossom(c, x, y, s, col, mid = '#ffd23f') {
  c.fillStyle = dark(col, .28);
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * TAU / 5 - 1.57) * s * .62, y + 1 + Math.sin(i * TAU / 5 - 1.57) * s * .62, s * .56, 0, TAU); c.fill(); }
  c.fillStyle = col;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * TAU / 5 - 1.57) * s * .6, y + Math.sin(i * TAU / 5 - 1.57) * s * .6, s * .46, 0, TAU); c.fill(); }
  oval(c, x, y, s * .32, s * .32, mid);
}
function blade(c, x, y, h, lean, w, col) {
  c.beginPath(); c.moveTo(x - w / 2, y);
  c.quadraticCurveTo(x - w / 2 + lean * .15, y - h * .6, x + lean, y - h);
  c.quadraticCurveTo(x + w / 2 + lean * .35, y - h * .5, x + w / 2, y);
  c.closePath(); c.fillStyle = col; c.fill();
}

// ---- Eggs ----
// Eggs are 46 wide and 58 tall, drawn around their own center.
const EGG = { w: 46, h: 58 };
function insideEgg(x, y, grow = 0) { // is this point on the egg?
  const hh = EGG.h / 2 + grow, t = y / hh;
  if (t <= -1 || t >= 1) return false;
  const half = (EGG.w / 2 + grow) * Math.sqrt(1 - t * t) * (1 + .15 * t - .02);
  return Math.abs(x) <= half;
}
function eggPath(p) {
  const hh = EGG.h / 2;
  for (let i = 0; i <= 40; i++) {
    const a = i / 40 * TAU, t = -Math.cos(a), s = Math.sin(a);
    const x = EGG.w / 2 * s * (1 + .15 * t - .02), y = hh * t;
    i ? p.lineTo(x, y) : p.moveTo(x, y);
  }
  p.closePath();
}
const PATTERNS = {
  stripes(c, r, a, b) { const n = r.int(3, 5), h = 60 / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(-30, -30 + i * h + h * .25, 60, h * .5); } },
  waves(c, r, a, b) { const g = r.range(13, 17); for (let i = -2; i < 3; i++) { c.beginPath(); for (let x = -28; x <= 28; x += 2) c.lineTo(x, i * g + Math.sin(x / 4.5) * 3.6 + 4); c.strokeStyle = i % 2 ? b : a; c.lineWidth = 5; c.stroke(); } },
  zigzag(c, r, a, b) { const g = r.range(13, 17); for (let i = -2; i < 3; i++) { c.beginPath(); for (let k = -4; k <= 4; k++) c.lineTo(k * 7, i * g + (k % 2 ? 5 : -4) + 4); c.strokeStyle = i % 2 ? b : a; c.lineWidth = 4.6; c.lineJoin = 'miter'; c.stroke(); } },
  dots(c, r, a, b) { const s = r.range(3.4, 5); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) oval(c, i * 13 + (j % 2 ? 6.5 : 0), j * 10.5, s, s, j % 2 ? b : a); },
  speckles(c, r, a, b) { for (let i = 0; i < 46; i++) oval(c, r.range(-24, 24), r.range(-29, 29), r.range(1.2, 3.6), r.range(1, 2.8), r.chance(.65) ? a : b, 0, r() * 3); },
  band(c, r, a, b) { c.fillStyle = a; c.fillRect(-30, -9, 60, 20); for (let i = -3; i <= 3; i++) oval(c, i * 11, 1, 3.6, 5.5, b); c.fillStyle = b; c.fillRect(-30, -14, 60, 3); c.fillRect(-30, 13, 60, 3); },
  leaves(c, r, a, b) { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = i * 14 + (j % 2 ? 7 : 0), y = j * 13; oval(c, x - 2.6, y, 5.4, 2.5, a, 0, .8); oval(c, x + 2.6, y, 5.4, 2.5, b, 0, -.8); } },
  flowers(c, r, a, b) { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = i * 18 + (j % 2 ? 9 : 0), y = j * 14; for (let k = 0; k < 5; k++) oval(c, x + Math.cos(k * 1.257) * 3.8, y + Math.sin(k * 1.257) * 3.8, 2.7, 2.7, a); oval(c, x, y, 2, 2, b); } },
  checks(c, r, a, b) { for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if ((i + j) & 1) { c.fillStyle = j & 1 ? a : b; c.fillRect(i * 9 - 4.5, j * 9 - 4.5, 9, 9); } },
};
function makeEggLook(r, scheme) {
  const [a, b] = r.chance(.5) ? [scheme[1], scheme[2]] : [scheme[2], scheme[1]];
  return { base: scheme[0], a, b, pattern: r.pick(Object.keys(PATTERNS)), seed: r.seed(), turn: r.range(-.25, .25) };
}
function drawEgg(c, look) {
  const r = makeRng(look.seed);
  shape(c, look.base, eggPath, () => {
    c.save(); c.rotate(look.turn); (PATTERNS[look.pattern] || CAMO[look.pattern])(c, r, look.a, look.b); c.restore();
    const g = c.createRadialGradient(-7, -10, 6, 0, 0, 36);
    g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,35,45,.42)');
    c.fillStyle = g; c.fillRect(-32, -32, 64, 64);
    oval(c, -9, -14, 4.2, 7.5, look.dull ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.75)', 0, .4);
  }, 2.6);
}

// Patterns copied from the things eggs hide in, for harder levels.
const CAMO = {
  foliage(c, r, a, b) { for (let i = 0; i < 26; i++) oval(c, r.range(-22, 22), r.range(-28, 28), r.range(5, 7.5), r.range(2.2, 3.2), i % 2 ? a : b, 0, r.range(-.9, .9)); },
  petals(c, r, a, b) { for (let i = 0; i < 12; i++) oval(c, r.range(-22, 22), r.range(-28, 28), 6, 2.6, b, 0, r.range(-.9, .9)); for (let i = 0; i < 7; i++) blossom(c, r.range(-20, 20), -26 + i * 9, r.range(7, 9), a, a === '#ffb52e' ? '#a85a1c' : '#ffd23f'); },
  blades(c, r, a, b) { for (let i = 0; i < 26; i++) blade(c, r.range(-24, 24), r.range(0, 34), r.range(22, 42), r.range(-9, 9), 7, i % 3 ? a : b); },
  grain(c, r, a, b) { for (let i = 0; i < 20; i++) { const x = r.range(-22, 22), y = r.range(-26, 22); strokeLine(c, [[x, y], [x + r.range(-2, 2), y + r.range(8, 20)]], i % 2 ? a : b, 2.4); } },
  planks(c, r, a, b) { for (let x = -24; x < 26; x += 16) { c.fillStyle = a; c.fillRect(x, -32, 7, 64); strokeLine(c, [[x, -32], [x, 32]], b, 2.2); } },
  boards(c, r, a, b) { for (let y = -24; y < 30; y += 16) { c.fillStyle = a; c.fillRect(-26, y, 52, 7); strokeLine(c, [[-26, y], [26, y]], b, 2.4); } },
  plain(c, r, a, b) { c.fillStyle = b; c.fillRect(7, -32, 30, 64); c.fillStyle = a; c.fillRect(-15, -32, 5, 64); },
  soil(c, r, a, b) { for (let i = 0; i < 40; i++) oval(c, r.range(-23, 23), r.range(-28, 28), r.range(2, 4), r.range(1.6, 3), i % 2 ? a : b); },
  stone(c, r, a, b) { oval(c, 12, 12, 20, 26, b); oval(c, -8, -18, 10, 6, a, 0, -.3); for (let i = 0; i < 9; i++) oval(c, r.range(-20, 20), r.range(-24, 24), 2.6, 1.8, '#7fa35a'); },
  rings(c, r, a, b) { oval(c, 0, 0, 18, 24, a); for (let k = 15; k > 2; k -= 5) { c.beginPath(); c.ellipse(0, 0, k, k * 1.3, 0, 0, TAU); c.strokeStyle = b; c.lineWidth = 2; c.stroke(); } },
  wedges(c, r, a, b) { for (let i = 0; i < 6; i += 2) { c.fillStyle = [a, b, '#ffd23f'][i / 2]; c.beginPath(); c.moveTo(-3, -6); c.arc(-3, -6, 60, i * TAU / 6, (i + 1) * TAU / 6); c.fill(); } },
  bricks(c, r, a, b) { for (let y = -30, j = 0; y < 30; y += 12, j++) { strokeLine(c, [[-26, y], [26, y]], a, 2.4); for (let x = -30 + (j % 2) * 11; x < 26; x += 22) strokeLine(c, [[x, y], [x, y + 12]], a, 2.4); } c.fillStyle = b; c.globalAlpha = .35; c.fillRect(-4, -18, 18, 12); c.fillRect(-20, 6, 18, 12); c.globalAlpha = 1; },
  mesh(c, r, a, b) { for (let i = -60; i < 60; i += 11) { strokeLine(c, [[i, -32], [i + 64, 32]], a, 2); strokeLine(c, [[i, 32], [i + 64, -32]], b, 2); } },
  weave(c, r, a, b) { for (let y = -32, j = 0; y < 32; y += 8, j++) for (let x = -30 + j % 2 * 9; x < 30; x += 18) { c.fillStyle = j % 2 ? a : b; c.fillRect(x, y, 10, 8); } },
  ribbon(c, r, a) { for (let i = 0; i < 20; i++) oval(c, -20 + i % 5 * 10, -24 + (i / 5 | 0) * 15, 2.4, 2.4, '#fffdf2'); c.fillStyle = a; c.fillRect(-5, -32, 10, 64); c.fillRect(-26, -4, 52, 9); },
  stars(c, r, a, b) { for (let i = 0; i < 9; i++) { const x = r.range(-20, 20), y = -26 + i * 6.5, s = r.range(5, 8); c.fillStyle = i % 2 ? a : b; c.beginPath(); poly(c, Array.from({ length: 10 }, (_, k) => { const t = k / 10 * TAU, q = k % 2 ? s * .5 : s; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; })); c.fill(); } },
  gumballs(c, r, a, b) { for (let y = -30, j = 0; y < 32; y += 9, j++) for (let x = -26 + j % 2 * 5; x < 28; x += 11) oval(c, x, y, 5.4, 5.4, r.pick([a, b, '#b678e0', '#3fae8c', '#f26d9b']), 1.1); },
  hazard(c, r, a) { c.fillStyle = a; for (let x = -70; x < 40; x += 26) { c.beginPath(); poly(c, [[x, 32], [x + 50, -32], [x + 63, -32], [x + 13, 32]]); c.fill(); } },
  blanket(c, r, a) { for (let x = -24; x < 30; x += 12) strokeLine(c, [[x + 3, -34], [x - 6, 34]], a, 4.5); },
};
const matchLook = (r, [base, a, b, pattern]) => ({ base, a, b, pattern, seed: r.seed(), turn: 0, dull: true });

// Turn a finished picture into its snow-covered self: fills go white, dark outlines stay, snow sits on top.
function frost(cv, k, wash = .3, cap = 9, depth = 0) { // depth 0 to 1: how much detail the snow hides
  const c = cv.getContext('2d'), w = cv.width, h = cv.height;
  const copy = () => { const t = document.createElement('canvas'); t.width = w; t.height = h; const q = t.getContext('2d'); q.drawImage(cv, 0, 0); return [t, q]; };
  const [was] = copy();
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'color-dodge'; c.fillStyle = mix('#7c7c7c', '#9a9a9a', depth); c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-in'; c.drawImage(was, 0, 0);
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = wash; c.fillStyle = '#dfe8f2'; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
  if (cap) {
    const [t, q] = copy();
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffffff'; q.fillRect(0, 0, w, h);
    q.globalCompositeOperation = 'destination-out'; q.drawImage(was, 0, cap * k);
    c.drawImage(t, 0, 2.6 * k);
  }
  c.restore(); return cv;
}
