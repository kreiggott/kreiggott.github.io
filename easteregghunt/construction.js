// The construction site: a steel high-rise going up behind a chain link fence, and everything lying around it.
// It works like the backyard; see the top of backyard.js for what each object returns.
'use strict';

(() => {
  const STEEL = ['#c4593f', '#7f95a3', '#4f8f8a'], WOOD = '#d9a866', DIRT = '#9c7147', YELLOW = '#f6b92c', INK = '#2f3a36', ORANGE = '#f47c2c';
  const behind = (x, y, go, max = 90, tilt = 0) => ({ x, y, dx: go, dy: 0, max, tilt });
  const sides = (r, x, max = 60, x2 = x) => [-1, -1, 1, 1].map(s => behind(s < 0 ? -x : x2, -r.range(8, 32), s, max, s * r.range(.05, .55)));
  const peek = (x, y, a, dz, max = 70, tilt = 0, match) => ({ x, y, mid: true, dz, dx: Math.cos(a * Math.PI / 180), dy: Math.sin(a * Math.PI / 180), max, tilt, match });
  const over = (r, x, y, max = 70, match) => peek(x, y, r.range(-115, -65), -.1, max, r.range(-.5, .5), match); // up from behind the whole object
  const inside = (x, y, dz, max = 50, tilt = 0, match) => ({ x, y, dz, dx: 0, dy: -1, max, tilt, match });
  const beside = (x, y, dz, go, max = 60, tilt = 0, match) => ({ x, y, dz, dx: go, dy: 0, max, tilt, match });
  const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const upTo = (big, spot) => ({ ...spot, big });
  const fillPoly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); poly(c, pts); c.fill(); };
  const SOIL = [DIRT, '#c79c6c', '#6b4a2c', 'soil'];

  // ---- Parts that several things share ----
  function girder(c, x, y, w, h, col) { // a steel beam seen from the side, lying down or standing up
    shape(c, col, p => p.rect(x, y, w, h), () => {
      if (w > h) { c.fillStyle = dark(col, .24); c.fillRect(x, y + h * .28, w, h * .44); c.fillStyle = light(col, .35); c.fillRect(x, y, w, h * .14); }
      else { c.fillStyle = dark(col, .24); c.fillRect(x + w * .3, y, w * .4, h); c.fillStyle = light(col, .35); c.fillRect(x, y, w * .16, h); }
    }, 2.6);
  }
  function soil(c, q, pts, n, [x0, y0, x1, y1], col = DIRT) { // a heap with clods and pebbles
    shape(c, col, p => { p.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; p.quadraticCurveTo(a[0] + (b[0] - a[0]) * .5, Math.min(a[1], b[1]) - q.range(0, 7), b[0], b[1]); } p.quadraticCurveTo((x0 + x1) / 2, y1 + 8, ...pts[0]); }, () => {
      const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, light(col, .22)); g.addColorStop(.5, col); g.addColorStop(1, dark(col, .3)); c.fillStyle = g; c.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
      for (let i = 0; i < n; i++) { const s = q.range(2, 6.5); oval(c, q.range(x0, x1), q.range(y0, y1), s, s * .7, q.chance(.5) ? light(col, .3) : dark(col, .32), 0, q.range(-.5, .5)); }
    });
  }
  const stripes = (c, x0, y0, x1, y1, a, b, step = 20) => { c.fillStyle = a; c.fillRect(x0, y0, x1 - x0, y1 - y0); const h = y1 - y0; for (let x = x0 - h; x < x1 + step; x += step * 2) fillPoly(c, [[x, y1], [x + h, y0], [x + h + step, y0], [x + step, y1]], b); };
  function cone(c, x, y, s) {
    shape(c, dark(ORANGE, .12), p => p.roundRect(x - 24 * s, y - 8 * s, 48 * s, 11 * s, 4));
    shape(c, ORANGE, p => { p.moveTo(x - 17 * s, y - 6 * s); p.lineTo(x - 4.5 * s, y - 66 * s); p.quadraticCurveTo(x, y - 71 * s, x + 4.5 * s, y - 66 * s); p.lineTo(x + 17 * s, y - 6 * s); p.quadraticCurveTo(x, y + 1 * s, x - 17 * s, y - 6 * s); }, () => { c.fillStyle = '#fffaf0'; c.fillRect(x - 20 * s, y - 29 * s, 40 * s, 11 * s); c.fillRect(x - 20 * s, y - 50 * s, 40 * s, 9 * s); c.fillStyle = 'rgba(120,40,10,.25)'; c.fillRect(x + 4 * s, y - 75 * s, 20 * s, 80 * s); });
  }
  function drumCan(c, x, y, w, h, col, band) { // a barrel, standing
    shape(c, col, p => { p.moveTo(x - w, y - h); p.lineTo(x - w, y - 5); p.quadraticCurveTo(x, y + 9, x + w, y - 5); p.lineTo(x + w, y - h); p.closePath(); }, () => {
      if (band) { c.fillStyle = band; for (const k of [.3, .68]) c.fillRect(x - w, y - h * k - h * .1, w * 2, h * .18); }
      c.fillStyle = 'rgba(20,30,35,.22)'; c.fillRect(x + w * .3, y - h - 5, w, h + 20); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w * .72, y - h, w * .18, h);
      for (const k of [.36, .7]) strokeLine(c, [[x - w, y - h * k], [x + w, y - h * k]], dark(col, .3), 2.4);
    });
    shape(c, light(col, .18), p => p.ellipse(x, y - h, w, w * .24, 0, 0, TAU));
  }

  const kinds = {
    highrise(r) { // floors of bare steel. Eggs sit up on the floors, behind stacks, netting and columns
      const col = r.pick(STEEL), s1 = r.seed(), F = 92, X = [-232, -116, 0, 116, 232], tall = r.shuffle([0, 1, 2]), load = [];
      // what stands on each floor: [kind, floor, x, half width, height]
      for (let f = 1; f <= 3; f++) { const bays = r.shuffle([0, 1, 2, 3]).slice(0, 2); for (const b of bays) { const k = r.pick(['bricks', 'net', 'net', 'barrels', 'wood']); load.push({ k, f, x: (X[b] + X[b + 1]) / 2 + (k === 'net' ? 0 : r.range(-14, 14)), w: { bricks: 30, net: 50, barrels: 30, wood: 38 }[k], h: { bricks: 36, net: 30, barrels: 42, wood: 28 }[k] }); } }
      const t0 = tall[0], R = F * 8, T0 = X[t0], T1 = X[t0 + 2], up = i => i >= t0 && i <= t0 + 2 ? R : F * 3, match = [col, light(col, .35), dark(col, .28), 'planks'];
      const look = { bricks: ['#c9604a', '#8a3626', '#e9a78d', 'bricks'], net: [ORANGE, '#ffb070', '#c9541a', 'mesh'], barrels: ['#4f93c8', '#a9d3f2', '#205f94', 'plain'], wood: [WOOD, '#f6dcae', '#a06a34', 'boards'] };
      return {
        hw: 250, hd: 22, top: 320, shade: [262, 18], match, tones: ['steel', 'brick', 'orange'],
        layers: [
          { dz: 0, box: [-262, -770, 262, 6], draw(c) { // the far side of the frame, and the floors
            const far = dark(col, .36);
            for (const [i, x] of X.entries()) girder(c, x + 15, -up(i) - 30, 9, up(i) + 24, far);
            for (let f = 1; f <= 8; f++) { const a = f < 4 ? -240 : T0 - 8, b = f < 4 ? 240 : T1 + 8; if (f < 5) shape(c, '#b3b2a9', p => poly(p, [[a, -F * f + 2], [a + 18, -F * f - 12], [b + 12, -F * f - 12], [b, -F * f + 2]]), null, 2.4); else girder(c, a + 18, -F * f - 9, b - a - 6, 9, far); }
            const b = tall[1]; strokeLine(c, [[X[b] + 12, -F], [X[b + 1] + 12, -6]], inkOf(far), 9); strokeLine(c, [[X[b] + 12, -F], [X[b + 1] + 12, -6]], far, 5); strokeLine(c, [[X[b + 1] + 12, -F], [X[b] + 12, -6]], inkOf(far), 9); strokeLine(c, [[X[b + 1] + 12, -F], [X[b] + 12, -6]], far, 5);
            const lx = X[tall[2] + 1] - 52; for (const dx of [0, 20]) strokeLine(c, [[lx + dx, -2], [lx + dx + 16, -F * 2]], '#8a5a2c', 5); for (let y = -14; y > -F * 2; y -= 15) strokeLine(c, [[lx - y / 11.5, y], [lx + 20 - y / 11.5, y]], '#c98f4e', 4); // a ladder
          } },
          { dz: .2, box: [-262, -380, 262, 0], draw(c) {
            const q = makeRng(s1);
            for (const { k, f, x, w, h } of load) {
              const y = -F * f - 3;
              if (k === 'bricks') shape(c, '#c9604a', p => p.rect(x - w, y - h, w * 2, h), () => { for (let j = 0, yy = y - h; yy < y; yy += 9, j++) { strokeLine(c, [[x - w, yy], [x + w, yy]], '#f0cdb9', 2); for (let xx = x - w + (j % 2) * 10; xx < x + w; xx += 20) strokeLine(c, [[xx, yy], [xx, yy + 9]], '#f0cdb9', 2); } });
              if (k === 'net') shape(c, ORANGE, p => { p.moveTo(x - w, y - h); p.quadraticCurveTo(x, y - h + 9, x + w, y - h); p.lineTo(x + w, y + 2); p.lineTo(x - w, y + 2); p.closePath(); }, () => { for (let i = -w - h; i < w; i += 11) { strokeLine(c, [[x + i, y], [x + i + h, y - h]], '#ffc08a', 1.8); strokeLine(c, [[x + i, y - h], [x + i + h, y]], '#c9541a', 1.8); } });
              if (k === 'barrels') { drumCan(c, x - 15, y + 1, 14, h, '#4f93c8'); drumCan(c, x + 15, y + 2, 14, h - 4, q.pick(['#e0503f', '#4f93c8'])); }
              if (k === 'wood') for (let j = 0; j < 4; j++) shape(c, j % 2 ? WOOD : light(WOOD, .2), p => p.rect(x - w + q.range(-4, 4), y - 7 * (j + 1), w * 2, 7), null, 2);
            }
          } },
          { dz: .3, box: [-262, -770, 262, 6], draw(c) { // the near side
            for (const [i, x] of X.entries()) { const h = up(i) + 34; girder(c, x - 9, -h, 18, h, col); shape(c, '#b3b2a9', p => p.rect(x - 17, -9, 34, 13), null, 2.6); }
            for (let f = 1; f <= 8; f++) { const a = f < 4 ? X[0] - 12 : T0 - 12, b = f < 4 ? X[4] + 12 : T1 + 12; girder(c, a, -F * f - 3, b - a, 15, col); for (const x of X) if (x > a && x < b) for (const d of [-6, 6]) oval(c, x + d, -F * f + 4, 2.2, 2.2, light(col, .6)); }
          } },
        ],
        spots: [
          ...load.flatMap(({ k, f, x, w }) => k === 'net' ? times(2, i => upTo(1.2, inside(x + (i ? 1 : -1) * r.range(6, 30), -F * f - 3, .1, 40, r.range(-.4, .4), look[k]))) : [-1, 1].map(s => upTo(1.2, beside(x + s * (w - 22), -F * f - 3, .1, s, 50, s * r.range(0, .4), look[k])))),
          ...times(5, i => upTo(1.2, beside(X[1 + i % 3], -F * (1 + i % 2) - 3, .25, r.pick([-1, 1]), 30, r.range(-.3, .3)))), // behind a column
          ...times(3, i => beside(X[i + 1], -r.range(2, 10), .25, r.pick([-1, 1]), 30, r.range(-.4, .4))),
        ],
      };
    },

    guardhouse(r) {
      const wall = r.pick(['#e9e2cd', '#7fb0a6', '#8fb3cf']), roof = r.pick(['#4d5d68', '#b5523c']);
      return {
        hw: 118, hd: 24, top: 236, shade: [132, 20], match: [wall, light(wall, .3), dark(wall, .25), 'boards'], tones: ['concrete', 'mint', 'sky'],
        layers: [
          { dz: 0, box: [-128, -250, 190, 8], draw(c) {
            strokeLine(c, [[104, -60], [176, -196]], inkOf('#e0503f'), 15); strokeLine(c, [[104, -60], [176, -196]], '#fffaf0', 9); for (const k of [0, .28, .56, .84]) strokeLine(c, [[104 + 72 * k, -60 - 136 * k], [104 + 72 * (k + .12), -60 - 136 * (k + .12)]], '#e0503f', 9); // the gate arm, up
            shape(c, '#8d9a9a', p => p.roundRect(92, -74, 26, 76, 5), () => { c.fillStyle = YELLOW; c.fillRect(92, -52, 26, 10); });
            shape(c, wall, p => p.rect(-96, -196, 176, 196), () => { for (let y = -18; y > -200; y -= 18) strokeLine(c, [[-96, y], [80, y]], dark(wall, .16), 2); c.fillStyle = 'rgba(25,40,50,.24)'; c.fillRect(-100, -200, 200, 15); });
            shape(c, '#39464c', p => p.rect(-82, -164, 92, 70), () => { c.fillStyle = '#56707a'; c.fillRect(-82, -164, 92, 26); shape(c, '#b5523c', p => p.roundRect(-64, -128, 30, 50, 8), null, 2); oval(c, -16, -152, 11, 5, '#ffe9a0'); }); // inside: a chair and a lamp
            shape(c, dark(wall, .5), p => p.rect(24, -166, 46, 166), () => { c.fillStyle = '#a8dbe8'; c.fillRect(33, -154, 28, 46); c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(33, -154, 28, 46); c.fillStyle = 'rgba(255,255,255,.55)'; fillPoly(c, [[36, -108], [50, -154], [57, -154], [43, -108]], 'rgba(255,255,255,.55)'); });
            oval(c, 31, -78, 3.6, 3.6, YELLOW, 2);
            shape(c, roof, p => poly(p, [[-112, -192], [-102, -214], [86, -214], [96, -192]]), () => { c.fillStyle = light(roof, .25); c.fillRect(-120, -216, 230, 7); });
            shape(c, ORANGE, p => { p.moveTo(-14, -214); p.quadraticCurveTo(-13, -234, 0, -234); p.quadraticCurveTo(13, -234, 14, -214); p.closePath(); }, () => oval(c, -5, -226, 4, 5, '#ffd9b0')); // a warning light
          } },
          { dz: .2, box: [-98, -102, 22, 8], draw(c) { // the wall under the window, with its counter
            shape(c, wall, p => p.rect(-96, -94, 114, 94), () => { for (let y = -18; y > -100; y -= 18) strokeLine(c, [[-96, y], [20, y]], dark(wall, .16), 2); stripes(c, -96, -24, 22, -6, YELLOW, INK, 15); }, 0);
            strokeLine(c, [[-96, -94], [-96, 0], [18, 0]], inkOf(wall), 3);
            shape(c, light(wall, .5), p => p.rect(-90, -100, 108, 10));
          } },
        ],
        spots: [...times(3, i => upTo(1, inside(-66 + i * 28 + r.range(-8, 8), -92, .1, 46, r.range(-.3, .3)))), ...sides(r, 82, 60, 66), ...times(2, i => peek((i ? 1 : -1) * r.range(28, 74) - 8, -192, -90, -.1, 70, r.range(-.5, .5), [roof, light(roof, .25), dark(roof, .3), 'boards'])), beside(92, -4, -.1, 1, 50, r.range(0, .4), ['#8d9a9a', '#c9d3d3', '#5f6d70', 'plain'])],
      };
    },

    digger(r) { // an excavator with a bucket of dirt
      const col = r.pick([YELLOW, YELLOW, '#f28c38']), s1 = r.seed(), match = [col, light(col, .4), dark(col, .25), 'plain'];
      const arm = (c, pts, w) => { strokeLine(c, pts, inkOf(col), w + 6); strokeLine(c, pts, col, w); strokeLine(c, pts.map(([x, y]) => [x - 2, y - w * .28]), light(col, .45), 3); };
      return {
        hw: 165, hd: 28, top: 232, shade: [168, 18], match, tones: ['hiviz', 'orange', 'wood'],
        layers: [
          { dz: 0, box: [-172, -240, 168, 10], draw(c) {
            shape(c, '#5b5148', p => poly(p, [[-166, -62], [-98, -66], [-106, -10], [-152, -6]])); // the back of the bucket
            const q = makeRng(s1); soil(c, q, [[-160, -58], [-144, -74], [-122, -76], [-102, -60]], 12, [-160, -78, -102, -50]);
          } },
          { dz: .15, box: [-172, -240, 168, 10], draw(c) {
            shape(c, col, p => p.roundRect(40, -132, 116, 80, 12), () => { c.fillStyle = dark(col, .2); c.fillRect(40, -76, 120, 30); for (let i = 0; i < 4; i++) { c.fillStyle = dark(col, .42); c.fillRect(104 + i * 11, -116, 6, 30); } }); // engine
            shape(c, dark(col, .3), p => p.roundRect(118, -150, 14, 24, 4)); // exhaust
            shape(c, '#39464c', p => poly(p, [[-26, -112], [-16, -186], [50, -186], [50, -112]]), () => { c.fillStyle = '#56707a'; c.fillRect(-30, -190, 90, 26); shape(c, '#2f3a36', p => p.roundRect(18, -146, 24, 50, 7), null, 2); }); // the cab, open
          } },
          { dz: .3, box: [-172, -240, 168, 12], draw(c) {
            shape(c, col, p => poly(p, [[-30, -114], [54, -114], [54, -52], [-30, -52]]), () => { c.fillStyle = light(col, .35); c.fillRect(-30, -114, 90, 7); c.fillStyle = INK; for (let x = -24; x < 50; x += 20) fillPoly(c, [[x, -60], [x + 10, -74], [x + 20, -74], [x + 10, -60]], INK); });
            for (const pts of [[[-26, -112], [-16, -188]], [[50, -112], [50, -188]]]) { strokeLine(c, pts, inkOf(col), 9); strokeLine(c, pts, col, 5); }
            shape(c, col, p => p.roundRect(-26, -200, 86, 16, 6), () => { c.fillStyle = light(col, .4); c.fillRect(-26, -200, 90, 5); });
            arm(c, [[-34, -96], [-76, -204]], 20); arm(c, [[-76, -204], [-128, -92]], 15); strokeLine(c, [[-40, -120], [-92, -176]], INK, 9); strokeLine(c, [[-52, -133], [-92, -176]], '#c9d3d3', 4.5);
            for (const [x, y] of [[-76, -204], [-128, -88], [-34, -98]]) oval(c, x, y, 8, 8, '#8d9a9a', 2.6);
            shape(c, dark(col, .08), p => { p.moveTo(-168, -52); p.quadraticCurveTo(-132, -42, -96, -56); p.lineTo(-104, -14); p.quadraticCurveTo(-128, 2, -152, -6); p.closePath(); }, () => { c.fillStyle = dark(col, .28); c.fillRect(-122, -60, 40, 70); }); // the front of the bucket
            for (const x of [-160, -146, -132]) shape(c, '#c9d3d3', p => poly(p, [[x, -8], [x + 10, -6], [x + 3, 7]]), null, 2);
            shape(c, '#3a3f3c', p => p.roundRect(-52, -52, 210, 54, 26), () => { for (let x = -46; x < 160; x += 14) { c.fillStyle = '#5b625e'; c.fillRect(x, -54, 7, 8); c.fillRect(x, -4, 7, 8); } }); // tracks
            shape(c, '#565d59', p => p.roundRect(-40, -41, 186, 32, 16), null, 2.4); for (const x of [-22, 16, 53, 90, 128]) { oval(c, x, -25, 13, 13, '#8d9a9a', 2.4); oval(c, x, -25, 5, 5, INK); }
          } },
        ],
        spots: [...times(3, () => upTo(1.2, inside(r.range(-146, -116), -38, .1, 60, r.range(-.5, .5), SOIL))), ...times(2, () => upTo(1, inside(r.range(-8, 8), -108, .2, 46, r.range(-.3, .3)))), ...times(2, () => peek(r.range(66, 138), -112, r.range(-110, -60), .1, 70, r.range(-.5, .5))), behind(132, -r.range(8, 30), 1, 60, r.range(.1, .5)), behind(132, -r.range(8, 20), 1, 60, r.range(.1, .4)), behind(-26, -r.range(8, 20), -1, 60, -r.range(.1, .4))],
      };
    },

    dirtpile(r) {
      const w = r.range(.85, 1.15), s1 = r.seed(), s2 = r.seed(), shovel = r.chance(.6), dx = r.range(-44, 30);
      return {
        hw: 122 * w, hd: 28, top: 118, shade: [128 * w, 18], match: SOIL, tones: ['dirt', 'wood'],
        layers: [
          { dz: 0, box: [-135 * w, -195, 135 * w, 8], draw(c) {
            const q = makeRng(s1);
            if (shovel) { strokeLine(c, [[dx, -70], [dx + 26, -172]], inkOf(WOOD), 11); strokeLine(c, [[dx, -70], [dx + 26, -172]], WOOD, 6); strokeLine(c, [[dx + 15, -176], [dx + 39, -170]], inkOf('#e0503f'), 13); strokeLine(c, [[dx + 15, -176], [dx + 39, -170]], '#e0503f', 8); }
            soil(c, q, [[-104 * w, -6], [-62 * w, -62], [-18 * w, -106], [26 * w, -112], [70 * w, -62], [110 * w, -6]], 60, [-104 * w, -112, 110 * w, 0]);
          } },
          { dz: .3, box: [-135 * w, -90, 135 * w, 14], draw(c) { const q = makeRng(s2); soil(c, q, [[-124 * w, 2], [-88 * w, -40], [-52 * w, -52], [-14 * w, -28], [22 * w, -44], [64 * w, -50], [98 * w, -26], [122 * w, 2]], 60, [-124 * w, -52, 122 * w, 4], light(DIRT, .1)); for (const k of [-.6, .1, .7]) { const x = (k + q.range(-.1, .1)) * 120 * w; shape(c, '#b3b2a9', p => p.ellipse(x, q.range(-8, -2), q.range(8, 14), q.range(6, 9), 0, 0, TAU), null, 2.4); } } },
        ],
        spots: [...times(5, i => inside((-78 + i * 38 + r.range(-12, 12)) * w, -16, .1, 70, r.range(-.8, .8))), ...times(3, () => over(r, r.range(-44, 54) * w, -72, 80)), ...sides(r, 88 * w)],
      };
    },

    lumber(r) { // planks stacked with spacers, and loose ones in front
      const n = r.int(4, 5), s1 = r.seed(), w = r.range(104, 124), match = [WOOD, light(WOOD, .4), dark(WOOD, .3), 'boards'];
      return {
        hw: w + 12, hd: 24, top: 24 + n * 20, shade: [w + 14, 14], match, tones: ['wood', 'dirt', 'hiviz'],
        layers: [
          { dz: 0, box: [-w - 16, -n * 20 - 40, w + 16, 6], draw(c) {
            const q = makeRng(s1);
            for (const x of [-w * .62, 0, w * .62]) shape(c, dark(WOOD, .3), p => p.rect(x - 11, -16, 22, 16));
            for (let j = 0; j < n; j++) { const y = -32 - j * 20, off = q.range(-9, 9); for (const x of [-w * .6, 0, w * .6]) shape(c, dark(WOOD, .25), p => p.rect(x - 8, y - 5, 16, 6), null, 2); shape(c, mix(WOOD, q.chance(.5) ? '#f6dcae' : '#b98246', q.range(.1, .5)), p => p.rect(-w + off, y, w * 2, 16), () => { for (let i = 0; i < 9; i++) { const x = q.range(-w, w), yy = y + q.range(4, 13); strokeLine(c, [[x, yy], [x + q.range(18, 48), yy]], dark(WOOD, .22), 1.8); } }); }
          } },
          { dz: .3, box: [-w - 16, -50, w + 16, 10], draw(c) {
            const q = makeRng(s1 + 1);
            for (const [y, x0, x1, a] of [[-15, -w * .9, w * .45, .02], [0, -w * .5, w * .96, -.03]]) { c.save(); c.translate((x0 + x1) / 2, y - 6); c.rotate(a); const l = (x1 - x0) / 2; shape(c, light(WOOD, q.range(.1, .35)), p => p.rect(-l, -9, l * 2, 16), () => { c.fillStyle = dark(WOOD, .2); c.fillRect(-l, 1, l * 2, 8); for (let i = 0; i < 5; i++) { const x = q.range(-l, l); strokeLine(c, [[x, -4], [x + 30, -4]], dark(WOOD, .25), 1.8); } }); c.restore(); }
          } },
        ],
        spots: [...times(4, i => inside(-w * .7 + i * w * .46 + r.range(-12, 12), -2, .1, 60, r.range(-1, 1))), ...times(4, i => over(r, -w * .72 + i * w * .48 + r.range(-12, 12), -n * 20 + 14, 70)), ...sides(r, w - 18)],
      };
    },

    beams(r) { // steel I-beams, seen end on
      const col = r.pick(STEEL), match = [col, light(col, .35), dark(col, .3), 'plain'], s = 48;
      const ibeam = (c, x, y) => { shape(c, dark(col, .42), p => p.rect(x - s / 2 + 4, y - s + 4, s - 8, s - 8), null, 0); shape(c, col, p => poly(p, [[x - s / 2, y], [x - s / 2, y - 10], [x - 5, y - 13], [x - 5, y - s + 13], [x - s / 2, y - s + 10], [x - s / 2, y - s], [x + s / 2, y - s], [x + s / 2, y - s + 10], [x + 5, y - s + 13], [x + 5, y - 13], [x + s / 2, y - 10], [x + s / 2, y]]), () => { c.fillStyle = light(col, .4); c.fillRect(x - s / 2, y - s, s, 4); c.fillStyle = dark(col, .2); c.fillRect(x, y - s + 10, 6, s - 20); }); };
      return {
        hw: 102, hd: 22, top: 116, shade: [108, 14], match, tones: ['steel', 'brick', 'orange'],
        layers: [
          { dz: 0, box: [-110, -130, 110, 6], draw(c) { shape(c, dark(WOOD, .2), p => p.rect(-94, -10, 188, 10)); for (const x of [-52, 0, 52]) ibeam(c, x, -60); } },
          { dz: .3, box: [-112, -74, 112, 8], draw(c) { for (const x of [-76, -25, 26, 77]) ibeam(c, x, -8); shape(c, WOOD, p => p.rect(-104, -9, 208, 13), () => { c.fillStyle = light(WOOD, .35); c.fillRect(-104, -9, 208, 4); }); } },
        ],
        spots: [...times(3, i => peek(-50 + i * 50 + r.range(-10, 10), -44, r.range(-120, -60), .1, 70, r.range(-.5, .5))), ...times(3, i => over(r, -48 + i * 48 + r.range(-10, 10), -84, 60)), ...sides(r, 76), ...[-1, 1].map(k => peek(k * 64, -74, k < 0 ? 205 : -25, -.1, 70, k * .4))],
      };
    },

    pipes(r) { // big concrete pipes, open toward you
      const col = r.pick(['#c4c3bb', '#b9b2a2', '#aebabd']), match = [col, light(col, .35), dark(col, .25), 'stone'], dark1 = '#2e3532';
      const at = [[-58, -46, 46], [44, -50, 50], [-6, -128, 42]];
      const ring = (c, x, y, s) => { const p = new Path2D(); p.ellipse(x, y, s, s, 0, 0, TAU); p.ellipse(x, y, s * .72, s * .72, 0, 0, TAU, true); c.fillStyle = col; c.fill(p, 'evenodd'); c.save(); c.clip(p, 'evenodd'); oval(c, x + s * .5, y + s * .5, s * .8, s * .8, 'rgba(30,40,45,.2)'); c.restore(); c.lineWidth = 3; c.strokeStyle = inkOf(col); c.stroke(p); };
      return {
        hw: 106, hd: 24, top: 172, shade: [112, 16], match, tones: ['concrete', 'steel'],
        layers: [
          { dz: 0, box: [-112, -180, 112, 8], draw(c) { for (const [x, y, s] of at) { oval(c, x, y, s * .9, s * .9, dark1); oval(c, x + s * .1, y - s * .08, s * .36, s * .36, '#4c5753'); } } },
          { dz: .3, box: [-112, -180, 112, 8], draw(c) { const q = makeRng(7); for (const [x, y, s] of [at[2], at[0], at[1]]) { ring(c, x, y, s); // a bit of dirt inside keeps the eggs from showing whole
              shape(c, DIRT, p => { const k = s * .72; p.moveTo(x - k * .92, y + k * .4); p.quadraticCurveTo(x - k * .2, y + k * q.range(.1, .3), x + k * .92, y + k * .4); p.arc(x, y, k, Math.asin(.4), Math.PI - Math.asin(.4)); p.closePath(); }, null, 2.2); } for (const x of [-106, 98]) shape(c, WOOD, p => poly(p, [[x - 8, 2], [x + 14, 2], [x + (x < 0 ? 14 : -6), -18]])); } },
        ],
        spots: [...at.flatMap(([x, y, s]) => times(2, () => upTo(s > 44 ? 1.2 : 1, inside(x + r.range(-.3, .3) * s, y + s * .68, .1, 46, r.range(-.7, .7))))), ...sides(r, 78), ...[-1, 1].map(k => peek(-6 + k * 22, -130, k < 0 ? r.range(185, 230) : r.range(-50, -5), -.1, 70, k * .4)), over(r, r.range(-16, 4), -138, 60)],
      };
    },

    mixer(r) { // a cement mixer
      const col = r.pick(['#f47c2c', '#4f93c8', '#e0503f', '#5aa868']), match = [col, light(col, .4), dark(col, .25), 'plain'];
      return {
        hw: 76, hd: 20, top: 156, shade: [84, 14], match, tones: ['orange', 'tarp', 'brick'],
        layers: [
          { dz: 0, box: [-96, -165, 90, 8], draw(c) {
            for (const pts of [[[30, -66], [62, -4]], [[6, -60], [-34, -2]]]) { strokeLine(c, pts, INK, 13); strokeLine(c, pts, '#8d9a9a', 7); }
            oval(c, 52, -20, 21, 21, '#3a3f3c', 3); oval(c, 52, -20, 9, 9, '#c9d3d3', 2.4);
            c.save(); c.translate(-38, -112); c.rotate(-.5); oval(c, 0, 0, 20, 42, '#3a4140', 3); c.restore(); // the dark mouth
          } },
          { dz: .3, box: [-96, -165, 90, 8], draw(c) {
            c.save(); c.translate(0, -88); c.rotate(-.5);
            shape(c, col, p => { p.moveTo(-26, -42); p.bezierCurveTo(-8, -50, 26, -62, 50, -36); p.bezierCurveTo(66, -14, 66, 14, 50, 36); p.bezierCurveTo(26, 62, -8, 50, -26, 42); p.bezierCurveTo(-8, 30, -8, -30, -26, -42); }, () => { c.fillStyle = dark(col, .22); c.fillRect(-40, 12, 120, 60); c.fillStyle = light(col, .4); c.fillRect(-10, -40, 60, 8); for (const x of [8, 34]) strokeLine(c, [[x, -66], [x + 9, 0], [x, 66]], dark(col, .32), 4); });
            c.restore();
            strokeLine(c, [[-2, -46], [-34, 0]], INK, 13); strokeLine(c, [[-2, -46], [-34, 0]], '#c9d3d3', 7); strokeLine(c, [[-52, 0], [-16, 0]], INK, 11); strokeLine(c, [[-52, 0], [-16, 0]], '#8d9a9a', 6);
          } },
        ],
        spots: [...times(4, () => upTo(1.2, peek(r.range(-28, -14), -104 + r.range(-8, 8), r.range(185, 225), .1, 50, r.range(-.8, .8)))), ...sides(r, 26, 60, 46), ...times(2, () => peek(r.range(4, 34), -96, r.range(-75, -20), -.1, 80, r.range(-.5, .5)))],
      };
    },

    bricks(r) { // a pallet of bricks with some already taken
      const col = r.pick(['#c9604a', '#b5523c', '#d08a5c']), s1 = r.seed(), gap = r.pick([-1, 1]), match = [col, light(col, .4), dark(col, .3), 'bricks'];
      const wall = (c, q, x0, y0, x1, y1) => shape(c, col, p => p.rect(x0, y0, x1 - x0, y1 - y0), () => { for (let y = y0, j = 0; y < y1; y += 14, j++) for (let x = x0 - (j % 2) * 15; x < x1; x += 30) { c.fillStyle = mix(col, q.chance(.5) ? '#f0b59c' : '#6f2a1e', q.range(0, .25)); c.fillRect(x + 1.5, y + 1.5, 27, 11); } });
      return {
        hw: 84, hd: 20, top: 108, shade: [90, 14], match, tones: ['brick', 'orange', 'dirt'],
        layers: [
          { dz: 0, box: [-90, -120, 90, 8], draw(c) { const q = makeRng(s1); shape(c, WOOD, p => p.rect(-78, -14, 156, 8)); wall(c, q, -70, -112, 70, -14); } },
          { dz: .3, box: [-94, -84, 94, 10], draw(c) { const q = makeRng(s1 + 1); wall(c, q, gap < 0 ? -30 : -76, -70, gap < 0 ? 76 : 30, -14); wall(c, q, -76, -42, 76, -14); shape(c, light(WOOD, .1), p => p.rect(-84, -13, 168, 7)); for (const x of [-72, 0, 72]) shape(c, dark(WOOD, .15), p => p.rect(x - 11, -7, 22, 10)); } },
        ],
        spots: [...times(3, () => inside(gap * r.range(42, 62), -42, .1, 46, r.range(-.4, .4))), ...times(2, () => inside(-gap * r.range(6, 56), -66, .1, 46, r.range(-.5, .5))), ...times(3, i => over(r, -42 + i * 42 + r.range(-12, 12), -80, 60)), ...sides(r, 56)],
      };
    },

    reel(r) { // a wooden cable reel on its side rim
      const cable = r.pick(['#2f3a36', '#e0503f', '#3f7fc4', '#f0a52c']), match = [WOOD, light(WOOD, .4), dark(WOOD, .3), 'planks'];
      const disc = (c, x, y, s, col) => shape(c, col, p => p.ellipse(x, y, s * .96, s, 0, 0, TAU), () => { for (let k = -s; k < s; k += 21) strokeLine(c, [[x + k, y - s], [x + k, y + s]], dark(col, .28), 2.4); oval(c, x + s * .5, y + s * .6, s * .7, s * .7, 'rgba(80,45,15,.16)'); });
      return {
        hw: 72, hd: 20, top: 128, shade: [76, 13], match, tones: ['wood', 'dirt'],
        layers: [
          { dz: 0, box: [-60, -140, 92, 6], draw(c) { disc(c, 26, -66, 60, dark(WOOD, .16)); } },
          { dz: .15, box: [-60, -120, 92, 6], draw(c) { shape(c, cable, p => p.ellipse(10, -62, 46, 46, 0, 0, TAU), () => { for (let k = 10; k < 48; k += 7) { c.beginPath(); c.ellipse(10, -62, k, k, 0, 0, TAU); c.strokeStyle = light(cable, .25); c.lineWidth = 2; c.stroke(); } }); } },
          { dz: .3, box: [-80, -135, 60, 8], draw(c) { disc(c, -10, -62, 62, WOOD); oval(c, -10, -62, 15, 15, '#4a3826', 3); for (let i = 0; i < 6; i++) oval(c, -10 + Math.cos(i * 1.047) * 30, -62 + Math.sin(i * 1.047) * 30, 3, 3, '#8d9a9a', 1.6); } },
        ],
        spots: [...times(4, () => peek(8, -64, r.range(-100, 15), .2, 90, r.range(-.6, .6))), ...times(3, () => peek(18, -66, r.range(-130, -10), -.1, 90, r.range(-.6, .6))), ...sides(r, 34, 60, 50)],
      };
    },

    barricade(r) { // a striped barrier with flashing lights
      const [a, b] = r.pick([[ORANGE, '#fffaf0'], ['#e0503f', '#fffaf0'], [YELLOW, INK]]), match = [a, b, dark(a, .2), 'hazard'];
      return {
        hw: 84, hd: 16, top: 112, shade: [88, 11], match, tones: ['orange', 'hiviz', 'brick'],
        layers: [{ dz: 0, box: [-92, -128, 92, 8], draw(c) {
          for (const x of [-62, 62]) { strokeLine(c, [[x, -96], [x - 15, 0]], INK, 11); strokeLine(c, [[x, -96], [x - 15, 0]], '#c9d3d3', 6); strokeLine(c, [[x, -96], [x + 15, 0]], INK, 11); strokeLine(c, [[x, -96], [x + 15, 0]], '#8d9a9a', 6); }
          for (const y of [-94, -54]) shape(c, a, p => p.roundRect(-84, y, 168, 27, 4), () => { stripes(c, -84, y, 84, y + 27, a, b, 19); });
          for (const x of [-62, 62]) { shape(c, '#3a3f3c', p => p.rect(x - 7, -100, 14, 8)); oval(c, x, -109, 10, 10, '#ffd23f', 3); oval(c, x - 3, -112, 3.5, 3.5, '#fffbe0'); }
        } }],
        spots: [...times(5, i => peek(-58 + i * 29 + r.range(-10, 10), -r.pick([46, 80]), r.pick([-90, 90]) + r.range(-25, 25), -.1, 40, r.range(-.6, .6))), ...times(2, () => over(r, r.range(-48, 48), -78, 50)), ...times(3, () => ({ x: r.range(-50, 50), y: -r.range(4, 14), dx: 0, dy: -1, max: 60, tilt: r.range(-.6, .6) }))],
      };
    },

    sacks(r) { // bags of cement
      const col = r.pick(['#d9cfb8', '#c4c3bb', '#cdb28a']), mark = r.pick(['#4f93c8', '#e0503f', '#5aa868']), s1 = r.seed(), match = [col, mark, dark(col, .2), 'boards'];
      const bag = (c, q, x, y, w, h) => shape(c, mix(col, '#fffbe8', q.range(0, .3)), p => { p.moveTo(x - w, y - 3); p.quadraticCurveTo(x - w - 5, y - h * .5, x - w + 4, y - h); p.quadraticCurveTo(x, y - h - q.range(4, 9), x + w - 4, y - h); p.quadraticCurveTo(x + w + 5, y - h * .5, x + w, y - 3); p.quadraticCurveTo(x, y + 5, x - w, y - 3); }, () => { c.fillStyle = mark; c.fillRect(x - w * .5, y - h * .74, w, h * .42); c.fillStyle = 'rgba(60,45,25,.16)'; c.fillRect(x - w - 9, y - h * .24, w * 2 + 18, h * .4); });
      return {
        hw: 76, hd: 18, top: 88, shade: [82, 13], match, tones: ['concrete', 'dirt', 'wood'],
        layers: [
          { dz: 0, box: [-84, -104, 84, 6], draw(c) { const q = makeRng(s1); bag(c, q, -30, -30, 36, 28); bag(c, q, 36, -30, 36, 28); bag(c, q, 4, -60, 37, 27); } },
          { dz: .3, box: [-92, -48, 92, 10], draw(c) { const q = makeRng(s1 + 1); bag(c, q, -42, 2, 39, 32); bag(c, q, 42, 2, 39, 32); } },
        ],
        spots: [...times(3, i => inside(-44 + i * 44 + r.range(-12, 12), -4, .1, 56, r.range(-.7, .7))), ...[-1, 1].map(k => peek(4 + k * 32, -58, k < 0 ? r.range(195, 245) : r.range(-65, -15), -.1, 60, k * .4)), over(r, r.range(-18, 24), -62, 60), ...sides(r, 54)],
      };
    },

    tires(r) { // old tires
      const s1 = r.seed(), match = ['#4a514e', '#7b8580', '#2c312f', 'boards'];
      const tire = (c, x, y, w, h) => { shape(c, '#3f4643', p => { p.moveTo(x - w, y - h); p.quadraticCurveTo(x - w - 7, y - h * .5, x - w + 2, y); p.quadraticCurveTo(x, y + 12, x + w - 2, y); p.quadraticCurveTo(x + w + 7, y - h * .5, x + w, y - h); p.closePath(); }, () => { for (let k = -w; k < w; k += 10) strokeLine(c, [[x + k, y - h + 4], [x + k + 5, y + 8]], '#5d6662', 3); }); };
      return {
        hw: 58, hd: 18, top: 100, shade: [62, 13], match, tones: ['steel'],
        layers: [
          { dz: 0, box: [-62, -110, 62, 8], draw(c) { shape(c, '#565f5b', p => p.ellipse(0, -84, 46, 16, 0, 0, TAU)); oval(c, 0, -84, 29, 9, '#20262a', 2.4); } },
          { dz: .3, box: [-64, -100, 64, 12], draw(c) { tire(c, makeRng(s1).range(-4, 4), -2, 50, 30); tire(c, makeRng(s1 + 1).range(-4, 4), -28, 47, 30); // the top one, with its near rim in front
            shape(c, '#3f4643', p => { p.moveTo(-46, -84); p.quadraticCurveTo(-54, -68, -44, -56); p.quadraticCurveTo(0, -42, 44, -56); p.quadraticCurveTo(54, -68, 46, -84); p.bezierCurveTo(42, -62, -42, -62, -46, -84); }, () => { for (let k = -46; k < 46; k += 10) strokeLine(c, [[k, -76], [k + 5, -44]], '#5d6662', 3); }); } },
        ],
        spots: [...times(4, () => upTo(1.2, inside(r.range(-14, 14), -56, .1, 50, r.range(-.6, .6)))), ...sides(r, 26), ...times(2, () => peek(r.range(-24, 24), -66, r.range(-150, -30), -.1, 60, r.range(-.5, .5)))],
      };
    },

    toolbox(r) { // open, with the tools showing
      const col = r.pick(['#e0503f', '#3f7fc4', '#5aa868', '#f0a52c']), s1 = r.seed(), match = [col, light(col, .4), dark(col, .25), 'plain'];
      return {
        hw: 60, hd: 16, top: 100, shade: [64, 12], match, tones: ['brick', 'tarp', 'orange'],
        layers: [
          { dz: 0, box: [-68, -118, 68, 4], draw(c) {
            shape(c, dark(col, .2), p => poly(p, [[-56, -46], [-62, -88], [62, -88], [56, -46]]), () => { c.fillStyle = dark(col, .4); c.fillRect(-50, -80, 100, 30); }); // the lid
            strokeLine(c, [[-16, -90], [-16, -98], [16, -98], [16, -90]], INK, 6);
            oval(c, 0, -46, 54, 7, '#2c312f', 2.4);
            const q = makeRng(s1), x = q.range(-36, -28); strokeLine(c, [[x, -40], [x - 7, -84]], INK, 11); strokeLine(c, [[x, -40], [x - 7, -84]], WOOD, 6); shape(c, '#8d9a9a', p => poly(p, [[x - 24, -92], [x + 8, -96], [x + 9, -83], [x - 15, -79]])); // a hammer
            strokeLine(c, [[36, -40], [42, -78]], INK, 9); strokeLine(c, [[36, -40], [42, -78]], '#c9d3d3', 5); oval(c, 43, -84, 9, 9, '#c9d3d3', 2.6); oval(c, 45, -89, 4, 5, dark(col, .4));
          } },
          { dz: .3, box: [-64, -56, 64, 8], draw(c) { shape(c, col, p => { p.moveTo(-56, -46); p.quadraticCurveTo(0, -38, 56, -46); p.lineTo(53, 0); p.lineTo(-53, 0); p.closePath(); }, () => { c.fillStyle = dark(col, .2); c.fillRect(-60, -16, 120, 20); c.fillStyle = light(col, .4); c.fillRect(-46, -36, 92, 4); }); for (const x of [-30, 30]) shape(c, '#c9d3d3', p => p.roundRect(x - 7, -40, 14, 14, 3), null, 2.4); } },
        ],
        spots: [...times(4, i => inside(-18 + i * 12 + r.range(-6, 6), -34, .1, 46, r.range(-.6, .6))), ...sides(r, 32), ...times(2, () => over(r, r.range(-34, 34), -62, 60))],
      };
    },

    bucket(r) {
      const col = r.pick(['#fff6e6', ORANGE, '#4f93c8', '#c9d3d3']), two = r.chance(.5), match = [col, light(col, .4), dark(col, .2), 'plain'];
      return {
        hw: two ? 62 : 36, hd: 14, top: 66, shade: [two ? 64 : 38, 10], match, tones: ['concrete', 'orange', 'tarp'],
        layers: [
          { dz: 0, box: [-72, -90, 72, 4], draw(c) { for (const x of two ? [-30, 34] : [0]) { c.beginPath(); c.arc(x, -58, 27, Math.PI * 1.02, -.06); c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke(); oval(c, x, -58, 28, 7, dark(col, .55), 3); } } },
          { dz: .3, box: [-72, -70, 72, 10], draw(c) { for (const x of two ? [-30, 34] : [0]) shape(c, col, p => { p.moveTo(x - 29, -58); p.quadraticCurveTo(x, -46, x + 29, -58); p.lineTo(x + 23, 0); p.quadraticCurveTo(x, 8, x - 23, 0); p.closePath(); }, () => { c.fillStyle = dark(col, .18); c.fillRect(x + 8, -60, 30, 70); c.fillStyle = light(col, .5); c.fillRect(x - 21, -50, 5, 44); strokeLine(c, [[x - 30, -42], [x, -34], [x + 30, -42]], dark(col, .25), 2.4); }); } },
        ],
        spots: [...(two ? [-30, 34] : [0, 0]).flatMap(x => times(2, () => upTo(1, inside(x + r.range(-5, 5), -36, .1, 46, r.range(-.5, .5))))), ...sides(r, two ? 36 : 6)],
      };
    },

    cones(r) {
      const n = r.int(2, 3), at = times(n, i => [(i - (n - 1) / 2) * 50 + r.range(-8, 8), r.range(-7, 2), r.range(.95, 1.25)]).sort((a, b) => a[1] - b[1]), fallen = r.chance(.3);
      return {
        hw: n * 27, hd: 14, top: 76, shade: [n * 28, 10], match: [ORANGE, '#fffaf0', '#c9541a', 'boards'], tones: ['orange', 'brick'],
        layers: [{ dz: 0, box: [-100, -95, 100, 8], draw(c) { for (const [i, [x, y, s]] of at.entries()) { if (i === n - 1 && fallen) { c.save(); c.translate(x, y - 16); c.rotate(1.35); c.translate(-x, -y + 34); cone(c, x, y, .95); c.restore(); } else cone(c, x, y, s); } } }],
        spots: at.flatMap(([x, y]) => [-1, 1].map(k => behind(x, y - r.range(6, 22), k, 50, k * r.range(0, .5)))),
      };
    },

    barrels(r) { // traffic drums or steel ones
      const traffic = r.chance(.55), cols = traffic ? [ORANGE, ORANGE] : r.shuffle(['#4f93c8', '#5aa868', '#e0503f', '#8d9a9a']).slice(0, 2), match = traffic ? [ORANGE, '#fffaf0', '#c9541a', 'boards'] : [cols[0], light(cols[0], .4), dark(cols[0], .25), 'plain'];
      return {
        hw: 62, hd: 18, top: 104, shade: [66, 13], match, tones: traffic ? ['orange', 'brick'] : ['tarp', 'mint', 'steel'],
        layers: [
          { dz: 0, box: [-68, -115, 68, 4], draw(c) { drumCan(c, -28, -12, 27, 84, cols[1], traffic && '#fffaf0'); } },
          { dz: .3, box: [-68, -110, 72, 10], draw(c) { drumCan(c, 28, 0, 29, 86, cols[0], traffic && '#fffaf0'); } },
        ],
        spots: [...times(3, () => peek(r.range(4, 26), -r.range(36, 76), r.range(150, 250), .1, 60, r.range(-.6, .6))), ...times(3, i => peek(-28 + i * 26 + r.range(-8, 8), -72, r.range(-120, -60), -.1, 60, r.range(-.5, .5))), ...sides(r, 32)],
      };
    },

    tarp(r) { // something under a tarp
      const col = r.pick(['#3f7fc4', '#4f93c8', '#5aa868']), s1 = r.seed(), match = [col, light(col, .35), dark(col, .25), 'blanket'];
      const fold = (c, q, xs, y, h) => shape(c, col, p => { p.moveTo(xs[0], y); for (let i = 1; i < xs.length; i++) { const a = xs[i - 1], b = xs[i]; p.bezierCurveTo(a + (b - a) * .1, y - h * q.range(.9, 1.15), b - (b - a) * .1, y - h * q.range(.9, 1.15), b, y - (i < xs.length - 1 ? h * .5 : 0)); } p.quadraticCurveTo((xs[0] + xs.at(-1)) / 2, y + 8, xs[0], y); }, () => { for (let i = 0; i < 9; i++) { const x = q.range(xs[0], xs.at(-1)); strokeLine(c, [[x, y - h], [x + q.range(-14, 14), y + 4]], i % 2 ? dark(col, .22) : light(col, .25), 3); } });
      return {
        hw: 92, hd: 20, top: 84, shade: [98, 14], match, tones: ['tarp', 'mint'],
        layers: [
          { dz: 0, box: [-102, -110, 102, 6], draw(c) { const q = makeRng(s1); fold(c, q, [-76, -8, 74], -6, 84); } },
          { dz: .3, box: [-108, -70, 108, 12], draw(c) { const q = makeRng(s1 + 1); fold(c, q, [-94, -34, 30, 92], 2, 44); for (const x of [-84, 82]) shape(c, '#b3b2a9', p => p.ellipse(x, 0, 11, 8, 0, 0, TAU), null, 2.4); } },
        ],
        spots: [...times(5, i => inside(-62 + i * 31 + r.range(-10, 10), -4, .1, 64, r.range(-.8, .8))), ...times(3, () => over(r, r.range(-44, 44), -50, 70)), ...sides(r, 66)],
      };
    },

    hardhat(r) { // round like an egg, but it is a hat
      const col = r.pick([YELLOW, '#fffaf0', ORANGE, '#4f93c8']);
      return {
        hw: 42, hd: 13, top: 46, shade: [44, 10], match: [col, light(col, .5), dark(col, .2), 'plain'], tones: ['hiviz', 'concrete', 'tarp'],
        layers: [{ dz: 0, box: [-50, -56, 50, 8], draw(c) {
          shape(c, col, p => { p.moveTo(-32, -8); p.bezierCurveTo(-32, -58, 32, -58, 32, -8); p.closePath(); }, () => { oval(c, 24, -12, 20, 34, dark(col, .2)); oval(c, -14, -34, 7, 9, light(col, .6), 0, .5); });
          for (const x of [-9, 9]) strokeLine(c, [[x * 1.3, -10], [x, -44]], dark(col, .25), 2.6);
          shape(c, light(col, .12), p => { p.moveTo(-42, -4); p.quadraticCurveTo(0, -20, 42, -4); p.quadraticCurveTo(44, 3, 34, 3); p.quadraticCurveTo(0, -7, -34, 3); p.quadraticCurveTo(-44, 3, -42, -4); });
        } }],
        spots: [...sides(r, 8, 50), over(r, r.range(-10, 10), -16, 50)],
      };
    },

    rubble(r) { // small heaps of gravel, broken brick and block
      const w = r.range(34, 48), s1 = r.seed(), s2 = r.seed(), cols = r.pick([['#b3b2a9', '#c4c3bb', '#8d8d86'], ['#c9604a', '#d9876c', '#b3b2a9'], ['#9c7147', '#b98a5a', '#b3b2a9']]);
      const heap = (c, q, n, k) => { for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, x = u * w * q.range(.85, 1), lift = (1 - u * u) * 26 * k * q.range(.2, 1), s = q.range(9, 14), col = q.pick(cols), a = q.range(-.5, .5); c.save(); c.translate(x, -4 - lift); c.rotate(a); shape(c, col, p => p.roundRect(-s, -s * .7, s * 2, s * 1.4, 3), () => { c.fillStyle = dark(col, .2); c.fillRect(-s, s * .1, s * 2, s); }, 2.4); c.restore(); } };
      return {
        hw: w + 4, hd: 11, top: 46, shade: [w + 8, 9], match: [cols[0], cols[1], dark(cols[0], .25), 'bricks'], tones: cols[0] === '#c9604a' ? ['brick', 'dirt'] : ['concrete', 'dirt'],
        layers: [{ dz: 0, box: [-64, -64, 64, 8], draw(c) { heap(c, makeRng(s1), 9, 1.5); } }, { dz: .3, box: [-64, -50, 64, 10], draw(c) { heap(c, makeRng(s2), 8, .6); } }],
        spots: [...times(3, () => inside(r.range(-.6, .6) * w, 2, .1, 44, r.range(-.9, .9))), ...times(2, () => inside(r.range(-.5, .5) * w, -10, -.1, 50, r.range(-.6, .6)))],
      };
    },

    weeds: r => SCENES.backyard.kinds.grass(r),
    lump: r => SCENES.backyard.kinds.lump(r),
  };

  const FENCE = 150; // how tall the chain link fence is, in yard units

  SCENES.construction = {
    name: 'construction', avoid: ['dirt', 'wood'], small: ['rubble', 'weeds', 'cones', 'hardhat'], shadow: 'rgba(58,32,14,.36)',
    kinds,
    eggs: {
      hiviz: [['#ffd23f', '#2f3a36', '#fff3b0'], ['#d6e24a', '#7d9a22', '#f8fdc8']],
      orange: [['#ff9a4d', '#c9541a', '#fff0dc'], ['#f8b066', '#e0662a', '#fff6e6']],
      steel: [['#9fb0b8', '#5f7480', '#e6eef1'], ['#7f95a3', '#ccd9df', '#4a5d69']],
      brick: [['#cf6a52', '#8a3626', '#f3bfa8'], ['#b5523c', '#e79a80', '#6f2a1e']],
      wood: [['#deb071', '#a06a34', '#f8e2b8'], ['#c08a50', '#ecc890', '#7d5430']],
      dirt: [['#a67c4e', '#6f4d2d', '#d9b98a'], ['#8f6a44', '#c9a273', '#573c24']],
      concrete: [['#c9c8c0', '#8d8d86', '#f2f2ec'], ['#aeb4b2', '#e2e6e4', '#747c7a']],
      tarp: [['#5a9fd4', '#205f94', '#d6ecfa'], ['#3f7fc4', '#a9d3f2', '#1f4d85']],
      mint: [['#84d3b6', '#2f8f72', '#e8fbf4'], ['#5aa868', '#bfe6c2', '#2c6b3a']],
      candy: [['#f58fb0', '#d23f74', '#ffe3ec'], ['#c295e6', '#7f4bb0', '#f2e2fb']],
      sky: [['#a9dcef', '#3f83b8', '#f4fcff'], ['#fff6dc', '#ff8a3c', '#4f93c8']],
    },
    fenceBase: (W, H) => W > H ? H * .375 : H * .3,
    size: (y, W, H) => { const f = SCENES.construction.fenceBase(W, H); return .74 + .5 * (y - f) / (H - f); },

    plan(r, W, H, weather) {
      const wide = W > H, area = W * H / 1e6, list = [];
      const add = (kind, from, to, more) => list.push({ kind, from, to, ...more });
      add('highrise', .004, .02, { x: wide ? [.3, .7] : [.4, .6] });
      const big = r.shuffle(['guardhouse', 'digger']);
      add(big[0], .07, .2); if (wide) add(big[1], .07, .24);
      const mid = r.shuffle(['dirtpile', 'lumber', 'beams', 'pipes', 'mixer', 'bricks', 'reel', 'tarp', 'barricade']);
      const low = r.shuffle(['toolbox', 'bucket', 'cones', 'tires', 'barrels', 'sacks', 'hardhat', 'toolbox', 'barricade', 'bucket']);
      add('dirtpile', .2, .85);
      for (const k of mid.slice(0, wide ? 6 : 4)) add(k, .24, .9);
      for (const k of low.slice(0, wide ? 7 : 6)) add(k, .28, .97);
      for (const k of r.shuffle(['barrels', 'sacks', 'cones', 'tires', 'dirtpile']).slice(0, wide ? 3 : 2)) add(k, .02, .09);
      for (let i = 0; i < Math.round(7 * area); i++) add('rubble', .12, .98);
      for (let i = 0; i < Math.round(3 * area); i++) add('weeds', .06, .98);
      if (weather === 'snow') for (let i = 0; i < 8; i++) add('lump', .1, .95);
      return list;
    },

    paintSky(c, r, W, H, weather) { SCENES.backyard.paintSky(c, r, W, H, weather); },
    cloud(c, r) { SCENES.backyard.cloud(c, r); },
    puddles(r, W, H, amount) { return SCENES.backyard.puddles(r, W, H, amount); },
    paintPuddle(c, p) { SCENES.backyard.paintPuddle(c, p, 'rgba(74,48,26,.55)', '#8d9fa0', '#b3c2c0'); },
    paintDrifts(c, r, W, H, depth) { SCENES.backyard.paintDrifts(c, r, W, H, depth, FENCE); },

    paintGround(c, r, W, H) {
      const f = this.fenceBase(W, H), top = f - FENCE;
      // The city beyond the fence, and a tower crane
      for (const [col, lo, hi, step] of [['#b9cdd8', 150, 265, 74], ['#9db5c2', 90, 190, 92]]) for (let x = -20; x < W; ) {
        const w = step * r.range(.7, 1.2), h = Math.min(f - 24, r.range(lo, hi)), y = f - h, win = light(col, .45);
        shape(c, col, p => r.chance(.25) ? poly(p, [[x, f], [x, y + 16], [x + w * .5, y], [x + w, y + 16], [x + w, f]]) : p.rect(x, y, w, h), () => { for (let yy = y + 20; yy < f; yy += 19) for (let xx = x + 9; xx < x + w - 10; xx += 17) { c.fillStyle = r.chance(.8) ? win : dark(col, .12); c.fillRect(xx, yy, 9, 11); } }, 2);
        x += w + r.range(-6, 22);
      }
      const cx = W * r.pick([.1, .9]), go = cx < W / 2 ? 1 : -1, cy = Math.max(66, f - 268), cr = '#e8a52a';
      const lattice = (x0, y0, x1, y1, w) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 1.15)), nx = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0) * w / 2, ny = -(x1 - x0) / Math.hypot(x1 - x0, y1 - y0) * w / 2, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, s = i % 2 ? 1 : -1; pts.push([x0 + (x1 - x0) * t + nx * s, y0 + (y1 - y0) * t + ny * s]); } for (const [col, lw] of [[inkOf(cr), 6.5], [cr, 3.4]]) { strokeLine(c, pts, col, lw * .75); for (const s of [1, -1]) strokeLine(c, [[x0 + nx * s, y0 + ny * s], [x1 + nx * s, y1 + ny * s]], col, lw); } };
      lattice(cx, f, cx, cy, 20); lattice(cx - go * 74, cy, cx + go * Math.min(300, W * .32), cy, 15);
      shape(c, '#8d9a9a', p => p.rect(cx - go * 74 - 15, cy - 2, 30, 30)); shape(c, cr, p => p.rect(cx - 13, cy + 7, 26, 26), () => { c.fillStyle = '#a8dbe8'; c.fillRect(cx - 8, cy + 12, 16, 11); });
      strokeLine(c, [[cx, cy - 34], [cx, cy]], inkOf(cr), 6); strokeLine(c, [[cx - go * 70, cy - 4], [cx, cy - 34], [cx + go * 190, cy - 6]], INK, 1.8);
      const hx = cx + go * Math.min(225, W * .25); strokeLine(c, [[hx, cy + 6], [hx, cy + 62]], INK, 2); girder(c, hx - 34, cy + 62, 68, 11, '#c4593f'); strokeLine(c, [[hx - 28, cy + 62], [hx, cy + 44], [hx + 28, cy + 62]], INK, 1.8);
      // Chain link fence
      c.save(); c.beginPath(); c.rect(0, top, W, FENCE); c.clip(); c.fillStyle = 'rgba(226,234,236,.3)'; c.fillRect(0, top, W, FENCE); c.lineWidth = 1.9;
      for (const [d, col] of [[1, 'rgba(70,84,90,.62)'], [-1, 'rgba(112,128,134,.62)']]) { c.beginPath(); for (let x = -FENCE; x < W + FENCE; x += 15) { c.moveTo(x, d > 0 ? top : f); c.lineTo(x + FENCE, d > 0 ? f : top); } c.strokeStyle = col; c.stroke(); } c.restore();
      const gal = '#a9b7ba', sign = r.range(.1, .9) * W;
      for (let x = r.range(-90, 0); x < W + 20; x += 148) { shape(c, gal, p => p.rect(x - 5, top - 10, 10, FENCE + 14), () => { c.fillStyle = light(gal, .5); c.fillRect(x - 4, top - 10, 3, 200); }, 2.4); oval(c, x, top - 12, 7.5, 6, light(gal, .2), 2.4); }
      shape(c, gal, p => p.rect(-10, top - 3, W + 20, 8), () => { c.fillStyle = light(gal, .5); c.fillRect(-10, top - 3, W + 20, 2.5); }, 2.4); strokeLine(c, [[0, f - 12], [W, f - 12]], '#7f8d91', 3);
      for (const k of [0, .47]) { const x = (sign + k * W) % W; shape(c, k ? '#fffaf0' : YELLOW, p => p.roundRect(x - 30, top + 32, 60, 46, 5), () => { if (k) { c.fillStyle = '#e0503f'; c.fillRect(x - 30, top + 32, 60, 14); for (const y of [54, 63, 71]) strokeLine(c, [[x - 20, top + y], [x + 20, top + y]], '#8d9a9a', 3); } else { fillPoly(c, [[x, top + 38], [x + 19, top + 71], [x - 19, top + 71]], INK); fillPoly(c, [[x, top + 46], [x + 11, top + 66], [x - 11, top + 66]], YELLOW); strokeLine(c, [[x, top + 53], [x, top + 59]], INK, 3); } }, 2.6); }
      // Bare earth, tire tracks and gravel
      const g = c.createLinearGradient(0, f, 0, H); g.addColorStop(0, '#c79e6b'); g.addColorStop(.4, '#d3ab77'); g.addColorStop(1, '#bb8f5c'); c.fillStyle = g; c.fillRect(0, f, W, H - f);
      for (let i = 0; i < 26; i++) { const y = f + (H - f) * r(), s = this.size(y, W, H); oval(c, r() * W, y, r.range(70, 220) * s, r.range(9, 24) * s, r.chance(.5) ? 'rgba(146,104,62,.16)' : 'rgba(244,218,170,.2)'); }
      const sh = c.createLinearGradient(0, f, 0, f + 44); sh.addColorStop(0, 'rgba(84,54,28,.45)'); sh.addColorStop(1, 'rgba(84,54,28,0)'); c.fillStyle = sh; c.fillRect(0, f, W, 44);
      const sx = W * r.range(.2, .8), ex = W * r.range(.3, .7), bend = W * r.range(-.2, .2);
      for (const side of [-1, 1]) for (let i = 0; i < 90; i++) { const t = (i / 90) ** 1.5, y = f + 10 + (H - f) * t, s = this.size(y, W, H), x = ex + (sx - ex) * t + Math.sin(t * 3.1) * bend + side * 46 * s; for (const d of [-1, 1]) { c.save(); c.translate(x + d * 8 * s, y); c.rotate(d * .45); c.fillStyle = 'rgba(112,74,40,.4)'; c.fillRect(-9 * s, -2.1 * s, 18 * s, 4.2 * s); c.restore(); } }
      const many = Math.round(W * (H - f) / 1500);
      for (let i = 0; i < many; i++) { const y = f + 10 + (H - f) * r(), s = this.size(y, W, H), k = r.range(2, 5.5) * s, x = r() * W, col = r.pick(['#a07446', '#e6c794', '#b3b2a9', '#8c6238']); oval(c, x + 1, y + 1.5, k, k * .6, 'rgba(84,54,28,.4)'); oval(c, x, y, k, k * .62, col); }
      for (let x = 0; x < W; x += r.range(12, 60)) for (let k = 0; k < 3; k++) blade(c, x + k * 5, f + r.range(2, 8), r.range(9, 22), r.range(-6, 6), 5, r.pick(['#7c9a4a', '#93ac55', '#6a8440']));
    },
  };
})();
