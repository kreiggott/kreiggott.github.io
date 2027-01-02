// The backyard: its colors, its objects, and where things are allowed to go.
//
// Every object is drawn around the middle of its base (0,0), with up being negative.
// It returns:
//   hw, hd   how much ground it takes up (half width, half depth)
//   top      how tall it is
//   layers   pictures with an order `dz`, so an egg can sit between two of them
//   spots    places to tuck an egg: a start point (bottom of the egg), and the direction
//            to slide it until enough shows. A spot with `dz` is inside the object.
//            A spot without it lies on the ground behind the object.
//   tones    which egg colors blend in here (easy levels avoid these)
//   match    the object's own colors and pattern, worn by eggs on hard levels. A spot can have its own.
'use strict';
const SCENES = {};

(() => {
  const GREENS = ['#58a83c', '#479a4a', '#74b43a', '#3f8f58', '#8aba3c'];
  const FLOWERS = ['#f26d9b', '#ffffff', '#ffb52e', '#b678e0', '#ff7350', '#6f9bf0'];
  const behind = (x, y, go, max = 90, tilt = 0) => ({ x, y, dx: go, dy: 0, max, tilt });
  // More ways to hide. `sides` puts eggs on the ground behind an object, left and right, some further back than others.
  const sides = (r, x, max = 60, x2 = x) => [-1, -1, 1, 1].map(s => behind(s < 0 ? -x : x2, -r.range(8, 32), s, max, s * r.range(.05, .55)));
  // `peek` starts with the egg's middle at x, y and slides it out at an angle (0 is right, -90 is up).
  const peek = (x, y, a, dz, max = 70, tilt = 0, match) => ({ x, y, mid: true, dz, dx: Math.cos(a * Math.PI / 180), dy: Math.sin(a * Math.PI / 180), max, tilt, match });
  const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const upTo = (big, spot) => ({ ...spot, big }); // the largest egg that fits there
  const inside = (x, y, dz, max = 50, tilt = 0, match) => ({ x, y, dz, dx: 0, dy: -1, max, tilt, match });

  // Weeds growing at the foot of something, with or without an egg in them.
  function weedsAt(r, ...xs) {
    return xs.filter(() => r.chance(.6)).map(x => {
      const s1 = r.seed(), w = r.range(24, 34), tall = r.range(38, 54), cols = ['#3f8f3a', '#4fa33e', '#69b845', '#86cb55'];
      return { layer: { dz: .45, box: [x - 70, -75, x + 70, 10], draw(c) { const q = makeRng(s1); for (let i = 0; i < 15; i++) { const u = q.range(-w, w); blade(c, x + u, q.range(-2, 5), tall * q.range(.6, 1) * (1 - Math.abs(u) / w * .35), u * .45 + q.range(-9, 9), q.range(7, 10), q.pick(cols)); } } },
        spot: inside(x + r.range(-.4, .4) * w, 4, .42, 40, r.range(-.8, .8), ['#4fa33e', '#69b845', '#357f3c', 'blades']) };
    });
  }

  const kinds = {
    tree(r) {
      const col = r.pick(GREENS), bark = r.pick(['#96683f', '#8a6a50', '#a0784a']), hole = r.chance(.75);
      const s1 = r.seed(), s2 = r.seed(), s3 = r.seed();
      const front = [[-98, -262, 74, 52], [6, -240, 84, 50], [104, -268, 72, 52]].map(([x, y, w, h]) => [x + r.range(-16, 16), y + r.range(-14, 10), w * r.range(.84, 1.08), h * r.range(.88, 1.08)]);
      const low = [light(col, .06), light(col, .36), dark(col, .3), 'foliage'], top = [dark(col, .1), light(col, .24), dark(col, .34), 'foliage'], crown = [[-88, -312, 70, 50], [92, -318, 68, 48], [2, -352, 90, 52]];
      return {
        hw: 62, hd: 20, top: 440, shade: [150, 30], match: [bark, light(bark, .28), dark(bark, .4), 'grain'], tones: ['leaf', 'bark', 'moss'],
        layers: [
          { dz: 0, box: [-95, -300, 95, 14], draw(c) {
            const q = makeRng(s1);
            shape(c, bark, p => {
              p.moveTo(-72, 4); p.quadraticCurveTo(-34, -14, -33, -90); p.quadraticCurveTo(-34, -180, -74, -262);
              p.lineTo(-46, -270); p.quadraticCurveTo(-14, -210, -6, -200); p.quadraticCurveTo(14, -230, 30, -285);
              p.lineTo(66, -272); p.quadraticCurveTo(32, -180, 34, -90); p.quadraticCurveTo(38, -14, 78, 5);
              p.quadraticCurveTo(44, 0, 26, 10); p.quadraticCurveTo(4, -2, -16, 11); p.quadraticCurveTo(-40, -2, -72, 4); p.closePath();
            }, () => {
              c.fillStyle = dark(bark, .28); c.beginPath(); c.moveTo(14, 20); c.quadraticCurveTo(10, -90, 20, -200); c.lineTo(90, -290); c.lineTo(100, 20); c.fill();
              for (let i = 0; i < 22; i++) { const x = q.range(-34, 32), y = q.range(-200, -8); strokeLine(c, [[x, y], [x + q.range(-3, 3), y - q.range(12, 32)]], q.chance(.5) ? dark(bark, .4) : light(bark, .28), 2.6); }
            });
            if (hole) { oval(c, 0, -118, 29, 35, light(bark, .25), 3); oval(c, 0, -117, 21, 27, '#3c2a20'); }
          } },
          ...(hole ? [{ dz: .2, box: [-40, -116, 40, -74], draw(c) {
            shape(c, light(bark, .18), p => { p.moveTo(-30, -112); p.quadraticCurveTo(-16, -96, 0, -96); p.quadraticCurveTo(16, -96, 30, -112); p.quadraticCurveTo(28, -80, 0, -80); p.quadraticCurveTo(-28, -80, -30, -112); });
          } }] : []),
          { dz: .3, box: [-225, -485, 225, -190], draw(c) { const q = makeRng(s2); leafClump(c, q, -88, -312, 104, 84, dark(col, .1)); leafClump(c, q, 92, -318, 100, 80, dark(col, .12)); leafClump(c, q, 2, -352, 126, 86, col); } },
          { dz: .5, box: [-205, -340, 205, -170], draw(c) { const q = makeRng(s3); for (const f of front) leafClump(c, q, ...f, light(col, .06)); } },
        ],
        spots: [
          ...front.flatMap(f => times(3, () => peek(f[0] + r.range(-.5, .5) * f[2], f[1], r.range(-165, -15), .4, 90, r.range(-.6, .6), low))), // up out of the lower leaves
          ...times(2, () => { const f = r.pick(front); return peek(f[0] + r.range(-.4, .4) * f[2], f[1], r.range(60, 120), .4, 80, r.range(-.6, .6), low); }), // hanging below them
          ...crown.map(f => peek(f[0], f[1], f[0] < -9 ? r.range(-200, -95) : f[0] > 9 ? r.range(-85, 20) : r.range(-150, -30), .25, 120, r.range(-.6, .6), top)), // around the top of the tree
          ...(hole ? [upTo(1, inside(r.range(-4, 4), -78, .1, 34, r.range(-.3, .3)))] : []), ...sides(r, 44)],
      };
    },

    shed(r) {
      const weeds = weedsAt(r, -116, 112);
      const wall = r.pick(['#5f93ab', '#c4574a', '#dfae4e', '#7c9a6b']), roof = r.pick(['#6a5148', '#4d5d68']), bloom = r.pick(FLOWERS), s1 = r.seed(), s2 = r.seed();
      return {
        hw: 128, hd: 24, top: 305, shade: [150, 24], match: [wall, light(wall, .12), dark(wall, .35), 'planks'], tones: ['clay', 'sky', 'tulip'],
        layers: [
          { dz: 0, box: [-155, -310, 155, 6], draw(c) {
            const q = makeRng(s1);
            shape(c, wall, p => poly(p, [[-118, 0], [-118, -186], [0, -272], [118, -186], [118, 0]]), () => {
              for (let x = -118; x < 118; x += 24) { c.fillStyle = q.chance(.5) ? light(wall, .1) : dark(wall, .06); c.fillRect(x, -280, 24, 280); strokeLine(c, [[x, -280], [x, 0]], dark(wall, .35), 2.4); }
              c.fillStyle = 'rgba(25,40,50,.3)'; poly2(c, [[-140, -170], [0, -258], [140, -170], [140, -152], [0, -236], [-140, -152]]);
            });
            shape(c, roof, p => poly(p, [[-142, -184], [0, -302], [142, -184], [126, -168], [0, -268], [-126, -168]]), () => { c.fillStyle = light(roof, .22); poly2(c, [[-142, -184], [0, -302], [0, -292], [-136, -178]]); });
            shape(c, light(wall, .62), p => p.rect(-90, -150, 76, 148));
            shape(c, dark(wall, .15), p => p.rect(-82, -142, 60, 140), () => { strokeLine(c, [[-82, -8], [-22, -74]], light(wall, .62), 8); strokeLine(c, [[-82, -74], [-22, -74]], light(wall, .62), 8); });
            oval(c, -32, -62, 4.5, 4.5, '#ffd23f', 2);
            shape(c, '#fff8e6', p => p.rect(16, -152, 84, 74));
            shape(c, '#a8dbe8', p => p.rect(24, -144, 68, 58), () => { c.fillStyle = 'rgba(255,255,255,.55)'; poly2(c, [[30, -86], [62, -144], [76, -144], [44, -86]]); });
            strokeLine(c, [[58, -144], [58, -86]], '#fff8e6', 6);
          } },
          { dz: .2, box: [4, -112, 114, -46], draw(c) {
            const q = makeRng(s2);
            for (let i = 0; i < 26; i++) blade(c, q.range(18, 98), -68, q.range(12, 26), q.range(-9, 9), 7, q.pick(['#4b9a3e', '#6bb544', '#3b8442']));
            for (let i = 0; i < 7; i++) blossom(c, 20 + i * 12.5, -82 + q.range(-7, 7), 9, i % 2 ? bloom : '#ffffff');
            shape(c, '#b9784a', p => p.rect(10, -72, 96, 24), () => { c.fillStyle = '#d5965f'; c.fillRect(10, -72, 96, 7); });
          } },
          ...weeds.map(w => w.layer),
        ],
        spots: [inside(r.range(28, 52), -56, .1, 60, r.range(-.3, .3), ['#4b9a3e', bloom, '#3b8442', 'petals']), inside(r.range(62, 88), -56, .1, 60, r.range(-.3, .3), ['#4b9a3e', bloom, '#3b8442', 'petals']),
          ...sides(r, 104), ...[-1, 1].map(s => peek(s * r.range(30, 105), -214, -90 + s * 24, -.1, 110, s * r.range(.2, .6), [roof, light(roof, .25), dark(roof, .3), 'boards'])), ...weeds.map(w => w.spot)],
      };
    },

    swings(r) {
      const weeds = weedsAt(r, -170, 168);
      const frame = r.pick(['#e0503f', '#3f7fc4', '#f0a52c']), seat = r.pick(['#ffd23f', '#3fae8c', '#f26d9b']);
      const leg = (c, pts) => { strokeLine(c, pts, inkOf(frame), 17); strokeLine(c, pts, frame, 11); strokeLine(c, pts.map(([x, y]) => [x - 2.5, y]), light(frame, .4), 2.5); };
      const bucket = (c, x, back) => back
        ? shape(c, dark(seat, .32), p => { p.moveTo(x - 33, -92); p.quadraticCurveTo(x, -112, x + 33, -92); p.lineTo(x + 28, -56); p.lineTo(x - 28, -56); p.closePath(); })
        : shape(c, seat, p => { p.moveTo(x - 35, -88); p.quadraticCurveTo(x, -68, x + 35, -88); p.quadraticCurveTo(x + 30, -44, x, -44); p.quadraticCurveTo(x - 30, -44, x - 35, -88); }, () => oval(c, x - 15, -70, 7, 11, light(seat, .5), 0, .5));
      return {
        hw: 165, hd: 26, top: 292, shade: [165, 14], match: [seat, light(seat, .5), dark(seat, .22), 'plain'], tones: ['daffodil', 'sky', 'tulip'],
        layers: [
          { dz: 0, box: [-190, -300, 190, 8], draw(c) {
            leg(c, [[-120, -272], [-142, -24]]); leg(c, [[120, -272], [142, -24]]);
            for (const x of [-56, 56]) { strokeLine(c, [[x - 30, -270], [x - 32, -88]], '#5b6660', 3.5); strokeLine(c, [[x + 30, -270], [x + 32, -88]], '#5b6660', 3.5); bucket(c, x, true); }
          } },
          { dz: .2, box: [-190, -300, 190, 10], draw(c) { bucket(c, -56); bucket(c, 56); leg(c, [[-124, -274], [-174, 2]]); leg(c, [[124, -274], [174, 2]]); leg(c, [[-136, -276], [136, -276]]); } },
          ...weeds.map(w => w.layer),
        ],
        spots: [...[-56, 56].flatMap(x => times(2, () => inside(x + r.range(-15, 15), -50, .1, 50, r.range(-.5, .5)))), ...weeds.map(w => w.spot)],
      };
    },

    bush(r) {
      const col = r.pick(GREENS), w = r.range(.85, 1.2), bloom = r.chance(.5) ? r.pick(FLOWERS) : null, berry = !bloom && r.chance(.4), s1 = r.seed(), s2 = r.seed();
      return {
        hw: 88 * w, hd: 24, top: 130, shade: [96 * w, 22], match: bloom ? [col, bloom, dark(col, .3), 'petals'] : [col, light(col, .34), dark(col, .3), 'foliage'], tones: bloom ? ['leaf', 'tulip', 'daisy'] : ['leaf', 'moss'],
        layers: [
          { dz: 0, box: [-125 * w, -150, 125 * w, 12], draw(c) { const q = makeRng(s1); leafClump(c, q, 4, -74, 78 * w, 56, dark(col, .14)); } },
          { dz: .3, box: [-125 * w, -130, 125 * w, 14], draw(c) {
            const q = makeRng(s2);
            leafClump(c, q, -46 * w, -38, 52 * w, 44, col, .9); leafClump(c, q, 50 * w, -36, 50 * w, 42, dark(col, .05), .9); leafClump(c, q, 2, -32, 48 * w, 38, light(col, .05), .95);
            if (bloom) for (let i = 0; i < 17; i++) { const a = q() * TAU, k = Math.sqrt(q()); blossom(c, Math.cos(a) * k * 84 * w, -42 + Math.sin(a) * k * 30, q.range(7, 11), bloom, bloom === '#ffb52e' ? '#a85a1c' : '#ffd23f'); }
            if (berry) for (let i = 0; i < 20; i++) { const a = q() * TAU, k = Math.sqrt(q()); oval(c, Math.cos(a) * k * 84 * w, -42 + Math.sin(a) * k * 30, 4.5, 4.5, '#d8404a', 1.5); }
          } },
        ],
        spots: [...sides(r, 60 * w, 100), ...times(3, () => peek(r.range(-60, 60) * w, -36, r.range(-150, -30), .2, 90, r.range(-.6, .6))), // between the front and back leaves
          ...times(3, () => peek(r.range(-50, 50) * w, -70, r.range(-160, -20), -.1, 110, r.range(-.6, .6)))],
      };
    },

    pot(r) {
      const clay = r.pick(['#d77b4c', '#c96a46', '#4f93a8', '#e8c27a']), bloom = r.pick(FLOWERS), spiky = r.chance(.35), s1 = r.seed(), s2 = r.seed();
      return {
        hw: 46, hd: 15, top: 165, shade: [52, 14], match: [clay, light(clay, .35), dark(clay, .2), 'plain'], tones: ['clay', 'tulip', 'bark'],
        layers: [
          { dz: 0, box: [-80, -185, 80, -50], draw(c) {
            const q = makeRng(s1);
            oval(c, 0, -74, 38, 9, dark(clay, .5), 3);
            if (spiky) for (let i = 0; i < 17; i++) blade(c, q.range(-20, 20), -72, q.range(55, 100), q.range(-58, 58), 13, q.pick(['#4b9a3e', '#6bb544', '#3b8442']));
            else { leafClump(c, q, 0, -112, 50, 36, '#4f9f45'); for (let i = 0; i < 11; i++) { const a = q() * TAU, k = Math.sqrt(q()); blossom(c, Math.cos(a) * k * 44, -118 + Math.sin(a) * k * 30, q.range(9, 13), bloom, bloom === '#ffb52e' ? '#a85a1c' : '#ffd23f'); } }
          } },
          { dz: .3, box: [-60, -110, 60, 6], draw(c) {
            const q = makeRng(s2);
            for (let i = 0; i < 9; i++) blade(c, q.range(-32, 32), -66, q.range(14, 32), q.range(-15, 15), 8, q.pick(['#5aa845', '#7cc04e', '#3b8442']));
            shape(c, clay, p => { p.moveTo(-34, -62); p.lineTo(-25, 0); p.quadraticCurveTo(0, 8, 25, 0); p.lineTo(34, -62); p.closePath(); }, () => { c.fillStyle = dark(clay, .22); c.fillRect(10, -70, 40, 80); c.fillStyle = light(clay, .35); c.fillRect(-25, -60, 6, 50); });
            shape(c, light(clay, .1), p => { p.moveTo(-42, -76); p.quadraticCurveTo(0, -64, 42, -76); p.lineTo(40, -56); p.quadraticCurveTo(0, -44, -40, -56); p.closePath(); }, () => { c.fillStyle = dark(clay, .16); c.fillRect(16, -80, 40, 40); });
          } },
        ],
        spots: [...times(2, () => inside(r.range(-22, 22), -56, .1, 60, r.range(-.5, .5), spiky ? ['#4b9a3e', '#6bb544', '#3b8442', 'blades'] : ['#4f9f45', bloom, '#3b8442', 'petals'])), ...sides(r, 12),
          ...(spiky ? [] : times(2, () => peek(r.range(-20, 20), -112, r.range(-190, 10), -.1, 90, r.range(-.5, .5), ['#4f9f45', bloom, '#3b8442', 'petals'])))],
      };
    },

    flowerbed(r) {
      const cols = r.shuffle(FLOWERS).slice(0, 2), n = r.int(7, 9), w = n * 15, s1 = r.seed(), s2 = r.seed();
      const tulip = (c, q, x, y, h, col) => {
        const lean = q.range(-7, 7);
        strokeLine(c, [[x, y], [x + lean, y - h]], '#3f8a3c', 5);
        blade(c, x - 5, y, h * .75, -13, 10, '#4f9f45'); blade(c, x + 5, y, h * .65, 14, 10, '#6bb544');
        c.save(); c.translate(x + lean, y - h);
        shape(c, col, p => { p.moveTo(-13, -19); p.quadraticCurveTo(-5, -15, -6, -9); p.lineTo(0, -24); p.lineTo(6, -9); p.quadraticCurveTo(5, -15, 13, -19); p.quadraticCurveTo(18, 7, 0, 7); p.quadraticCurveTo(-18, 7, -13, -19); }, () => oval(c, 9, 0, 8, 15, dark(col, .2)), 2.4);
        c.restore();
      };
      return {
        hw: w + 14, hd: 24, top: 110, shade: [w + 12, 12], match: ['#4f9f45', cols[0], '#3b8442', 'petals'], tones: ['tulip', 'leaf', 'bark'],
        layers: [
          { dz: 0, box: [-w - 40, -125, w + 40, 8], draw(c) {
            const q = makeRng(s1);
            shape(c, '#7d5638', p => p.ellipse(0, -20, w + 10, 23, 0, 0, TAU));
            for (let i = 0; i < n; i++) tulip(c, q, (i - (n - 1) / 2) * 29, -28, q.range(44, 66), cols[i % 2]);
          } },
          { dz: .3, box: [-w - 40, -100, w + 40, 10], draw(c) {
            const q = makeRng(s2);
            for (let i = 0; i < n - 1; i++) if (q.chance(.72)) tulip(c, q, (i - (n - 2) / 2) * 29 + q.range(-5, 5), -6, q.range(24, 40), cols[(i + 1) % 2]);
            for (let x = -w - 6; x < w; x += 25) shape(c, mix('#cfc8b8', '#a9a498', q()), p => p.roundRect(x, -13 + q.range(-2, 2), 24, 17, 7), null, 2.6);
          } },
        ],
        spots: [...times(5, i => inside(w * (-.72 + i * .36 + r.range(-.14, .14)), 4, .1, 46, r.range(-.5, .5))), ...times(3, () => inside(w * r.range(-.8, .8), -24, -.1, 60, r.range(-.5, .5))), ...sides(r, w - 14)],
      };
    },

    barrow(r) {
      const tray = r.pick(['#3f9c6a', '#d8483f', '#3f7fc4']), s1 = r.seed();
      return {
        hw: 98, hd: 20, top: 110, shade: [90, 14], match: ['#80583a', '#a07550', '#5f4029', 'soil'], tones: ['bark', 'moss', 'clay'],
        layers: [
          { dz: 0, box: [-130, -125, 130, 6], draw(c) {
            const q = makeRng(s1);
            strokeLine(c, [[54, -58], [122, -76]], inkOf('#b07a46'), 13); strokeLine(c, [[54, -58], [122, -76]], '#b07a46', 7);
            strokeLine(c, [[44, -46], [56, -3]], inkOf('#8a938e'), 11); strokeLine(c, [[44, -46], [56, -3]], '#8a938e', 6);
            shape(c, dark(tray, .4), p => p.ellipse(0, -84, 78, 13, 0, 0, TAU));
            shape(c, '#80583a', p => { p.moveTo(-64, -80); p.quadraticCurveTo(-30, -118, 4, -108); p.quadraticCurveTo(46, -112, 64, -80); p.closePath(); }, () => { for (let i = 0; i < 30; i++) oval(c, q.range(-60, 60), q.range(-112, -78), 4, 3, q.chance(.5) ? '#a07550' : '#5f4029'); });
          } },
          { dz: .3, box: [-110, -105, 110, 6], draw(c) {
            const q = makeRng(s1 + 1);
            for (let i = 0; i < 12; i++) blade(c, q.range(-58, 58), -72, q.range(20, 34), q.range(-14, 14), 8, q.pick(['#5aa845', '#7cc04e', '#3b8442']));
            shape(c, tray, p => { p.moveTo(-80, -86); p.quadraticCurveTo(0, -66, 80, -86); p.lineTo(46, -32); p.quadraticCurveTo(0, -24, -40, -32); p.closePath(); }, () => { c.fillStyle = dark(tray, .22); c.fillRect(-90, -52, 180, 40); oval(c, -44, -66, 20, 5, light(tray, .5), 0, .3); });
            oval(c, -62, -22, 23, 23, '#3a3f3c', 3); oval(c, -62, -22, 11, 11, '#ffd23f', 3);
          } },
        ],
        spots: [...times(4, i => inside(-42 + i * 28 + r.range(-12, 12), -62, .1, 60, r.range(-.6, .6))), ...times(2, () => behind(-54, -r.range(8, 30), -1, 60, -r.range(.1, .5))), { x: r.range(-22, 24), y: -36, dx: 0, dy: 1, max: 34, tilt: r.range(-1, 1) }],
      };
    },

    sandbox(r) {
      const pail = r.pick(['#e0503f', '#3f7fc4', '#b678e0']), s1 = r.seed(), heaps = [r.range(-100, -48), r.range(-4, 32), r.range(14, 84)];
      const mound = (c, x, y, w, h) => shape(c, '#f3dc9c', p => { p.moveTo(x - w, y); p.quadraticCurveTo(x - w * .5, y - h * 1.5, x + w * .1, y - h); p.quadraticCurveTo(x + w * .7, y - h * .9, x + w, y); p.closePath(); }, () => oval(c, x + w * .5, y, w * .6, h * .7, '#dfbf74'), 2.4);
      return {
        hw: 138, hd: 48, top: 105, shade: [140, 12], match: ['#f0d690', '#d9b96c', '#fbeec2', 'soil'], tones: ['daffodil', 'daisy', 'sky'],
        layers: [
          { dz: 0, box: [-155, -125, 155, 8], draw(c) {
            const q = makeRng(s1), wood = '#c98d52';
            shape(c, wood, p => poly(p, [[-112, -86], [112, -86], [144, -12], [-144, -12]]));
            shape(c, '#f0d690', p => poly(p, [[-102, -78], [102, -78], [128, -16], [-128, -16]]), () => { for (let i = 0; i < 70; i++) oval(c, q.range(-125, 125), q.range(-78, -14), 2.2, 1.5, q.chance(.5) ? '#d9b96c' : '#fbeec2'); });
            const castle = [[-66, -62], [-66, -106], [-56, -106], [-56, -98], [-46, -98], [-46, -106], [-36, -106], [-36, -98], [-26, -98], [-26, -106], [-16, -106], [-16, -62]];
            shape(c, '#e9ca7f', p => poly(p, castle), () => { c.fillStyle = '#cfa95a'; c.fillRect(-32, -110, 30, 60); });
            strokeLine(c, [[-41, -106], [-41, -124]], '#5b4a36', 3); shape(c, pail, p => poly(p, [[-41, -124], [-18, -117], [-41, -110]]), null, 2);
          } },
          { dz: .1, box: [20, -80, 140, -30], draw(c) { mound(c, heaps[2], -42, 36, 22); } },
          { dz: .3, box: [-155, -90, 155, 10], draw(c) {
            mound(c, heaps[0], -12, 42, 24); mound(c, heaps[1], -12, 40, 20);
            shape(c, pail, p => poly(p, [[70, -58], [108, -58], [102, -16], [76, -16]]), () => { c.fillStyle = light(pail, .45); c.fillRect(76, -56, 6, 50); });
            shape(c, light(pail, .25), p => p.ellipse(89, -58, 21, 6, 0, 0, TAU));
            shape(c, '#d79c60', p => p.roundRect(-148, -16, 296, 22, 5), () => { c.fillStyle = '#eab77c'; c.fillRect(-150, -16, 300, 6); });
          } },
        ],
        spots: [inside(heaps[0] + r.range(-18, 14), -6, .2, 56, r.range(-.9, .9)), inside(heaps[1] + r.range(-16, 12), -6, .2, 56, r.range(-.9, .9)), inside(heaps[2] + r.range(-14, 10), -38, .05, 50, r.range(-.9, .9)), upTo(1, inside(89, -16, .2, 80, r.range(-.3, .3), [pail, light(pail, .45), dark(pail, .2), 'plain'])), ...sides(r, 106, 70)],
      };
    },

    can(r) {
      const col = r.pick(['#5b9fc0', '#e8b83a', '#6fb37e', '#9aa6a8']);
      return {
        hw: 52, hd: 14, top: 104, shade: [52, 11], match: [col, light(col, .5), dark(col, .2), 'plain'], tones: ['sky', 'stone', 'daffodil'],
        layers: [{ dz: 0, box: [-95, -115, 75, 6], draw(c) {
          c.beginPath(); c.ellipse(36, -48, 25, 31, 0, -1.9, 1.7); c.strokeStyle = inkOf(col); c.lineWidth = 13; c.stroke(); c.strokeStyle = dark(col, .1); c.lineWidth = 7; c.stroke();
          shape(c, col, p => poly(p, [[-30, -22], [-72, -78], [-64, -84], [-28, -48]]));
          shape(c, light(col, .25), p => poly(p, [[-84, -72], [-58, -94], [-54, -86], [-78, -66]]));
          shape(c, dark(col, .3), p => p.ellipse(0, -72, 34, 8, 0, 0, TAU));
        } }, { dz: .3, box: [-60, -90, 60, 6], draw(c) {
          shape(c, col, p => { p.moveTo(-34, -72); p.lineTo(-38, 0); p.quadraticCurveTo(0, 7, 38, 0); p.lineTo(34, -72); p.quadraticCurveTo(30, -64, 0, -64); p.quadraticCurveTo(-30, -64, -34, -72); p.closePath(); }, () => { c.fillStyle = dark(col, .2); c.fillRect(14, -80, 40, 90); c.fillStyle = light(col, .5); c.fillRect(-27, -66, 7, 52); strokeLine(c, [[-40, -18], [40, -18]], dark(col, .32), 3); });
        } }],
        spots: [upTo(1.2, inside(r.range(-9, 9), -48, .1, 50, r.range(-.5, .5))), ...sides(r, 8, 70, 14)],
      };
    },

    rabbit(r) { // a stone garden rabbit
      const col = r.pick(['#b9b8ae', '#cbbfa8', '#a8b0b0']), s1 = r.seed();
      return {
        hw: 42, hd: 14, top: 148, shade: [48, 12], match: [col, light(col, .3), dark(col, .2), 'stone'], tones: ['stone', 'moss', 'daisy'],
        layers: [{ dz: 0, box: [-60, -155, 60, 8], draw(c) {
          const q = makeRng(s1), g = dark(col, .2);
          for (const [x, a] of [[-13, -.14], [15, .2]]) { c.save(); c.translate(x, -92); c.rotate(a); shape(c, col, p => p.ellipse(0, -28, 10.5, 30, 0, 0, TAU), () => oval(c, 1, -26, 5, 22, dark(col, .24))); c.restore(); }
          shape(c, col, p => p.ellipse(2, -34, 37, 37, 0, 0, TAU), () => { oval(c, 22, -22, 28, 36, g); oval(c, -12, -46, 14, 15, light(col, .3)); });
          shape(c, col, p => p.ellipse(0, -82, 28, 25, 0, 0, TAU), () => { oval(c, 20, -72, 18, 24, g); oval(c, -10, -92, 10, 8, light(col, .35)); });
          oval(c, -10, -85, 3.2, 4.2, '#3a3f3c'); oval(c, 11, -85, 3.2, 4.2, '#3a3f3c');
          strokeLine(c, [[-4, -75], [0, -71], [4, -75]], '#3a3f3c', 2.6); strokeLine(c, [[0, -71], [0, -66]], '#3a3f3c', 2.6);
          shape(c, light(col, .12), p => p.ellipse(-18, -5, 18, 9, 0, 0, TAU)); shape(c, col, p => p.ellipse(20, -5, 18, 9, 0, 0, TAU));
          for (let i = 0; i < 12; i++) oval(c, q.range(-30, 34), q.range(-58, -18), 2.2, 1.7, i % 3 ? dark(col, .32) : '#7fa35a');
        } }],
        spots: [...sides(r, 11), peek(r.range(-4, 6), -92, -90, -.1, 60, r.range(-.3, .3))],
      };
    },

    birdbath(r) {
      const weeds = weedsAt(r, r.pick([-30, 30]));
      const col = r.pick(['#d3cdbd', '#bcc3bf', '#d9b99a']);
      return {
        hw: 52, hd: 15, top: 135, shade: [56, 13], match: [col, light(col, .3), dark(col, .2), 'stone'], tones: ['stone', 'sky', 'daisy'],
        layers: [
          { dz: 0, box: [-80, -140, 80, 8], draw(c) {
            shape(c, col, p => { p.moveTo(-16, -92); p.quadraticCurveTo(-7, -50, -22, -14); p.lineTo(22, -14); p.quadraticCurveTo(7, -50, 16, -92); p.closePath(); }, () => { c.fillStyle = dark(col, .22); c.fillRect(3, -100, 30, 100); });
            shape(c, col, p => p.roundRect(-36, -16, 72, 20, 7), () => { c.fillStyle = dark(col, .22); c.fillRect(12, -20, 40, 30); });
            shape(c, light(col, .25), p => p.ellipse(0, -112, 68, 17, 0, 0, TAU)); oval(c, 0, -110, 56, 11, '#79c5dc', 2.4); oval(c, -18, -113, 20, 3, '#d8f3f8');
          } },
          { dz: .3, box: [-80, -125, 80, -74], draw(c) { shape(c, col, p => { p.moveTo(-68, -112); p.bezierCurveTo(-60, -90, 60, -90, 68, -112); p.bezierCurveTo(60, -72, -60, -72, -68, -112); }, () => { c.fillStyle = dark(col, .2); c.fillRect(20, -120, 70, 50); }); } },
          ...weeds.map(w => w.layer),
        ],
        spots: [...times(3, i => inside(-34 + i * 34 + r.range(-12, 12), -82, .1, 46, r.range(-.6, .6))), ...sides(r, 11), ...weeds.map(w => w.spot)],
      };
    },

    doghouse(r) {
      const weeds = weedsAt(r, -78, 78);
      const wall = r.pick(['#d8604a', '#5b9fc0', '#e5b552']), roof = r.pick(['#5d4a42', '#48606c', '#80463c']);
      return {
        hw: 88, hd: 24, top: 158, shade: [98, 16], match: [wall, light(wall, .08), dark(wall, .24), 'boards'], tones: ['clay', 'bark', 'sky'],
        layers: [
          { dz: 0, box: [-110, -172, 110, 6], draw(c) {
            shape(c, wall, p => poly(p, [[-74, 0], [-74, -92], [0, -150], [74, -92], [74, 0]]), () => { for (let y = -20; y > -150; y -= 21) strokeLine(c, [[-80, y], [80, y]], dark(wall, .24), 2.6); c.fillStyle = 'rgba(25,40,50,.28)'; poly2(c, [[-90, -84], [0, -142], [90, -84], [90, -70], [0, -124], [-90, -70]]); });
            shape(c, roof, p => poly(p, [[-98, -84], [0, -166], [98, -84], [86, -70], [0, -138], [-86, -70]]), () => { c.fillStyle = light(roof, .25); poly2(c, [[-98, -84], [0, -166], [0, -157], [-93, -79]]); });
            shape(c, light(wall, .6), p => { p.moveTo(-42, 0); p.lineTo(-42, -50); p.arc(0, -50, 42, Math.PI, 0); p.lineTo(42, 0); p.closePath(); });
            shape(c, '#3a2a26', p => { p.moveTo(-33, 0); p.lineTo(-33, -50); p.arc(0, -50, 33, Math.PI, 0); p.lineTo(33, 0); p.closePath(); });
          } },
          { dz: .3, box: [-60, -40, 60, 10], draw(c) { shape(c, '#8fb7d8', p => { p.moveTo(-44, 3); p.quadraticCurveTo(-46, -24, -22, -20); p.quadraticCurveTo(0, -32, 20, -20); p.quadraticCurveTo(48, -26, 44, 3); p.closePath(); }, () => { for (let x = -40; x < 50; x += 16) strokeLine(c, [[x, -40], [x - 6, 10]], '#fff8e6', 5); }); } },
          ...weeds.map(w => w.layer),
        ],
        spots: [...times(2, i => inside(i ? r.range(3, 20) : r.range(-20, -3), 0, .1, 44, r.range(-.7, .7), ['#8fb7d8', '#fff8e6', '#fff8e6', 'blanket'])), ...sides(r, 60),
          ...[-1, 1].map(s => peek(s * r.range(24, 74), -104, -90 + s * 26, -.1, 90, s * r.range(.2, .6), [roof, light(roof, .25), dark(roof, .3), 'boards'])), ...weeds.map(w => w.spot)],
      };
    },

    logs(r) {
      const bark = r.pick(['#8f6444', '#a07448', '#7e6450']), s1 = r.seed();
      const log = (c, q, x, y, s) => shape(c, bark, p => p.ellipse(x, y, s, s, 0, 0, TAU), () => { oval(c, x, y, s - 5, s - 5, '#e9c48c'); for (let k = s - 10; k > 2; k -= 6) { c.beginPath(); c.ellipse(x + q.range(-1, 1), y, k, k * .95, 0, 0, TAU); c.strokeStyle = '#c4935a'; c.lineWidth = 2; c.stroke(); } });
      return {
        hw: 92, hd: 20, top: 118, shade: [96, 14], match: [bark, '#e9c48c', '#c4935a', 'rings'], tones: ['bark', 'daffodil', 'moss'],
        layers: [
          { dz: 0, box: [-100, -130, 100, 8], draw(c) { const q = makeRng(s1); log(c, q, -25, -70, 25); log(c, q, 26, -70, 25); log(c, q, 2, -104, 20); } },
          { dz: .3, box: [-105, -60, 105, 10], draw(c) { const q = makeRng(s1 + 1); for (const x of [-69, -23, 23, 69]) log(c, q, x, -23, 24); for (let i = 0; i < 9; i++) blade(c, q.range(-88, 88), 3, q.range(14, 28), q.range(-8, 8), 7, '#5aa845'); } },
        ],
        spots: [inside(-64, -16, .1, 50, -.7), inside(64, -16, .1, 50, .7), ...sides(r, 70, 70), peek(-30, -72, r.range(-130, -95), -.1, 90, -.3), peek(32, -72, r.range(-85, -50), -.1, 90, .3), peek(r.range(-6, 10), -104, -90, -.1, 60, r.range(-.5, .5))],
      };
    },

    rocks(r) {
      const col = r.pick(['#a3a89f', '#b5a995', '#8f9da3']), s1 = r.seed();
      const rock = (c, q, x, y, w, h) => shape(c, col, p => { p.moveTo(x - w, y); p.quadraticCurveTo(x - w * 1.02, y - h * .7, x - w * .45, y - h * q.range(.9, 1)); p.quadraticCurveTo(x + w * .1, y - h * 1.12, x + w * .6, y - h * q.range(.75, .9)); p.quadraticCurveTo(x + w * 1.06, y - h * .5, x + w, y); p.quadraticCurveTo(x, y + 9, x - w, y); }, () => { oval(c, x + w * .4, y, w * .8, h * .65, dark(col, .22)); oval(c, x - w * .4, y - h * .8, w * .4, h * .2, light(col, .4), 0, -.3); for (let i = 0; i < 7; i++) oval(c, x + q.range(-w, w), y - q.range(0, h), 3, 2, '#7fa35a'); });
      return {
        hw: 78, hd: 18, top: 72, shade: [84, 12], match: [col, light(col, .4), dark(col, .22), 'stone'], tones: ['stone', 'moss'],
        layers: [
          { dz: 0, box: [-100, -90, 100, 10], draw(c) { const q = makeRng(s1); rock(c, q, 20, -8, 46, 66); } },
          { dz: .3, box: [-100, -60, 100, 14], draw(c) { const q = makeRng(s1 + 1); rock(c, q, -38, 0, 40, 42); rock(c, q, 54, 2, 28, 26); } },
        ],
        spots: [...times(2, () => behind(-44, -r.range(8, 28), -1, 70, -r.range(.2, .6))), behind(50, -r.range(8, 28), 1, 70, r.range(.2, .6)), inside(-38 + r.range(-18, 12), -4, .1, 50, r.range(-.6, .2)), inside(54 + r.range(-8, 8), -2, .1, 44, r.range(-.2, .6)), inside(r.range(2, 42), -22, -.1, 70, r.range(-.5, .5))],
      };
    },

    ball(r) {
      const [a, b] = r.pick([['#e0503f', '#3f7fc4'], ['#f26d9b', '#ffb52e'], ['#3fae8c', '#b678e0']]), turn = r() * TAU;
      return {
        hw: 38, hd: 12, top: 76, shade: [40, 10], match: ['#ffffff', a, b, 'wedges'], tones: ['daisy', 'tulip', 'sky'],
        layers: [{ dz: 0, box: [-45, -82, 45, 6], draw(c) {
          shape(c, '#ffffff', p => p.ellipse(0, -36, 37, 37, 0, 0, TAU), () => {
            c.save(); c.translate(-6, -43); c.rotate(turn);
            for (let i = 0; i < 6; i++) { if (i % 2) continue; c.fillStyle = [a, b, '#ffd23f'][i / 2]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 70, i * TAU / 6, (i + 1) * TAU / 6); c.fill(); }
            c.restore(); oval(c, -6, -43, 6, 6, '#fff'); c.strokeStyle = 'rgba(25,40,50,.22)'; c.lineWidth = 15; c.beginPath(); c.arc(-7, -43, 44, -.4, 2.2); c.stroke(); oval(c, -18, -56, 8, 5, 'rgba(255,255,255,.8)', 0, -.6);
          });
        } }],
        spots: [...sides(r, 6)],
      };
    },

    grass(r) {
      const tall = r.range(46, 68), w = r.range(30, 46), flower = r.chance(.4) ? r.pick(FLOWERS) : null, s1 = r.seed(), s2 = r.seed();
      const tuft = (c, q, n, k) => { for (let i = 0; i < n; i++) { const x = q.range(-w, w), h = tall * k * q.range(.6, 1) * (1 - Math.abs(x) / w * .35); blade(c, x, q.range(-3, 3), h, x * .45 + q.range(-9, 9), q.range(7, 10), q.pick(['#3f8f3a', '#4fa33e', '#69b845', '#86cb55', '#357f3c'])); } };
      return {
        hw: w, hd: 10, top: tall, shade: [w + 4, 8], match: ['#4fa33e', '#69b845', '#357f3c', 'blades'], tones: ['leaf', 'moss', 'daisy'],
        layers: [
          { dz: 0, box: [-100, -90, 100, 8], draw(c) { tuft(c, makeRng(s1), 13, 1.1); } },
          { dz: .3, box: [-100, -95, 100, 8], draw(c) { const q = makeRng(s2); tuft(c, q, 12, .8); if (flower) for (let i = 0; i < 3; i++) { const x = (i - 1) * w * .6 + q.range(-5, 5), h = tall * q.range(.85, 1.15); strokeLine(c, [[x, 0], [x * 1.3, -h]], '#3f8f3a', 3); blossom(c, x * 1.3, -h, 9, flower); } } },
        ],
        spots: [...times(2, () => inside(r.range(-.55, .55) * w, 2, .1, 34, r.range(-.9, .9)))],
      };
    },
  };

  kinds.lump = r => { // round things under the snow that are not eggs
    const s1 = r.seed(), w = r.range(24, 31), h = r.range(36, 48), col = r.pick(['#a3a89f', '#b5a995', '#96683f']);
    return { hw: w + 4, hd: 10, top: h, shade: [w + 4, 8], tones: ['stone'], match: [col, light(col), dark(col), 'stone'], spots: [], layers: [{ dz: 0, box: [-50, -60, 50, 12], draw(c) {
      const q = makeRng(s1);
      shape(c, col, p => { p.moveTo(-w, 0); p.bezierCurveTo(-w * 1.1, -h * q.range(.9, 1.25), w * q.range(.3, 1), -h * 1.3, w, 0); p.quadraticCurveTo(0, 8, -w, 0); }, () => oval(c, w * .5, -4, w * .7, h * .6, dark(col, .25)));
    } }] };
  };

  function poly2(c, pts) { c.beginPath(); poly(c, pts); c.fill(); }

  SCENES.backyard = {
    name: 'backyard', avoid: ['leaf', 'moss'], small: ['grass'],
    kinds,
    // Egg colors taken from the yard: [base, mark, mark]
    eggs: {
      leaf: [['#7dbd4c', '#468f38', '#c9e58a'], ['#4f9f45', '#a5d468', '#2f6f38']],
      moss: [['#9db35c', '#6a8440', '#dbe3a0'], ['#5f9a68', '#b9d9a0', '#3b7048']],
      bark: [['#b98a5a', '#7d5638', '#ecc890'], ['#8f6444', '#d9a870', '#5f4029']],
      clay: [['#dd8a5a', '#a9502f', '#f8cf9f'], ['#c96a46', '#f3b183', '#7f3a28']],
      tulip: [['#f58fb0', '#d23f74', '#ffe3ec'], ['#c295e6', '#7f4bb0', '#f2e2fb']],
      daisy: [['#fff6dc', '#ffb52e', '#7dbd4c'], ['#ffffff', '#f26d9b', '#8fc8e8']],
      daffodil: [['#ffd764', '#f08f2a', '#fff6c8'], ['#f3dc9c', '#c99a4a', '#fffbe8']],
      sky: [['#8fcbe6', '#3f83b8', '#eefaff'], ['#5b9fc0', '#c9ecf7', '#2f6586']],
      stone: [['#bcbfb4', '#7f877f', '#e9e9df'], ['#9aa7a8', '#d5dddb', '#5f6d70']],
    },
    fenceBase: (W, H) => W > H ? H * .375 : H * .3,
    size: (y, W, H) => { const f = SCENES.backyard.fenceBase(W, H); return .74 + .5 * (y - f) / (H - f); },

    // Which objects this round uses. `from` and `to` say how far down the lawn (0 = fence, 1 = front).
    plan(r, W, H, weather) {
      const wide = W > H, area = W * H / 1e6, list = [];
      const add = (kind, from, to, more) => list.push({ kind, from, to, ...more });
      const big = r.shuffle(['shed', 'swings']);
      add('tree', .02, .1, { edge: true });
      add(big[0], .05, .13); if (wide) add(big[1], .05, .14);
      const mid = r.shuffle(['doghouse', 'sandbox', 'flowerbed', 'barrow', 'birdbath', 'logs', 'flowerbed', 'bush']);
      const low = r.shuffle(['pot', 'pot', 'can', 'rabbit', 'ball', 'rocks', 'pot', 'bush']);
      for (const k of mid.slice(0, wide ? 6 : 5)) add(k, .26, .85);
      for (const k of low.slice(0, wide ? 6 : 5)) add(k, .3, .96);
      for (let i = 0; i < (wide ? 4 : 2); i++) add('bush', .01, .07);
      for (let i = 0; i < Math.round(11 * area); i++) add('grass', .12, .98);
      if (weather === 'snow') for (let i = 0; i < 8; i++) add('lump', .1, .95);
      return list;
    },

    paintSky(c, r, W, H, weather) {
      const f = this.fenceBase(W, H);
      const g = c.createLinearGradient(0, 0, 0, f); const tint = { sun: ['#5fbbe8', '#c9ecf2', '#fdf3cf'], rain: ['#6f93a8', '#a9c0c9', '#c6d4d6'], storm: ['#3d5068', '#71869a', '#93a3ad'], snow: ['#b9cbdc', '#dbe6ef', '#eef4f9'] }[weather];
      g.addColorStop(0, tint[0]); g.addColorStop(.75, tint[1]); g.addColorStop(1, tint[2]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    },
    cloud(c, r) { const n = r.int(3, 5); c.fillStyle = '#d5ebf4'; const puffs = []; for (let i = 0; i < n; i++) { const m = i - (n - 1) / 2, k = 1 - Math.abs(m) / n * 1.35; puffs.push([m * 40, 22 - 30 * k, r.range(44, 52) * k]); }; for (const [x, y, s] of puffs) { c.beginPath(); c.arc(x, y + 7, s, 0, TAU); c.fill(); } c.fillStyle = '#ffffff'; for (const [x, y, s] of puffs) { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); } },

    // Rain leaves puddles: a few overlapping ovals each.
    puddles(r, W, H, amount) {
      const f = this.fenceBase(W, H), out = [];
      for (let i = 0; i < Math.round(9 * amount * W * H / 1.3e6) + 1; i++) { const y = f + (H - f) * r.range(.1, .95), s = this.size(y, W, H), rx = r.range(70, 125) * s; out.push({ x: r.range(.05, .95) * W, y, rx, ry: rx * .24, lobes: [0, 1, 2].map(() => [r.range(-.55, .55), r.range(-.4, .4), r.range(.5, .8)]) }); }
      return out;
    },
    paintPuddle(c, p, rim = 'rgba(40,80,40,.5)', water = '#7fa9bd', shine = '#a9ccd9') {
      const blob = (grow, dy) => { c.beginPath(); for (const [dx, oy, k] of [[0, 0, .85], ...p.lobes]) { c.moveTo(p.x + dx * p.rx + p.rx * k * grow, p.y); c.ellipse(p.x + dx * p.rx, p.y + oy * p.ry + dy, p.rx * k * grow, p.ry * k * grow, 0, 0, TAU); } };
      blob(1.1, 0); c.fillStyle = rim; c.fill('nonzero');
      blob(1, 2); c.fillStyle = water; c.fill('nonzero');
      c.save(); blob(1, 2); c.clip(); oval(c, p.x - p.rx * .2, p.y - p.ry * .35, p.rx, p.ry * .6, shine); oval(c, p.x - p.rx * .35, p.y - p.ry * .3, p.rx * .35, p.ry * .14, '#e3f3f7'); c.restore();
    },
    paintDrifts(c, r, W, H, depth, tall = 150) { // after the ground has been whitened
      const f = this.fenceBase(W, H), u = f - tall;
      c.beginPath(); c.moveTo(-10, u); for (let x = -10; x < W + 40; x += 34) c.quadraticCurveTo(x + 17, u - 18 - r.range(8, 16), x + 34, u - 6); c.lineTo(W + 40, u + 2); for (let x = W + 40; x > -40; x -= 34) c.quadraticCurveTo(x - 17, u + 2 + r.range(4, 14), x - 34, u - 2); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#b9c9da'; c.lineWidth = 2; c.stroke();
      c.fillStyle = `rgba(255,255,255,${depth ? .9 : .62})`; c.fillRect(0, f - 20, W, H - f + 20);
      for (let i = 0; i < (depth ? 38 : 26); i++) { const y = f + 12 + (H - f) * r(), s = this.size(y, W, H), w = r.range(90, 230) * s, x = r() * W; oval(c, x, y + 5, w, 13 * s, '#cfd8e2'); oval(c, x - 4, y, w * 1.02, 13 * s, '#ffffff'); }
    },

    paintGround(c, r, W, H) {
      const f = this.fenceBase(W, H), top = f - 168;
      // Trees and a neighbor's roof beyond the fence
      const far = (base, col, lo, hi) => { let x = -60; while (x < W + 60) { const s = r.range(lo, hi); leafClump(c, r, x, base - s * .2, s, s * .8, col); x += s * 1.25; } };
      far(top + 26, '#9fcfa0', 50, 84);
      const hx = W * r.pick([.3, .5, .68]), wall = r.pick(['#f3d9b5', '#f1e7d2', '#cfdfe2']), roof = r.pick(['#c4604c', '#7b8794']);
      shape(c, wall, p => poly(p, [[hx - 86, top + 60], [hx - 86, top - 24], [hx + 86, top - 24], [hx + 86, top + 60]]));
      shape(c, roof, p => poly(p, [[hx - 108, top - 20], [hx - 66, top - 84], [hx + 66, top - 84], [hx + 108, top - 20]]), () => { for (let y = top - 70; y < top; y += 15) strokeLine(c, [[hx - 110, y], [hx + 110, y]], dark(roof, .2), 2.5); });
      far(top + 52, '#6fb56c', 34, 60);
      // Fence
      const wood = r.pick(['#dda565', '#f4ecd9', '#c98f5e', '#a9c0bd']), pw = 34, cap = r.chance(.5);
      for (const y of [top + 42, top + 122]) shape(c, dark(wood, .2), p => p.rect(-10, y, W + 20, 15));
      for (let x = -10, i = 0; x < W + pw; x += pw, i++) {
        const t = top + r.range(-3, 3), col = mix(wood, r.chance(.5) ? '#fffbe0' : '#6b4a2c', r.range(0, .11));
        shape(c, col, p => cap ? poly(p, [[x, f + 4], [x, t + 16], [x + pw / 2 - 1, t], [x + pw - 2.5, t + 16], [x + pw - 2.5, f + 4]]) : p.roundRect(x, t, pw - 2.5, f - t + 4, [12, 12, 0, 0]), () => {
          c.fillStyle = light(col, .3); c.fillRect(x, t, 6, 200);
          const g = c.createLinearGradient(0, f - 60, 0, f); g.addColorStop(0, 'rgba(40,70,40,0)'); g.addColorStop(1, 'rgba(40,70,40,.35)'); c.fillStyle = g; c.fillRect(x, f - 60, pw, 64);
          for (let k = 0; k < 3; k++) { const gx = x + r.range(9, 27), gy = t + r.range(25, 130); strokeLine(c, [[gx, gy], [gx + r.range(-1, 1), gy + r.range(10, 30)]], dark(col, .16), 2); }
          for (const y of [top + 49, top + 129]) oval(c, x + pw / 2 - 1, y, 2.3, 2.3, dark(col, .5));
        }, 2.6);
      }
      // Lawn with mowing stripes
      const g = c.createLinearGradient(0, f, 0, H); g.addColorStop(0, '#79bf4a'); g.addColorStop(.35, '#8fd052'); g.addColorStop(1, '#6cb743');
      c.fillStyle = g; c.fillRect(0, f, W, H - f);
      const vx = W * r.range(.3, .7), n = 13;
      c.fillStyle = 'rgba(35,105,45,.13)';
      for (let i = -n; i < n; i += 2) { const a = W / 9; poly2(c, [[vx + i * a * .55, f], [vx + (i + 1) * a * .55, f], [vx + (i + 1) * a * 1.5, H], [vx + i * a * 1.5, H]]); }
      const sh = c.createLinearGradient(0, f, 0, f + 46); sh.addColorStop(0, 'rgba(20,70,45,.45)'); sh.addColorStop(1, 'rgba(20,70,45,0)'); c.fillStyle = sh; c.fillRect(0, f, W, 46);
      for (let x = 0; x < W; x += 7) blade(c, x, f + r.range(2, 8), r.range(9, 24), r.range(-5, 5), 6, r.pick(['#4b9a3e', '#62ae42', '#7cc04e']));
      // Stepping stones
      const sx = W * r.range(.25, .75), ex = W * r.range(.3, .7), bend = W * r.range(-.16, .16), count = Math.round((H - f) / 74);
      for (let i = 0; i < count; i++) {
        const t = 1 - i / count, y = f + (H - f) * (.05 + .97 * t ** 1.25), s = this.size(y, W, H), x = ex + (sx - ex) * t + Math.sin(t * 3.1) * bend, rot = r.range(-.08, .08), w = r.range(44, 54) * s, h = r.range(15, 19) * s, col = mix('#d8d2c0', '#b3b0a2', r());
        oval(c, x, y + 5 * s, w, h, 'rgba(25,75,35,.4)', 0, rot); shape(c, col, p => p.ellipse(x, y, w, h, rot, 0, TAU), () => oval(c, x - w * .2, y - h * .4, w * .7, h * .5, light(col, .35)));
      }
      // Blades, clover and daisies
      const many = Math.round(W * (H - f) / 760);
      for (let i = 0; i < many; i++) { const y = f + 14 + (H - f) * r(), s = this.size(y, W, H); blade(c, r() * W, y, r.range(7, 15) * s, r.range(-5, 5), 4.5 * s, r.pick(['#5cab41', '#a5dd63', '#4f9f3f', '#98d65a'])); }
      for (let k = 0; k < 9; k++) { const cx = r() * W, cy = f + 50 + (H - f - 60) * r(), col = r.pick(['#ffffff', '#ffffff', '#ffe066']); for (let i = 0; i < 6; i++) { const y = cy + r.range(-24, 24), s = this.size(y, W, H); blossom(c, cx + r.range(-60, 60), y, 5.2 * s, col, col === '#ffffff' ? '#ffc933' : '#e89a20'); } }
    },
  };
})();
