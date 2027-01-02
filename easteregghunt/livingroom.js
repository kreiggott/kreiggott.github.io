// The living room. Objects work the same way as in backyard.js.
// A builder also gets `wx`, the conditions for this round, so lamps and the TV can be off.
'use strict';
(() => {
  const WOODS = ['#a8703f', '#8a5a3a', '#c48d55', '#70503c'];
  const FABRIC = ['#3f8a8c', '#c9576a', '#e0a63a', '#5a6fa8', '#7d9a62', '#8a5f9c', '#cf7a4a'];
  const FLOWERS = ['#f26d9b', '#ffffff', '#ffb52e', '#b678e0', '#ff7350'];
  const LEAF = ['#4b9a3e', '#6bb544', '#3b8442'];
  const behind = (x, y, go, max = 90, tilt = 0) => ({ x, y, dx: go, dy: 0, max, tilt });
  // More ways to hide. `sides` puts eggs on the ground behind an object, left and right, some further back than others.
  const sides = (r, x, max = 60, x2 = x) => [-1, -1, 1, 1].map(s => behind(s < 0 ? -x : x2, -r.range(8, 32), s, max, s * r.range(.05, .55)));
  // `peek` starts with the egg's middle at x, y and slides it out at an angle (0 is right, -90 is up).
  const peek = (x, y, a, dz, max = 70, tilt = 0, match) => ({ x, y, mid: true, dz, dx: Math.cos(a * Math.PI / 180), dy: Math.sin(a * Math.PI / 180), max, tilt, match });
  const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const upTo = (big, spot) => ({ ...spot, big }); // the largest egg that fits there
  const over = (x, y, max = 24, tilt = 0) => ({ x, y, dx: 0, dy: -1, max, tilt });            // on the floor, showing above the object
  const inside = (x, y, dz, max = 50, tilt = 0, match) => ({ x, y, dz, dx: 0, dy: -1, max, tilt, match });
  const beside = (x, y, dz, go, max = 60, tilt = 0, match) => ({ x, y, dz, dx: go, dy: 0, max, tilt, match }); // slides out sideways inside the object
  const fill = (c, pts) => { c.beginPath(); poly(c, pts); c.fill(); };
  const box = (c, col, x, y, w, h, rad = 4, shade) => shape(c, col, p => p.roundRect(x, y, w, h, rad), shade);

  // Sofa and armchair are the same piece at different widths.
  function couch(r, seats) {
    const col = r.pick(FABRIC), other = r.pick(FABRIC.filter(f => f !== col)), sw = seats > 1 ? 88 : 92, w = seats * sw / 2, legs = r.pick(WOODS), dots = r.chance(.5);
    const pillows = (seats > 1 ? [-.62, .62] : [r.pick([-.2, .2])]).map(k => ({ x: k * w, a: r.range(-.25, .25) }));
    const pillow = (c, p) => { c.save(); c.translate(p.x, -84); c.rotate(p.a); shape(c, other, q => { q.moveTo(-27, -25); q.quadraticCurveTo(0, -18, 27, -25); q.quadraticCurveTo(21, 0, 27, 25); q.quadraticCurveTo(0, 19, -27, 25); q.quadraticCurveTo(-21, 0, -27, -25); }, () => { for (let i = -2; i < 3; i++) dots ? [-14, 0, 14].forEach(y => oval(c, i * 12, y, 3, 3, light(other, .5))) : strokeLine(c, [[i * 13, -30], [i * 13, 30]], light(other, .45), 4); }); c.restore(); };
    return {
      hw: w + 34, hd: 30, top: 145, shade: [w + 36, 15], tones: ['teal', 'rose', 'navy'], match: [col, light(col, .2), dark(col, .25), 'plain'],
      layers: [
        { dz: 0, box: [-w - 40, -155, w + 40, 6], draw(c) {
          box(c, dark(col, .1), -w - 12, -142, w * 2 + 24, 110, 22, () => { oval(c, -w * .3, -138, w, 16, light(col, .2)); });
          for (let i = 1; i < seats; i++) strokeLine(c, [[-w + i * sw, -132], [-w + i * sw, -60]], dark(col, .35), 3);
          for (let i = 0; i < seats; i++) oval(c, -w + (i + .5) * sw, -104, 4, 4, dark(col, .35));
        } },
        { dz: .2, box: [-w - 40, -125, w + 40, -45], draw(c) { for (const p of pillows) pillow(c, p); } },
        { dz: .4, box: [-w - 45, -110, w + 45, 8], draw(c) {
          for (const x of [-w - 18, w + 10]) box(c, legs, x, -12, 9, 14, 2);
          box(c, dark(col, .16), -w - 10, -42, w * 2 + 20, 32, 6);
          for (let i = 0; i < seats; i++) box(c, col, -w + i * sw + 1, -64, sw - 2, 27, 9, () => { c.fillStyle = light(col, .22); c.fillRect(-w + i * sw, -64, sw, 8); });
          for (const s of [-1, 1]) box(c, col, s < 0 ? -w - 32 : w - 2, -96, 34, 88, 15, () => { oval(c, s < 0 ? -w - 18 : w + 12, -92, 14, 10, light(col, .28)); c.fillStyle = dark(col, .18); c.fillRect(s < 0 ? -w - 8 : w + 22, -80, 12, 90); });
        } },
      ],
      spots: [...times(seats * 2, i => inside(-w + (Math.floor(i / 2) + .5) * sw + r.range(-30, 30), -48, .1, 54, r.range(-.6, .6))),
        ...pillows.flatMap(p => [-1, 1].map(s => beside(p.x, -60, .1, s, 50, r.range(-.4, .4), [other, light(other, .45), dark(other, .2), dots ? 'soil' : 'planks']))),
        ...sides(r, w + 18), ...times(seats, () => peek(r.range(-.9, .9) * w, -122, -90, -.1, 70, r.range(-.5, .5)))], // the last ones peek over the back
    };
  }

  const bookCols = ['#c9576a', '#3f8a8c', '#e0a63a', '#5a6fa8', '#7d9a62', '#8a5f9c', '#e9dcc0', '#a34a38'];
  function bookRow(c, q, x0, x1, y, hmax) { // upright books standing on y
    for (let x = x0; x < x1 - 7;) { const w = Math.min(q.range(9, 17), x1 - x), h = hmax * q.range(.72, .98), col = q.pick(bookCols); shape(c, col, p => p.rect(x, y - h, w, h), () => { c.fillStyle = light(col, .45); c.fillRect(x, y - h * .82, w, 4); c.fillRect(x, y - h * .25, w, 3); c.fillStyle = light(col, .2); c.fillRect(x, y - h, 3, h); }, 2); x += w; }
  }

  const kinds = {
    sofa: r => couch(r, 3),
    armchair: r => couch(r, 1),

    bookshelf(r) {
      const wood = r.pick(WOODS), s1 = r.seed(), shelves = [-12, -82, -152, -222].map(y => ({ y, a: r.range(-34, 10), gap: r.range(38, 50), side: r.pick([-1, 1]) }));
      return {
        hw: 92, hd: 22, top: 305, shade: [96, 13], tones: ['wood', 'navy', 'brick'], match: [bookCols[0], '#e9dcc0', bookCols[3], 'planks'],
        layers: [
          { dz: 0, box: [-100, -312, 100, 6], draw(c) {
            box(c, wood, -88, -300, 176, 300, 5); c.fillStyle = dark(wood, .55); c.fillRect(-77, -290, 154, 280);
            c.fillStyle = dark(wood, .7); for (const s of shelves) c.fillRect(-77, s.y - 62, 154, 12);
            box(c, light(wood, .12), -95, -308, 190, 13, 4);
          } },
          { dz: .3, box: [-100, -300, 100, 6], draw(c) {
            const q = makeRng(s1);
            for (const s of shelves) { bookRow(c, q, -76, s.a, s.y, 56); bookRow(c, q, s.a + s.gap, 76, s.y, 56); box(c, light(wood, .1), -82, s.y, 164, 9, 2); }
            for (const x of [-88, 77]) box(c, wood, x, -298, 11, 298, 2, () => { c.fillStyle = light(wood, .25); c.fillRect(x, -298, 4, 300); });
          } },
        ],
        spots: [...shelves.flatMap(s => [-1, 1].map(k => upTo(1, beside(k < 0 ? s.a - 22 : s.a + s.gap + 22, s.y, .1, -k, 60, r.range(-.2, .2))))), ...sides(r, 72)],
      };
    },

    fireplace(r) {
      const brick = r.pick(['#b5604a', '#a8a096', '#c98b6a']), wood = r.pick(WOODS), s1 = r.seed(), flip = r.pick([-1, 1]), vase = r.pick(FABRIC);
      return {
        hw: 128, hd: 26, top: 250, shade: [132, 14], tones: ['brick', 'gray', 'wood'], match: [brick, light(brick, .25), dark(brick, .35), 'boards'],
        layers: [
          { dz: 0, box: [-145, -220, 145, 8], draw(c) {
            const q = makeRng(s1);
            shape(c, light(brick, .45), p => p.rect(-120, -196, 240, 196), () => { for (let j = 0; j < 12; j++) for (let x = -140 + (j % 2) * 17; x < 130; x += 34) { c.fillStyle = mix(brick, q.chance(.5) ? '#fffbe0' : '#3a2a26', q.range(0, .14)); c.fillRect(x, -196 + j * 17, 31, 14); } });
            shape(c, '#2f2624', p => { p.moveTo(-66, -4); p.lineTo(-66, -86); p.quadraticCurveTo(0, -142, 66, -86); p.lineTo(66, -4); p.closePath(); }, () => { oval(c, 0, -4, 70, 40, '#4a3a34'); });
            box(c, wood, -138, -212, 276, 20, 4, () => { c.fillStyle = light(wood, .3); c.fillRect(-140, -212, 280, 6); });
          } },
          { dz: .3, box: [-145, -290, 145, 10], draw(c) {
            const q = makeRng(s1 + 1), log = (x, y, s) => { box(c, '#8f6444', x - 42, y - s, 84, s * 2, s, () => { for (let i = 0; i < 5; i++) strokeLine(c, [[x - 30 + i * 12, y - 3 + q.range(-4, 4)], [x - 16 + i * 12, y - 3 + q.range(-4, 4)]], '#6a4730', 2); }); oval(c, x + 42, y, 7, s, '#e9c48c', 2.5); };
            log(-4, -40, 11);
            log(-16, -18, 12); log(14, -16, 12);
            strokeLine(c, [[-56, -6], [-56, -36]], '#4a4f50', 6); strokeLine(c, [[62, -6], [62, -36]], '#4a4f50', 6); strokeLine(c, [[-62, -9], [66, -9]], '#4a4f50', 6);
            box(c, '#cfc7b8', -136, -6, 272, 14, 4);
            // on the mantel: a clock, a vase and candles
            c.save(); c.scale(flip, 1);
            box(c, wood, -88, -262, 52, 52, [26, 26, 4, 4]); oval(c, -62, -236, 18, 18, '#fff8e6', 2.5); strokeLine(c, [[-62, -247], [-62, -236], [-54, -232]], '#3a2a26', 2.6);
            shape(c, vase, p => { p.moveTo(54, -211); p.quadraticCurveTo(34, -236, 56, -258); p.lineTo(76, -258); p.quadraticCurveTo(98, -236, 78, -211); p.closePath(); }, () => oval(c, 55, -236, 5, 12, light(vase, .5)));
            for (const [x, h] of [[8, 30], [24, 20]]) { box(c, '#fff8e6', x - 6, -212 - h, 12, h, 2); strokeLine(c, [[x, -212 - h], [x, -218 - h]], '#3a2a26', 2); }
            c.restore();
          } },
        ],
        spots: [...times(2, i => inside(i ? r.range(4, 40) : r.range(-40, -4), -22, .1, 60, r.range(-.7, .7))), ...[-1, 1].flatMap(k => [beside(-62 * flip, -212, .1, k, 50, r.range(-.2, .2)), beside(66 * flip, -212, .1, k, 46, r.range(-.2, .2)), beside(16 * flip, -212, .1, k, 40, r.range(-.3, .3))]), ...sides(r, 106)],
      };
    },

    tv(r, wx) {
      const wood = r.pick(WOODS), s1 = r.seed(), on = !wx.dark && !wx.water;
      return {
        hw: 118, hd: 22, top: 200, shade: [122, 13], tones: ['gray', 'wood', 'navy'], match: [wood, light(wood, .28), dark(wood, .35), 'grain'],
        layers: [
          { dz: 0, box: [-125, -75, 125, 6], draw(c) { box(c, wood, -112, -66, 224, 62, 5, () => { c.fillStyle = light(wood, .2); c.fillRect(-112, -66, 224, 8); }); for (const x of [-100, 6]) { c.fillStyle = dark(wood, .6); c.fillRect(x, -52, 94, 42); } for (const x of [-104, 94]) box(c, dark(wood, .2), x, -6, 9, 9, 2); } },
          { dz: .3, box: [-125, -215, 125, 2], draw(c) {
            const q = makeRng(s1);
            box(c, '#33383a', -26, -74, 52, 10, 3); box(c, '#33383a', -92, -198, 184, 122, 9);
            shape(c, on ? '#8fd3f0' : '#14191c', p => p.rect(-83, -189, 166, 104), () => {
              if (!on) { c.fillStyle = 'rgba(255,255,255,.1)'; fill(c, [[-60, -85], [-10, -189], [26, -189], [-24, -85]]); return; }
              oval(c, 46, -168, 13, 13, '#ffe066'); oval(c, -40, -70, 80, 44, '#7cc04e'); oval(c, 50, -66, 80, 40, '#5fa945'); oval(c, 0, -112, 15, 17, '#ffffff'); for (const s of [-1, 1]) oval(c, s * 7, -138, 5, 15, '#ffffff', 0, s * .18); oval(c, -5, -114, 2, 3, '#333333'); oval(c, 5, -114, 2, 3, '#333333');
            }, 2);
            bookRow(c, q, -99, -62, -10, 38); box(c, '#4a5052', 22, -32, 58, 21, 4); oval(c, 70, -21, 3, 3, on ? '#7cff8a' : '#2a2f31');
          } },
        ],
        spots: [...[-1, 1].map(k => beside(k * 74, -62, .1, k, 50, k * r.range(0, .4))), upTo(.9, { x: -46, y: -10, dz: .1, dx: 1, dy: 0, max: 40, tilt: r.range(.6, 1.2) }), ...[-1, 1].map(k => upTo(.9, beside(51 + k * 8, -10, .1, k, 40, k * r.range(.5, 1.2)))), ...sides(r, 94)],
      };
    },

    plant(r) {
      const clay = r.pick(['#e9dcc0', '#3f8a8c', '#d77b4c', '#8d9496']), s1 = r.seed(), s2 = r.seed();
      const leaf = (c, x, y, s, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); shape(c, col, p => { p.moveTo(0, 0); p.bezierCurveTo(-30, 6, -34, -34, 0, -58); p.bezierCurveTo(34, -34, 30, 6, 0, 0); }, () => { strokeLine(c, [[0, 0], [0, -52]], light(col, .35), 3); for (const k of [-16, -28, -40]) { strokeLine(c, [[0, k + 8], [-18, k - 4]], light(col, .25), 2); strokeLine(c, [[0, k + 8], [18, k - 4]], light(col, .25), 2); } }); c.restore(); };
      return {
        hw: 50, hd: 16, top: 215, shade: [54, 12], tones: ['sage', 'cream', 'teal'], match: [clay, light(clay, .4), dark(clay, .2), 'plain'],
        layers: [
          { dz: 0, box: [-155, -250, 155, -50], draw(c) { const q = makeRng(s1); for (let i = 0; i < 9; i++) { const a = -1.15 + i * .29 + q.range(-.08, .08), l = q.range(70, 118), x = Math.sin(a) * l, y = -66 - Math.cos(a) * l; c.beginPath(); c.moveTo(0, -66); c.quadraticCurveTo(x * .2, y * .8, x, y); c.strokeStyle = '#3b8442'; c.lineWidth = 5; c.stroke(); leaf(c, x, y, q.range(.85, 1.1), a * 1.2, q.pick(LEAF)); } } },
          { dz: .3, box: [-75, -135, 75, 6], draw(c) {
            const q = makeRng(s2); for (const [x, a] of [[-16, -.9], [18, .85], [2, .1]]) leaf(c, x, -66, .72, a + q.range(-.15, .15), q.pick(LEAF));
            shape(c, clay, p => { p.moveTo(-42, -72); p.lineTo(-30, 0); p.quadraticCurveTo(0, 7, 30, 0); p.lineTo(42, -72); p.closePath(); }, () => { c.fillStyle = dark(clay, .18); c.fillRect(14, -80, 40, 90); c.fillStyle = light(clay, .4); c.fillRect(-30, -66, 6, 54); });
            strokeLine(c, [[-39, -56], [39, -56]], dark(clay, .3), 3);
          } },
        ],
        spots: [...times(2, () => inside(r.range(-26, 26), -62, .1, 70, r.range(-.5, .5), ['#4b9a3e', '#8fd06a', '#2f6f38', 'foliage'])), ...times(4, () => peek(r.range(-70, 70), -r.range(110, 165), r.range(-180, 0), -.1, 70, r.range(-.6, .6), ['#4b9a3e', '#8fd06a', '#2f6f38', 'foliage'])), ...sides(r, 15)],
      };
    },

    lamp(r, wx) {
      const shadeCol = r.pick(['#fff0c2', '#f3c9a0', '#cfe3dc']), lit = !wx.dark && !wx.water;
      return {
        hw: 30, hd: 12, top: 275, shade: [34, 9], tones: ['cream'], match: [shadeCol, light(shadeCol), dark(shadeCol, .15), 'plain'],
        layers: [
          { dz: 0, box: [-60, -285, 60, 6], draw(c) { strokeLine(c, [[0, -6], [0, -220]], '#4a4038', 9); strokeLine(c, [[0, -6], [0, -220]], '#a8834a', 4); shape(c, '#a8834a', p => p.ellipse(0, -4, 28, 8, 0, 0, TAU)); shape(c, lit ? shadeCol : dark(shadeCol, .22), p => { p.moveTo(-30, -272); p.lineTo(30, -272); p.lineTo(52, -206); p.lineTo(-52, -206); p.closePath(); }, () => { c.fillStyle = 'rgba(255,255,255,.4)'; fill(c, [[-24, -272], [-10, -272], [-22, -206], [-42, -206]]); }); } },
          ...(lit ? [{ dz: .5, box: [-170, -410, 170, -70], draw(c) { const g = c.createRadialGradient(0, -238, 20, 0, -238, 165); g.addColorStop(0, 'rgba(255,232,150,.32)'); g.addColorStop(1, 'rgba(255,232,150,0)'); c.fillStyle = g; c.fillRect(-170, -410, 340, 340); } }] : []),
        ],
        spots: [],
      };
    },

    coffeetable(r) {
      const wood = r.pick(WOODS), bowl = r.pick(FABRIC), side = r.pick([-1, 1]);
      return {
        hw: 122, hd: 34, top: 120, shade: [118, 20], tones: ['wood', 'brick'], match: [wood, light(wood, .28), dark(wood, .35), 'grain'],
        layers: [
          { dz: 0, box: [-130, -96, 130, 0], draw(c) { for (const x of [-92, 82]) box(c, dark(wood, .3), x, -64, 11, 46, 2); shape(c, light(wood, .1), p => poly(p, [[-100, -90], [100, -90], [118, -62], [-118, -62]]), () => { for (let i = 0; i < 4; i++) strokeLine(c, [[-110, -85 + i * 7], [110, -85 + i * 7]], dark(wood, .12), 2); }); } },
          { dz: .3, box: [-130, -140, 130, 6], draw(c) {
            for (const x of [-112, 99]) box(c, wood, x, -50, 13, 52, 2); box(c, wood, -119, -63, 238, 19, 3, () => { c.fillStyle = light(wood, .25); c.fillRect(-120, -63, 240, 5); });
            const bx = 44 * side; for (const [x, y, col] of [[-20, -98, '#e0503f'], [18, -99, '#8aba3c'], [-1, -108, '#ffb52e'], [30, -94, '#e0503f']]) oval(c, bx + x, y, 14, 14, col, 2.6);
            shape(c, bowl, p => { p.moveTo(bx - 46, -96); p.quadraticCurveTo(bx - 34, -66, bx - 14, -66); p.lineTo(bx + 14, -66); p.quadraticCurveTo(bx + 34, -66, bx + 46, -96); p.closePath(); }, () => oval(c, bx - 22, -84, 10, 5, light(bowl, .5), 0, .6));
            const mx = -62 * side; c.beginPath(); c.arc(mx + 15, -80, 8, -1.5, 1.5); c.strokeStyle = '#8d9496'; c.lineWidth = 5; c.stroke(); box(c, '#fff8e6', mx - 14, -94, 28, 27, 5); oval(c, mx, -93, 12, 3.5, '#6a4730', 2);
          } },
        ],
        spots: [...[-1, 1].flatMap(k => [beside(44 * side, -66, .1, k, 70, r.range(-.3, .3)), beside(-62 * side, -66, .1, k, 50, r.range(-.3, .3))]), ...times(3, i => ({ x: -58 + i * 58 + r.range(-22, 22), y: -r.range(20, 28), dz: .1, dx: 0, dy: 1, max: 22, tilt: r.range(-1.2, 1.2) })), ...sides(r, 100)],
      };
    },

    toybox(r) {
      const col = r.pick(['#d8483f', '#3f7fc4', '#e0a63a', '#3f9c6a']), trim = '#fff3d0', s1 = r.seed();
      return {
        hw: 84, hd: 24, top: 130, shade: [86, 13], tones: ['rose', 'mustard', 'navy'], match: [col, light(col, .15), dark(col, .25), 'boards'],
        layers: [
          { dz: 0, box: [-95, -150, 95, -30], draw(c) {
            shape(c, dark(col, .15), p => poly(p, [[-76, -70], [76, -70], [84, -126], [-84, -126]]), () => { c.fillStyle = dark(col, .32); fill(c, [[-66, -72], [66, -72], [73, -117], [-73, -117]]); });
            c.fillStyle = dark(col, .6); c.fillRect(-72, -76, 144, 20);
            const bear = '#b5793f'; for (const x of [-56, -28]) oval(c, x, -112, 8, 8, bear, 2.6); oval(c, -42, -96, 21, 20, bear, 3); oval(c, -42, -90, 9, 7, '#e5bd86'); oval(c, -49, -100, 2.4, 3, '#33261f'); oval(c, -35, -100, 2.4, 3, '#33261f'); oval(c, -42, -93, 3, 2.2, '#33261f');
            shape(c, '#cfd8da', p => { p.moveTo(34, -66); p.lineTo(34, -104); p.quadraticCurveTo(46, -132, 58, -104); p.lineTo(58, -66); p.closePath(); }); oval(c, 46, -98, 6, 6, '#3f9ad8', 2.4); shape(c, '#e0503f', p => poly(p, [[34, -84], [22, -66], [34, -66]]));
          } },
          { dz: .3, box: [-95, -84, 95, 8], draw(c) { const q = makeRng(s1); box(c, col, -76, -66, 152, 64, 5, () => { for (let y = -44; y < 0; y += 21) strokeLine(c, [[-80, y], [80, y]], dark(col, .25), 2.6); }); box(c, trim, -80, -74, 160, 13, 4); for (const x of [-58, 0, 58]) { c.save(); c.translate(x, -32); c.rotate(q.range(-.2, .2)); const s = 13; shape(c, trim, p => { for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - 1.57, k = i % 2 ? s * .48 : s; i ? p.lineTo(Math.cos(a) * k, Math.sin(a) * k) : p.moveTo(Math.cos(a) * k, Math.sin(a) * k); } p.closePath(); }, null, 2.2); c.restore(); } } },
        ],
        spots: [...times(4, i => inside(-54 + i * 36 + r.range(-12, 12), -58, .1, 60, r.range(-.6, .6))), ...sides(r, 64), ...times(2, () => peek(r.range(-62, 62), -104, -90, -.1, 70, r.range(-.5, .5)))],
      };
    },

    yarn(r) { // a basket of yarn
      const wick = r.pick(['#c98d52', '#b58a5f', '#d9b27a']), cols = r.shuffle(FABRIC).slice(0, 3);
      const ball = (c, x, y, s, col) => shape(c, col, p => p.ellipse(x, y, s, s, 0, 0, TAU), () => { for (let i = -3; i < 4; i++) { c.beginPath(); c.ellipse(x + i * 4, y - 4, s, s * .6, .7, 0, 3); c.strokeStyle = i % 2 ? light(col, .35) : dark(col, .25); c.lineWidth = 2.2; c.stroke(); } });
      return {
        hw: 54, hd: 17, top: 105, shade: [56, 11], tones: ['wood', 'rose', 'mustard'], match: [wick, light(wick, .3), dark(wick, .25), 'checks'],
        layers: [
          { dz: 0, box: [-70, -140, 70, -30], draw(c) { oval(c, 0, -56, 46, 12, dark(wick, .55), 3); strokeLine(c, [[10, -60], [44, -128]], '#a8b0b0', 5); strokeLine(c, [[-4, -60], [-38, -124]], '#a8b0b0', 5); oval(c, 44, -128, 5, 5, '#e0503f', 2); oval(c, -38, -124, 5, 5, '#e0503f', 2); ball(c, -20, -72, 21, cols[0]); ball(c, 22, -74, 20, cols[1]); } },
          { dz: .3, box: [-70, -90, 70, 8], draw(c) { ball(c, 4, -58, 17, cols[2]); shape(c, wick, p => { p.moveTo(-50, -56); p.lineTo(-40, 0); p.quadraticCurveTo(0, 8, 40, 0); p.lineTo(50, -56); p.closePath(); }, () => { for (let y = 0, j = 0; y < 60; y += 11, j++) for (let x = -56 + (j % 2) * 9; x < 56; x += 18) { c.fillStyle = light(wick, j % 2 ? .28 : .16); c.beginPath(); c.roundRect(x, -54 + y, 16, 9, 4); c.fill(); } }); box(c, light(wick, .15), -54, -62, 108, 10, 5); } },
        ],
        spots: [...times(3, i => inside(-28 + i * 28 + r.range(-10, 10), -46, .1, 56, r.range(-.6, .6), [cols[0], light(cols[0], .35), dark(cols[0], .25), 'waves'])), ...sides(r, 22)],
      };
    },

    pouf(r) {
      const col = r.pick(FABRIC);
      return {
        hw: 56, hd: 18, top: 62, shade: [60, 12], tones: ['teal', 'plum', 'rose'], match: [col, light(col, .25), dark(col, .22), 'planks'],
        layers: [{ dz: 0, box: [-65, -72, 65, 8], draw(c) { shape(c, col, p => { p.moveTo(-48, -52); p.bezierCurveTo(-66, -40, -62, 0, -42, 2); p.quadraticCurveTo(0, 9, 42, 2); p.bezierCurveTo(62, 0, 66, -40, 48, -52); p.quadraticCurveTo(0, -66, -48, -52); }, () => { for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 11, -56); c.quadraticCurveTo(i * 21, -26, i * 13, 6); c.strokeStyle = i % 2 ? light(col, .3) : dark(col, .25); c.lineWidth = 3.4; c.stroke(); } }); shape(c, light(col, .18), p => p.ellipse(0, -52, 47, 11, 0, 0, TAU)); oval(c, 0, -53, 6, 3, dark(col, .2)); } }],
        spots: [...sides(r, 20), ...times(3, i => over(-26 + i * 26 + r.range(-10, 10), -r.range(8, 22), 34, r.range(-.5, .5)))],
      };
    },

    sidetable(r) {
      const wood = r.pick(WOODS), vase = r.pick(FABRIC), bloom = r.pick(FLOWERS), s1 = r.seed(), side = r.pick([-1, 1]);
      return {
        hw: 54, hd: 17, top: 185, shade: [56, 12], tones: ['wood', 'sage', 'plum'], match: [wood, light(wood, .28), dark(wood, .35), 'grain'],
        layers: [
          { dz: 0, box: [-60, -92, 60, 0], draw(c) { for (const x of [-38, 30]) box(c, dark(wood, .3), x, -80, 8, 70, 2); shape(c, light(wood, .12), p => p.ellipse(0, -84, 52, 11, 0, 0, TAU)); } },
          { dz: .3, box: [-70, -200, 70, 6], draw(c) {
            const q = makeRng(s1), vx = 16 * side;
            for (let i = 0; i < 6; i++) { const x = vx + (i - 2.5) * 13 + q.range(-4, 4), y = -150 + Math.abs(i - 2.5) * 8 + q.range(-10, 6); strokeLine(c, [[vx, -114], [x, y]], '#3b8442', 3.5); blossom(c, x, y, q.range(11, 14), i % 2 ? bloom : '#ffffff', bloom === '#ffb52e' ? '#a85a1c' : '#ffd23f'); }
            shape(c, vase, p => { p.moveTo(vx - 12, -122); p.quadraticCurveTo(vx - 32, -96, vx - 14, -80); p.lineTo(vx + 14, -80); p.quadraticCurveTo(vx + 32, -96, vx + 12, -122); p.closePath(); }, () => oval(c, vx - 12, -99, 4, 10, light(vase, .5)));
            for (const x of [-46, 37]) box(c, wood, x, -72, 9, 74, 2); box(c, wood, -50, -78, 100, 26, 3, () => { c.fillStyle = light(wood, .2); c.fillRect(-50, -78, 100, 5); }); oval(c, 0, -63, 5, 5, '#ffd23f', 2);
          } },
        ],
        spots: [...[-1, 1].map(k => beside(16 * side, -82, .1, k, 46, r.range(-.3, .3))), ...times(2, () => ({ x: r.range(-20, 20), y: -24, dz: .1, dx: 0, dy: 1, max: 22, tilt: r.range(-1.2, 1.2) })), ...sides(r, 24)],
      };
    },

    teddy(r) {
      const col = r.pick(['#b5793f', '#d9b27a', '#8d9496']), bow = r.pick(FABRIC), inner = light(col, .45);
      return {
        hw: 46, hd: 15, top: 108, shade: [50, 11], tones: ['wood', 'cream', 'mustard'], match: [col, inner, dark(col, .2), 'soil'],
        layers: [{ dz: 0, box: [-62, -118, 62, 8], draw(c) {
          for (const s of [-1, 1]) { shape(c, col, p => p.ellipse(s * 21, -98, 11, 11, 0, 0, TAU), () => oval(c, s * 21, -97, 6, 6, inner)); shape(c, col, p => p.ellipse(s * 36, -42, 11, 22, s * -.5, 0, TAU)); }
          shape(c, col, p => p.ellipse(0, -34, 32, 34, 0, 0, TAU), () => { oval(c, 0, -30, 19, 22, inner); });
          shape(c, col, p => p.ellipse(0, -80, 29, 25, 0, 0, TAU), () => { oval(c, 20, -72, 14, 24, dark(col, .14)); oval(c, 0, -72, 14, 11, inner); }); oval(c, -11, -84, 3, 4, '#33261f'); oval(c, 11, -84, 3, 4, '#33261f'); oval(c, 0, -77, 4.5, 3.2, '#33261f'); strokeLine(c, [[0, -74], [0, -69]], '#33261f', 2.2);
          shape(c, bow, p => { p.moveTo(0, -56); p.lineTo(-18, -64); p.lineTo(-18, -48); p.closePath(); p.moveTo(0, -56); p.lineTo(18, -64); p.lineTo(18, -48); p.closePath(); }, null, 2.6);
          for (const s of [-1, 1]) shape(c, col, p => p.ellipse(s * 28, -9, 18, 14, 0, 0, TAU), () => oval(c, s * 29, -8, 9, 7, inner));
        } }],
        spots: [...sides(r, 14), peek(r.range(-5, 5), -84, -90, -.1, 60, r.range(-.3, .3))],
      };
    },

    cat(r) {
      const col = r.pick(['#e8944a', '#8d9496', '#4a4a50', '#f1e2c6']), st = dark(col, .25);
      return {
        hw: 66, hd: 16, top: 62, shade: [68, 11], tones: ['brick', 'gray', 'cream'], match: [col, st, light(col, .3), 'grain'],
        layers: [{ dz: 0, box: [-82, -84, 82, 8], draw(c) {
          shape(c, col, p => { p.moveTo(-62, 0); p.bezierCurveTo(-74, -62, 40, -76, 62, -20); p.quadraticCurveTo(66, 2, 40, 3); p.closePath(); }, () => { for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-26 + i * 17, -70); c.quadraticCurveTo(-18 + i * 18, -52, -24 + i * 18, -36); c.strokeStyle = st; c.lineWidth = 6; c.stroke(); } oval(c, 20, 2, 50, 10, st); });
          c.beginPath(); c.moveTo(58, -8); c.bezierCurveTo(40, 12, -4, 2, -18, -2); c.lineCap = 'round'; c.strokeStyle = inkOf(col); c.lineWidth = 19; c.stroke(); c.strokeStyle = col; c.lineWidth = 13; c.stroke(); oval(c, -18, -2, 6.5, 6.5, light(col, .5));
          for (const s of [-1, 1]) shape(c, col, p => poly(p, [[-46 + s * 20, -40], [-46 + s * 19, -64], [-46 + s * 4, -50]]));
          shape(c, col, p => p.ellipse(-46, -30, 26, 22, 0, 0, TAU), () => { for (const x of [-54, -46, -38]) strokeLine(c, [[x, -54], [x, -44]], st, 4); oval(c, -46, -20, 12, 8, light(col, .5)); });
          for (const s of [-1, 1]) { c.beginPath(); c.arc(-46 + s * 11, -32, 5, .2, 2.9); c.strokeStyle = '#2b2422'; c.lineWidth = 2.6; c.stroke(); strokeLine(c, [[-46 + s * 14, -22], [-46 + s * 32, -25]], '#2b2422', 1.5); } oval(c, -46, -24, 3.4, 2.4, '#e07a8a');
        } }],
        spots: [...times(3, i => over(-12 + i * 24 + r.range(-9, 9), -r.range(10, 22), 32, r.range(-.6, .6))), ...sides(r, 44, 60, 40)],
      };
    },

    cushion(r) {
      const col = r.pick(FABRIC), b = light(col, .45), way = r.int(0, 2);
      return {
        hw: 46, hd: 13, top: 40, shade: [50, 9], tones: ['teal', 'rose', 'mustard', 'plum'], match: [col, b, dark(col, .2), way ? 'boards' : 'soil'],
        layers: [{ dz: 0, box: [-60, -56, 60, 10], draw(c) { shape(c, col, p => { p.moveTo(-52, 2); p.quadraticCurveTo(-46, -18, -50, -38); p.quadraticCurveTo(0, -50, 50, -38); p.quadraticCurveTo(46, -18, 52, 2); p.quadraticCurveTo(0, 10, -52, 2); }, () => { if (way === 0) for (let i = 0; i < 18; i++) oval(c, -42 + (i % 6) * 17, -32 + Math.floor(i / 6) * 14, 3.6, 3.6, b); else if (way === 1) for (const y of [-30, -16, -2]) strokeLine(c, [[-60, y], [60, y]], b, 5); else { shape(c, b, p => p.ellipse(0, -19, 26, 12, 0, 0, TAU), null, 0); oval(c, 0, -19, 15, 6, col); } }); for (const [x, y] of [[-52, 3], [52, 3], [-50, -38], [50, -38]]) oval(c, x, y, 4, 4, b, 2); } }],
        spots: [...times(3, i => over(-28 + i * 28 + r.range(-9, 9), -r.range(4, 14), 26, r.range(-.6, .6))), ...sides(r, 24)],
      };
    },

    bookstack(r) {
      const cols = r.shuffle(bookCols).slice(0, 4), s1 = r.seed();
      return {
        hw: 42, hd: 13, top: 62, shade: [46, 9], tones: ['navy', 'brick', 'cream'], match: [cols[1], '#fff8e6', cols[2], 'boards'],
        layers: [{ dz: 0, box: [-58, -76, 58, 8], draw(c) { const q = makeRng(s1); cols.forEach((col, i) => { const w = 84 - i * 7, x = -w / 2 + q.range(-6, 6), y = -15 - i * 15; box(c, '#fff8e6', x + 3, y + 2, w - 3, 11, 1); shape(c, col, p => { p.moveTo(x + w, y); p.lineTo(x, y); p.quadraticCurveTo(x - 7, y + 7, x, y + 15); p.lineTo(x + w, y + 15); p.lineTo(x + w, y + 11); p.lineTo(x + 5, y + 11); p.lineTo(x + 5, y + 4); p.lineTo(x + w, y + 4); p.closePath(); }, null, 2.4); }); } }],
        spots: [...times(3, i => over(-18 + i * 18 + r.range(-7, 7), -r.range(4, 16), 38, r.range(-.5, .5))), ...sides(r, 13)],
      };
    },

    blocks(r) {
      const cols = r.shuffle(['#e0503f', '#3f7fc4', '#ffb52e', '#3f9c6a']), abc = r.pick(['EGG', 'ABC', 'XYZ', '123']), stack = r.chance(.6);
      const block = (c, x, y, col, ch) => { box(c, '#f0cf96', x - 17, y - 34, 34, 34, 4); box(c, col, x - 12, y - 29, 24, 24, 3); c.fillStyle = '#fffef8'; c.font = '800 21px Grandstander, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, x, y - 15); };
      return {
        noFlip: true, hw: 44, hd: 11, top: 68, shade: [46, 8], tones: ['mustard', 'rose', 'navy'], match: ['#f0cf96', cols[0], cols[1], 'checks'],
        layers: [{ dz: 0, box: [-60, -76, 60, 6], draw(c) { if (stack) { block(c, -19, 2, cols[0], abc[0]); block(c, 19, 2, cols[1], abc[1]); block(c, 1, -33, cols[2], abc[2]); } else [-37, 0, 37].forEach((x, i) => block(c, x, 2, cols[i], abc[i])); } }],
        spots: [...sides(r, 14), ...times(3, i => over(-26 + i * 26 + r.range(-9, 9), -r.range(4, 12), 46, r.range(-.5, .5)))],
      };
    },

    slippers(r) { // rabbit slippers
      const col = r.pick(['#f5a8c0', '#bcd6e8', '#fff3e0', '#c9b6e0']);
      const one = (c, x, front) => { if (!front) { shape(c, dark(col, .3), p => p.ellipse(x, -24, 20, 9, 0, 0, TAU)); return; } shape(c, col, p => { p.moveTo(x - 23, -24); p.quadraticCurveTo(x, -12, x + 23, -24); p.quadraticCurveTo(x + 30, 6, x, 6); p.quadraticCurveTo(x - 30, 6, x - 23, -24); }, () => oval(c, x + 15, 0, 14, 20, dark(col, .12))); for (const s of [-1, 1]) { shape(c, col, p => p.ellipse(x + s * 9, -27, 5.5, 14, s * .28, 0, TAU), () => oval(c, x + s * 9, -27, 2.4, 9, light(col, .5), 0, s * .28), 2.4); oval(c, x + s * 7, -7, 2.2, 2.8, '#33261f'); } oval(c, x, -2, 3, 2.2, '#e07a8a'); };
      return {
        hw: 54, hd: 12, top: 34, shade: [56, 9], tones: ['rose', 'plum', 'cream'], match: [col, light(col, .5), dark(col, .15), 'plain'],
        layers: [{ dz: 0, box: [-65, -45, 65, 10], draw(c) { one(c, -28); one(c, 28); } }, { dz: .3, box: [-65, -45, 65, 12], draw(c) { one(c, -28, true); one(c, 28, true); } }],
        spots: [...[-28, 28].map(x => inside(x + r.range(-4, 4), 4, .1, 40, r.range(-.5, .5))), over(r.range(-8, 8), -10, 34, r.range(-.5, .5)), ...sides(r, 32)],
      };
    },

    blanket(r) { // a crumpled heap
      const col = r.pick(FABRIC), b = light(col, .4);
      return {
        hw: 62, hd: 14, top: 50, shade: [64, 10], tones: ['plum', 'teal', 'rose'], match: [col, b, dark(col, .2), 'blanket'],
        layers: [
          { dz: 0, box: [-75, -66, 75, 6], draw(c) { shape(c, dark(col, .2), p => { p.moveTo(-50, -4); p.bezierCurveTo(-50, -40, -20, -62, 4, -44); p.bezierCurveTo(30, -60, 58, -36, 54, -4); p.closePath(); }, () => { for (let x = -50; x < 60; x += 17) strokeLine(c, [[x, -60], [x + 9, 0]], dark(b, .2), 5); }); } },
          { dz: .3, box: [-80, -50, 80, 10], draw(c) { shape(c, col, p => { p.moveTo(-64, 4); p.bezierCurveTo(-66, -20, -44, -34, -28, -20); p.bezierCurveTo(-10, -42, 12, -32, 20, -18); p.bezierCurveTo(40, -36, 70, -16, 64, 4); p.quadraticCurveTo(30, 10, 0, 4); p.quadraticCurveTo(-34, 10, -64, 4); }, () => { for (let x = -70; x < 80; x += 17) { c.beginPath(); c.moveTo(x, -45); c.quadraticCurveTo(x + 13, -18, x, 12); c.strokeStyle = b; c.lineWidth = 6; c.stroke(); } strokeLine(c, [[-28, -20], [-20, 0]], dark(col, .35), 3); strokeLine(c, [[20, -18], [14, 2]], dark(col, .35), 3); }); } },
        ],
        spots: [...times(4, i => inside(-42 + i * 28 + r.range(-10, 10), 0, .1, 46, r.range(-.8, .8))), ...times(2, () => over(r.range(-36, 36), -r.range(6, 16), 40, r.range(-.6, .6))), ...sides(r, 32)],
      };
    },

    // Only at a party
    balloon(r) { // lies about looking a lot like an egg
      const col = r.pick(['#e0503f', '#3f9ad8', '#ffb52e', '#b678e0', '#3fae8c', '#f26d9b']), w = r.range(22, 28), h = w * r.range(1.12, 1.3), a = r.range(-.7, .7);
      return { hw: w + 2, hd: 10, top: h * 2, shade: [w, 7], tones: ['rose'], match: [col, light(col, .4), dark(col, .2), 'plain'], spots: [], layers: [{ dz: 0, box: [-50, -80, 50, 10], draw(c) { c.translate(0, -h); c.rotate(a); shape(c, col, p => { p.moveTo(-4, h + 5); p.lineTo(4, h + 5); p.lineTo(0, h - 2); p.closePath(); }, null, 2.4); shape(c, col, p => p.ellipse(0, 0, w, h, 0, 0, TAU), () => { oval(c, w * .5, h * .3, w * .7, h, dark(col, .14)); oval(c, 0, 0, w * .72, h * .8, col); oval(c, -w * .4, -h * .45, w * .18, h * .24, 'rgba(255,255,255,.7)', 0, .4); }, 2.6); } }] };
    },
    hat(r) {
      const col = r.pick(['#e0503f', '#3f9ad8', '#3fae8c', '#b678e0']), dots = r.chance(.5);
      return { hw: 34, hd: 11, top: 84, shade: [36, 8], tones: ['rose', 'teal', 'mustard'], match: [col, '#ffe066', dark(col, .2), dots ? 'soil' : 'boards'], layers: [{ dz: 0, box: [-50, -105, 50, 10], draw(c) { shape(c, col, p => { p.moveTo(0, -84); p.lineTo(33, -2); p.quadraticCurveTo(0, 9, -33, -2); p.closePath(); }, () => { if (dots) for (const [x, y] of [[0, -54], [-10, -30], [12, -28], [-20, -8], [2, -8], [22, -6]]) oval(c, x, y, 5, 5, '#ffe066'); else for (const y of [-58, -34, -10]) strokeLine(c, [[-34, y + 6], [34, y - 6]], '#ffe066', 7); }); oval(c, 0, -86, 10, 10, '#fff8e6', 2.6); } }], spots: sides(r, 8) };
    },
    present(r) {
      const col = r.pick(FABRIC), tie = r.pick(['#ffe066', '#ffffff', '#f58fb0']), w = r.range(38, 52), h = r.range(44, 62);
      return { hw: w + 4, hd: 15, top: h + 24, shade: [w + 6, 10], tones: ['teal', 'rose', 'plum'], match: [col, tie, dark(col, .2), 'soil'], layers: [{ dz: 0, box: [-70, -105, 70, 8], draw(c) { box(c, col, -w, -h, w * 2, h, 3, () => { for (let i = 0; i < 14; i++) oval(c, -w + 8 + (i % 5) * w * .44, -h + 24 + Math.floor(i / 5) * 15, 3, 3, light(col, .4)); }); box(c, light(col, .12), -w - 5, -h - 8, w * 2 + 10, 17, 3); c.fillStyle = tie; c.fillRect(-7, -h - 6, 14, h + 4); for (const k of [-1, 1]) shape(c, tie, p => { p.moveTo(0, -h - 8); p.bezierCurveTo(k * 10, -h - 38, k * 44, -h - 30, 0, -h - 8); }, null, 2.6); oval(c, 0, -h - 9, 6, 5, tie, 2.4); } }], spots: [...sides(r, w - 22), ...times(2, i => over((i ? 1 : -1) * r.range(10, 28), -r.range(6, 20), 50, r.range(-.5, .5)))] };
    },

    // Only in a flood
    duck: r => ({ hw: 48, hd: 12, top: 74, shade: [1, 1], tones: ['mustard'], match: ['#ffd23f', '#fff0a8', '#eda52a', 'plain'], layers: [{ dz: 0, box: [-70, -90, 70, 10], draw(c) { c.translate(0, -28); PRIZES[0].draw(c); } }], spots: sides(r, 10) }),
    boat: r => ({ hw: 58, hd: 12, top: 84, shade: [1, 1], tones: ['cream', 'gray'], match: ['#fffdf5', '#dfe6ea', '#b9c5cc', 'planks'], layers: [{ dz: 0, box: [-70, -95, 70, 10], draw(c) { shape(c, '#fffdf5', p => poly(p, [[0, -84], [26, -26], [-26, -26]]), () => { c.fillStyle = '#dbe3e8'; fill(c, [[0, -84], [26, -26], [0, -26]]); }); shape(c, '#fffdf5', p => poly(p, [[-62, -38], [0, -24], [62, -38], [36, 2], [-36, 2]]), () => { c.fillStyle = '#dbe3e8'; fill(c, [[0, -24], [62, -38], [36, 2], [0, 2]]); }); } }], spots: sides(r, 14) }),
  };

  SCENES.livingroom = {
    name: 'living room', unit: 'room', indoor: true, avoid: ['wood'], small: ['cushion', 'bookstack', 'blocks', 'slippers', 'blanket', 'duck', 'boat', 'balloon', 'hat'], kinds,
    eggs: {
      wood: [['#b98a5a', '#7d5638', '#ecc890'], ['#8f6444', '#d9a870', '#5f4029']],
      cream: [['#fff3d8', '#e0a63a', '#c9576a'], ['#fffaf0', '#3f8a8c', '#e9c48c']],
      teal: [['#5aa9aa', '#2c6b6d', '#c9ecea'], ['#3f8a8c', '#a8dbd6', '#f6e3b0']],
      rose: [['#ee9aa8', '#c04a60', '#ffe7ea'], ['#c9576a', '#f8c0c8', '#8a2f42']],
      mustard: [['#f2c14e', '#b8741f', '#fff3cc'], ['#e0a63a', '#fff0c2', '#8a5a1c']],
      navy: [['#7f93cc', '#3c4f86', '#e6ebfa'], ['#5a6fa8', '#c3cff0', '#2c3a66']],
      plum: [['#b98acb', '#6c4380', '#f1e0f7'], ['#8a5f9c', '#dcc0e8', '#54336a']],
      sage: [['#a5bd86', '#5f7c47', '#eaf2da'], ['#7d9a62', '#d3e2bd', '#4a6336']],
      brick: [['#d98068', '#94402c', '#f8d3c0'], ['#a34a38', '#eda58e', '#6a2a1e']],
      gray: [['#bcc4c6', '#737f83', '#f1f5f5'], ['#8d9a9e', '#dbe3e5', '#56636a']],
    },
    fenceBase: (W, H) => W > H ? H * .375 : H * .3,
    size: (y, W, H) => { const f = SCENES.livingroom.fenceBase(W, H); return .78 + .46 * (y - f) / (H - f); },
    window(W, H) { const f = this.fenceBase(W, H), w = Math.min(310, W * .4), h = 180; return { x: W / 2 - w / 2, y: f - 132 - h, w, h }; },

    plan(r, W, H, weather, wx) {
      const wide = W > H, area = W * H / 1e6, list = [], flip = r.chance(.5);
      const add = (kind, from, to, x) => list.push({ kind, from, to, x: x && (flip ? [1 - x[1], 1 - x[0]] : x) });
      add('sofa', .03, .05, wide ? [.44, .56] : [.5, .52]);
      add('bookshelf', 0, .01, wide ? [.07, .13] : [.11, .13]);
      add('fireplace', 0, .01, wide ? [.85, .9] : [.85, .87]);
      if (wide) { add('tv', .01, .03, [.25, .29]); add('plant', .01, .04, [.345, .37]); add('lamp', .01, .03, [.64, .66]); add('sidetable', .02, .05, [.72, .75]); }
      add('coffeetable', .3, .48, [.3, .7]);
      for (const k of r.shuffle(['armchair', 'toybox', 'yarn', 'plant', 'cat', 'teddy', 'pouf']).slice(0, wide ? 6 : 5)) add(k, .2, .86);
      if (wx.water) { add('duck', .2, .9); add('boat', .2, .9); add('duck', .3, .95); }
      if (wx.party) { for (let i = 0; i < (wide ? 9 : 7); i++) add('balloon', .1, .96); for (const k of ['hat', 'present', 'present', 'hat', 'present']) add(k, .15, .95); }
      const small = ['cushion', 'bookstack', 'blocks', 'slippers', 'blanket', 'cushion', 'pouf', 'teddy'];
      for (const k of [...r.shuffle(small), ...r.shuffle(small)].slice(0, Math.round((wx.party ? 4.5 : 7.5) * area) + 1)) add(k, .16, .96);
      return list;
    },

    paintSky(c, r, W, H, weather, wx) {
      const f = this.fenceBase(W, H), tint = wx.night ? ['#0b1433', '#1a2a58', '#33467c'] : wx.lightning ? ['#1d2940', '#3a4a66', '#56677f'] : wx.rain ? ['#7f93a3', '#a9b8c2', '#c5ced3'] : wx.dark ? ['#6fa4cf', '#b9d9ea', '#f4ecd2'] : ['#5fbbe8', '#c9ecf2', '#fdf3cf'];
      const g = c.createLinearGradient(0, 0, 0, f); tint.forEach((t, i) => g.addColorStop([0, .7, 1][i], t)); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (wx.night) { // stars and a moon
        const v = this.window(W, H), mx = v.x + v.w * .73, my = v.y + v.h * .2;
        for (let i = 0; i < 44; i++) { const s = r.range(.7, 1.9); oval(c, v.x + r() * v.w, v.y + r() * v.h * .72, s, s, r.chance(.3) ? '#ffe9b0' : '#ffffff'); }
        const q = c.createRadialGradient(mx, my, 10, mx, my, 62); q.addColorStop(0, 'rgba(255,246,206,.5)'); q.addColorStop(1, 'rgba(255,246,206,0)'); c.fillStyle = q; c.fillRect(mx - 62, my - 62, 124, 124);
        oval(c, mx, my, 20, 20, '#fff4cc'); oval(c, mx - 6, my - 5, 4.5, 4, '#ecdba6'); oval(c, mx + 7, my + 4, 3.4, 3, '#ecdba6'); oval(c, mx - 3, my + 9, 2.6, 2.2, '#ecdba6');
      }
    },
    cloud: (c, r) => SCENES.backyard.cloud(c, r),
    paintView(c, r, W, H, wx) { // what you see out of the window, in front of the clouds
      const v = this.window(W, H), b = v.y + v.h, t = col => wx.night ? mix(col, '#101b40', .72) : wx.lightning ? mix(col, '#16213a', .5) : wx.rain ? mix(col, '#6c7f8c', .3) : col;
      c.save(); c.beginPath(); c.rect(v.x, v.y, v.w, v.h); c.clip();
      for (let x = v.x - 20; x < v.x + v.w + 40; x += 44) leafClump(c, r, x, b - 46, 36, 30, t('#9fcfa0'));
      c.fillStyle = t('#dda565'); for (let x = v.x - 6; x < v.x + v.w; x += 22) { c.fillRect(x, b - 52, 20, 40); strokeLine(c, [[x + 21, b - 52], [x + 21, b - 12]], t('#8a5f35'), 2); }
      c.fillStyle = t('#7cc04e'); c.fillRect(v.x, b - 16, v.w, 20); leafClump(c, r, v.x + v.w * .2, b - 22, 40, 26, t('#479a4a')); c.restore();
    },

    paintGround(c, r, W, H, wx) {
      const f = this.fenceBase(W, H), v = this.window(W, H);
      // Wall
      const wall = r.pick(['#f0d9b8', '#bcd8cf', '#f2c9b8', '#c9d3e8', '#e6dca8', '#dcc6dc']), paper = r.int(0, 2), mark = dark(wall, .09);
      c.fillStyle = wall; c.fillRect(0, 0, W, f);
      if (paper === 0) { c.fillStyle = mark; for (let x = 0; x < W; x += 46) c.fillRect(x, 0, 21, f); }
      if (paper === 1) for (let j = 0; j < f / 34; j++) for (let x = (j % 2) * 24; x < W; x += 48) blossom(c, x, j * 34 + 14, 7, mark, light(wall, .4));
      if (paper === 2) for (let j = 0; j < f / 30; j++) for (let x = (j % 2) * 22; x < W; x += 44) { c.fillStyle = mark; fill(c, [[x, j * 30 - 11], [x + 9, j * 30], [x, j * 30 + 11], [x - 9, j * 30]]); }
      const top = c.createLinearGradient(0, 0, 0, f); top.addColorStop(0, 'rgba(50,40,70,.16)'); top.addColorStop(.4, 'rgba(50,40,70,0)'); top.addColorStop(1, 'rgba(50,40,70,.12)'); c.fillStyle = top; c.fillRect(0, 0, W, f);
      box(c, '#fff8ea', -10, f - 74, W + 20, 80, 0); for (let x = 12; x < W; x += 96) box(c, '#f6ecd6', x, f - 62, 82, 42, 3); box(c, '#fff8ea', -10, f - 80, W + 20, 9, 2); box(c, '#f1e5cc', -10, f - 13, W + 20, 16, 0);
      // Pictures
      const frame = (x, y, w, h, kind) => { const wood = r.pick(WOODS); box(c, wood, x - w / 2, y - h / 2, w, h, 3, () => {}); const ix = x - w / 2 + 8, iy = y - h / 2 + 8, iw = w - 16, ih = h - 16; shape(c, kind === 1 ? '#8fd3f0' : '#fff3d8', p => p.rect(ix, iy, iw, ih), () => { if (kind === 0) { oval(c, x, y + ih * .1, iw * .22, ih * .3, '#f58fb0', 2); strokeLine(c, [[x - iw * .2, y + 2], [x - 6, y + 8], [x + 6, y], [x + iw * .2, y + 7]], '#ffffff', 3); } else if (kind === 1) { oval(c, ix + iw * .75, iy + ih * .28, 8, 8, '#ffe066'); oval(c, x - 10, iy + ih, iw * .6, ih * .42, '#7cc04e'); oval(c, x + 24, iy + ih, iw * .5, ih * .3, '#58a83c'); } else { strokeLine(c, [[x, iy + ih], [x, y]], '#3b8442', 4); blossom(c, x, y - 4, Math.min(iw, ih) * .28, r.pick(FLOWERS)); } }, 2); };
      const py = f - 210;
      if (W > H) { frame(W * .27, f - 268, 92, 74, 1); frame(v.x + v.w + 190, py - 22, 66, 82, r.pick([0, 2])); frame(v.x - 120, py - 40, 60, 74, r.pick([0, 2])); } else { frame(W * .12, f - 300, 70, 62, 1); frame(W * .88, f - 292, 62, 74, r.pick([0, 2])); }
      // Window: the glass is left clear, so the sky behind shows through
      c.clearRect(v.x, v.y, v.w, v.h);
      c.fillStyle = 'rgba(255,255,255,.16)'; fill(c, [[v.x + v.w * .1, v.y + v.h], [v.x + v.w * .34, v.y], [v.x + v.w * .44, v.y], [v.x + v.w * .2, v.y + v.h]]);
      c.strokeStyle = inkOf('#e8dcc0'); c.lineWidth = 18; c.strokeRect(v.x, v.y, v.w, v.h); c.strokeStyle = '#fffaf0'; c.lineWidth = 12; c.strokeRect(v.x, v.y, v.w, v.h);
      for (const pts of [[[v.x + v.w / 2, v.y], [v.x + v.w / 2, v.y + v.h]], [[v.x, v.y + v.h * .42], [v.x + v.w, v.y + v.h * .42]]]) { strokeLine(c, pts, inkOf('#e8dcc0'), 11); strokeLine(c, pts, '#fffaf0', 6); }
      box(c, '#fffaf0', v.x - 24, v.y + v.h + 2, v.w + 48, 13, 3);
      const cur = r.pick(FABRIC); strokeLine(c, [[v.x - 54, v.y - 18], [v.x + v.w + 54, v.y - 18]], '#5f4029', 8);
      for (const s of [-1, 1]) { const ox = s < 0 ? v.x - 46 : v.x + v.w + 46, inn = s < 0 ? v.x + 24 : v.x + v.w - 24; shape(c, cur, p => { p.moveTo(ox, v.y - 18); p.lineTo(inn, v.y - 18); p.quadraticCurveTo(inn - s * -6, v.y + v.h * .5, ox - s * 34, v.y + v.h * .66); p.quadraticCurveTo(ox - s * 24, v.y + v.h * .9, ox - s * 30, v.y + v.h + 30); p.lineTo(ox + s * 4, v.y + v.h + 30); p.closePath(); }, () => { for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(ox + (inn - ox) * i / 5, v.y - 20); c.quadraticCurveTo(ox + (inn - ox) * i / 6, v.y + v.h * .4, ox - s * (6 + i * 5), v.y + v.h * .68); c.lineTo(ox - s * (2 + i * 6), v.y + v.h + 34); c.strokeStyle = i % 2 ? dark(cur, .2) : light(cur, .25); c.lineWidth = 5; c.stroke(); } }); strokeLine(c, [[ox + s * 4, v.y + v.h * .66], [ox - s * 36, v.y + v.h * .66]], '#ffd98a', 7); }
      // Floor boards
      const wood = r.pick(['#d9a56b', '#c08a58', '#e2bd8c', '#a87850']), vx = W / 2;
      c.fillStyle = wood; c.fillRect(0, f, W, H - f);
      const n = Math.ceil(W / 62), a = W / n, edge = (i, y) => vx + (i - n / 2) * a * lerpN(.9, 1.55, (y - f) / (H - f));
      for (let i = -n; i < n * 2; i++) { let y = f + r.range(-120, 0); while (y < H) { const len = r.range(90, 210) * this.size(Math.max(f, y), W, H), y0 = Math.max(f, y), y1 = Math.min(H, y + len); if (y1 > y0) { const pts = [[edge(i, y0), y0], [edge(i + 1, y0), y0], [edge(i + 1, y1), y1], [edge(i, y1), y1]]; c.fillStyle = mix(wood, r.chance(.5) ? '#fff3d8' : '#5f4029', r.range(0, .13)); fill(c, pts); c.beginPath(); poly(c, pts); c.strokeStyle = dark(wood, .2); c.lineWidth = 1.8; c.stroke(); const gx = (pts[0][0] + pts[1][0]) / 2 + r.range(-14, 14); strokeLine(c, [[gx, y0 + 12], [gx + (gx - vx) * .03, Math.max(y0 + 14, y1 - 16)]], dark(wood, .08), 2); } y += len; } }
      const sh = c.createLinearGradient(0, f, 0, f + 60); sh.addColorStop(0, 'rgba(60,35,25,.35)'); sh.addColorStop(1, 'rgba(60,35,25,0)'); c.fillStyle = sh; c.fillRect(0, f, W, 60);
      // Rug
      const rc = r.pick(FABRIC), r2 = light(rc, .55), ry = f + (H - f) * .47, rw = W > H ? W * .31 : W * .42, rh = (H - f) * (W > H ? .27 : .2), round = r.chance(.5);
      const rug = (k, col, line) => shape(c, col, p => { if (round) p.ellipse(vx, ry, rw * k, rh * k, 0, 0, TAU); else poly(p, [[vx - rw * .84 * k, ry - rh * k], [vx + rw * .84 * k, ry - rh * k], [vx + rw * k, ry + rh * k], [vx - rw * k, ry + rh * k]]); }, null, line);
      c.save(); c.translate(0, 6); c.globalAlpha = .25; rug(1.02, '#3a2418', 0); c.restore();
      rug(1, rc, 3); rug(.9, r2, 0); rug(.84, rc, 0); rug(.62, light(rc, .2), 0);
      for (let i = 0; i < 26; i++) { const t = i / 26 * TAU, k = .73, x = round ? vx + Math.cos(t) * rw * k : vx + Math.sign(Math.cos(t)) * Math.min(1, Math.abs(Math.cos(t)) * 1.35) * rw * k * .93, y = round ? ry + Math.sin(t) * rh * k : ry + Math.sign(Math.sin(t)) * Math.min(1, Math.abs(Math.sin(t)) * 1.35) * rh * k; c.fillStyle = r2; fill(c, [[x, y - 8], [x + 13, y], [x, y + 8], [x - 13, y]]); }
      blossom(c, vx, ry, 34, r2, dark(rc, .1));
      // Sunlight on the floor
      if (!wx.water) { c.fillStyle = wx.night ? 'rgba(190,210,255,.14)' : 'rgba(255,244,200,.17)'; for (const q of this.beam(W, H)) fill(c, q); }
      if (wx.water) this.flood(c, r, W, H, wx);
      if (wx.party) { // bunting, streamers and confetti
        const y0 = f - 312, bright = ['#e0503f', '#3f9ad8', '#ffb52e', '#b678e0', '#3fae8c', '#f26d9b'], n = Math.ceil(W / 44), sag = x => y0 - 14 + Math.sin((x / W * 3 % 1) * Math.PI) * 30;
        for (let i = 0; i < n; i++) { const x = i * 44, a = sag(x), b = sag(x + 44); strokeLine(c, [[x, a], [x + 44, b]], '#5f4029', 2.5); shape(c, bright[i % 6], p => poly(p, [[x + 5, a + 1], [x + 39, b + 1], [x + 22, (a + b) / 2 + 36]]), null, 2.2); }
        this.confetti(c, r, 0, f, W, H - f, Math.round(W * (H - f) / 1500));
      }
    },
    confetti(c, r, x, y, w, h, n) { for (let i = 0; i < n; i++) { c.save(); c.translate(x + r() * w, y + r() * h); c.rotate(r() * 6); c.fillStyle = r.pick(['#e0503f', '#3f9ad8', '#ffb52e', '#b678e0', '#3fae8c', '#f26d9b', '#ffffff']); if (i % 3) c.fillRect(-5, -2.6, 10, 5.2); else { c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill(); } c.restore(); } },
    // Where window light lands on the floor: one patch for each half of the window.
    beam(W, H) { const f = this.fenceBase(W, H), v = this.window(W, H), y0 = f + (H - f) * .1, y1 = f + (H - f) * .78, k = .9 + .5, off = v.w * .2; return [0, 1].map(i => { const a = v.x + v.w * (i * .52), b = a + v.w * .48, far = x => W / 2 + (x - W / 2) * k * 1.25 + off; return [[a + off * .2, y0], [b + off * .2, y0], [far(b), y1], [far(a), y1]]; }); },
    flood(c, r, W, H, wx) {
      const f = this.fenceBase(W, H), line = f - wx.water * .78;
      const g = c.createLinearGradient(0, line, 0, H); g.addColorStop(0, `rgba(126,186,196,${wx.murk})`); g.addColorStop(1, `rgba(58,128,150,${Math.min(.9, wx.murk + .14)})`); c.fillStyle = g; c.fillRect(0, line, W, H - line);
      strokeLine(c, [[-5, line], [W + 5, line]], '#e3f4f6', 3);
      for (let i = 0; i < 90; i++) { const y = line + 10 + (H - line) * r() ** .9, s = this.size(Math.max(f, y), W, H), w = r.range(18, 60) * s, x = r() * W; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .5, y - 6 * s, x, y); c.quadraticCurveTo(x + w * .5, y + 6 * s, x + w, y); c.strokeStyle = i % 3 ? 'rgba(235,250,252,.4)' : 'rgba(30,90,115,.28)'; c.lineWidth = 3 * s; c.stroke(); }
    },
  };
  function lerpN(a, b, t) { return a + (b - a) * t; }
})();
