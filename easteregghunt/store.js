// The department store at Easter: a shop front window, departments full of things to buy, and far too many signs.
// It works like the living room; see the top of backyard.js for what each object returns.
'use strict';

(() => {
  const PASTEL = ['#f58fb0', '#8fcbe6', '#ffd764', '#a8d98a', '#c295e6', '#ffb07c'], BOLD = ['#e0503f', '#3f9ad8', '#ffb52e', '#b678e0', '#3fae8c', '#f26d9b'];
  const CLOTH = ['#ee9aa8', '#7fb7c9', '#f2c14e', '#a5bd86', '#b98acb', '#e98a5f', '#7f93cc', '#fff3d8'];
  const WOOD = '#d9b184', PALE = '#fff8ec', INK = '#33304a', GOLD = '#e9b93f', STEEL = '#c3ced3', CHOC = '#7a4a2c';
  const behind = (x, y, go, max = 90, tilt = 0) => ({ x, y, dx: go, dy: 0, max, tilt });
  const sides = (r, x, max = 60, x2 = x) => [-1, -1, 1, 1].map(s => behind(s < 0 ? -x : x2, -r.range(8, 32), s, max, s * r.range(.05, .55)));
  const peek = (x, y, a, dz, max = 70, tilt = 0, match) => ({ x, y, mid: true, dz, dx: Math.cos(a * Math.PI / 180), dy: Math.sin(a * Math.PI / 180), max, tilt, match });
  const over = (r, x, y, max = 70, match) => peek(x, y, r.range(-115, -65), -.1, max, r.range(-.5, .5), match);
  const inside = (x, y, dz, max = 50, tilt = 0, match) => ({ x, y, dz, dx: 0, dy: -1, max, tilt, match });
  const beside = (x, y, dz, go, max = 60, tilt = 0, match) => ({ x, y, dz, dx: go, dy: 0, max, tilt, match });
  const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const upTo = (big, spot) => ({ ...spot, big });
  const fill = (c, pts, col) => { c.fillStyle = col; c.beginPath(); poly(c, pts); c.fill(); };
  const box = (c, col, x, y, w, h, rad = 4, shade, line) => shape(c, col, p => p.roundRect(x, y, w, h, rad), shade, line);
  const say = (c, text, x, y, size, col, room = 999, edge) => { c.font = `800 ${size}px Grandstander, "Trebuchet MS", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (edge) { c.lineJoin = 'round'; c.lineWidth = size * .28; c.strokeStyle = edge; c.strokeText(text, x, y + size * .08, room); } c.fillStyle = col; c.fillText(text, x, y + size * .08, room); };

  // ---- Parts that several things share ----
  function rabbit(c, x, y, s, col, inner = light(col, .45), face = true) { // a sitting rabbit, seen from the front
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const k of [-1, 1]) shape(c, col, p => p.ellipse(k * 11, -84, 8, 25, k * .16, 0, TAU), () => oval(c, k * 11, -82, 4, 18, inner, 0, k * .16));
    shape(c, col, p => p.ellipse(0, -23, 25, 25, 0, 0, TAU), () => { oval(c, 0, -18, 15, 17, inner); oval(c, 20, -20, 9, 28, dark(col, .14)); });
    shape(c, col, p => p.ellipse(0, -55, 22, 18, 0, 0, TAU), () => oval(c, 17, -50, 9, 17, dark(col, .14)));
    for (const k of [-1, 1]) shape(c, col, p => p.ellipse(k * 15, -4, 12, 7, 0, 0, TAU));
    if (face) { for (const k of [-1, 1]) oval(c, k * 8, -58, 2.6, 3.4, INK); oval(c, 0, -51, 3.4, 2.6, '#f26d9b'); c.beginPath(); c.arc(-3, -47.5, 3, .1, Math.PI * .95); c.moveTo(6, -47.2); c.arc(3, -47.5, 3, .1, Math.PI * .95); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); }
    c.restore();
  }
  function star(c, x, y, s, col, line = 2.8, n = 12, deep = .78) { shape(c, col, p => poly(p, times(n * 2, i => { const a = i / (n * 2) * TAU, k = i % 2 ? s * deep : s; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; })), null, line); }
  function goods(c, q, x0, x1, y, high) { // things for sale standing side by side on a shelf
    for (let x = x0; x < x1 - 9;) {
      const w = Math.min(x1 - x, q.range(20, 32)), h = high * q.range(.62, 1), col = q.pick(BOLD.concat(PASTEL)), m = x + w / 2, k = q.int(0, 4);
      if (k === 0 && w > 19) { shape(c, col, p => p.ellipse(m, y - w * .46, w * .46, w * .46, 0, 0, TAU), () => { c.fillStyle = light(col, .6); c.fillRect(x, y - w * .56, w, w * .2); }, 2.2); }
      else if (k === 1 && w > 19) rabbit(c, m, y, w / 52, q.pick(['#fff8ec', '#e9c9a0', '#f8c0d0', '#c9cfd6']));
      else { box(c, col, x + .5, y - h, w - 1, h, 2.5, () => { c.fillStyle = light(col, .55); if (k === 2) star(c, m, y - h * .55, w * .34, '#fff6d8', 0, 5, .5); else if (k === 3) oval(c, m, y - h * .55, w * .3, w * .3, light(col, .6)); else c.fillRect(x, y - h * .7, w, h * .3); c.fillStyle = 'rgba(30,25,50,.13)'; c.fillRect(x + w * .74, y - h, w, h); }, 2.2); }
      x += w + 1;
    }
  }
  const flute = (c, q, x, y, h, col) => { // one tulip
    strokeLine(c, [[x, y], [x + q.range(-3, 3), y - h]], '#3b8442', 3.6); shape(c, col, p => { const t = y - h; p.moveTo(x - 9, t - 14); p.lineTo(x - 4, t - 8); p.lineTo(x, t - 17); p.lineTo(x + 4, t - 8); p.lineTo(x + 9, t - 14); p.quadraticCurveTo(x + 12, t + 6, x, t + 7); p.quadraticCurveTo(x - 12, t + 6, x - 9, t - 14); }, () => oval(c, x + 6, y - h, 5, 12, dark(col, .16)), 2.3);
  };
  const straw = (c, q, x0, x1, y, n, cols = ['#8fcf6a', '#b4e08a', '#6fb552']) => { for (let i = 0; i < n; i++) { const x = q.range(x0, x1); strokeLine(c, [[x, y + q.range(-2, 5)], [x + q.range(-9, 9), y - q.range(4, 12)], [x + q.range(-16, 16), y - q.range(0, 10)]], q.pick(cols), 2.6); } };
  function garment(c, q, x, y, w, h, col, kind) { // hanging from a rail at y
    strokeLine(c, [[x, y], [x, y + 8]], '#7c8890', 2.4);
    shape(c, col, p => { p.moveTo(x - 5, y + 8); p.lineTo(x - w * .5, y + 16); if (kind) { p.lineTo(x - w * .34, y + h * .42); p.quadraticCurveTo(x - w * .5, y + h * .8, x - w * .62, y + h); } else { p.lineTo(x - w * .5, y + h); } p.quadraticCurveTo(x, y + h + 6, x + w * (kind ? .62 : .5), y + h); if (kind) { p.quadraticCurveTo(x + w * .5, y + h * .8, x + w * .34, y + h * .42); } p.lineTo(x + w * .5, y + 16); p.lineTo(x + 5, y + 8); p.quadraticCurveTo(x, y + 14, x - 5, y + 8); }, () => {
      const m = q.int(0, 2), mark = light(col, .5); if (m === 0) for (let yy = y + 22; yy < y + h; yy += 13) { c.fillStyle = mark; c.fillRect(x - w, yy, w * 2, 5); } if (m === 1) for (let i = 0; i < 16; i++) oval(c, x - w * .6 + (i % 4) * w * .36 + (i >> 2) % 2 * 6, y + 24 + (i >> 2) * h * .22, 2.6, 2.6, mark);
      for (const k of [-.2, .2]) strokeLine(c, [[x + w * k, y + h * .5], [x + w * k * 1.6, y + h]], dark(col, .2), 2.2); c.fillStyle = 'rgba(40,30,60,.12)'; c.fillRect(x + w * .24, y, w, h + 10);
    }, 2.5);
  }

  const kinds = {
    shelves(r) { // a tall toy shelf, with gaps where things have been sold
      const col = r.pick(PASTEL), s1 = r.seed(), rows = [-16, -92, -168].map(y => ({ y, a: r.range(-46, 14), gap: r.range(40, 52) })), name = r.pick(['TOYS', 'GAMES', 'GIFTS']);
      return {
        hw: 108, hd: 24, top: 272, shade: [114, 14], noFlip: true, match: ['#3f9ad8', '#ffd23f', '#e0503f', 'stars'], tones: ['sky', 'lilac', 'coral'],
        layers: [
          { dz: 0, box: [-112, -292, 112, 6], draw(c) { box(c, col, -104, -244, 208, 244, 5); c.fillStyle = mix(col, INK, .52); c.fillRect(-94, -236, 188, 224); c.fillStyle = mix(col, INK, .68); for (const s of rows) c.fillRect(-94, s.y - 68, 188, 12); } },
          { dz: .3, box: [-116, -296, 116, 6], draw(c) {
            const q = makeRng(s1);
            for (const s of rows) { goods(c, q, -92, s.a, s.y, 56); goods(c, q, s.a + s.gap, 92, s.y, 56); box(c, PALE, -98, s.y, 196, 10, 2, () => { for (let x = -84; x < 90; x += 34) { c.fillStyle = '#ffe066'; c.fillRect(x, s.y + 1, 18, 8); } }); }
            for (const x of [-104, 92]) box(c, col, x, -242, 12, 242, 2, () => { c.fillStyle = light(col, .5); c.fillRect(x, -244, 4, 250); });
            box(c, mix(col, INK, .5), -110, -288, 220, 46, 10, () => { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-110, -288, 220, 14); }); say(c, name, 0, -265, 32, '#fffdf2', 190);
          } },
        ],
        spots: [...rows.flatMap(s => [-1, 1].map(k => upTo(1.2, beside(k < 0 ? s.a - 24 : s.a + s.gap + 24, s.y, .1, -k, 64, r.range(-.2, .2))))), ...times(2, () => upTo(1, peek(r.range(-80, 80), -284, -90, -.1, 60, r.range(-.5, .5)))), ...sides(r, 86)],
      };
    },

    checkout(r) {
      const col = r.pick(PASTEL), s1 = r.seed(), match = [col, light(col, .5), dark(col, .22), 'planks'];
      return {
        hw: 136, hd: 26, top: 158, shade: [146, 18], noFlip: true, match, tones: ['rose', 'butter', 'lilac'],
        layers: [
          { dz: 0, box: [-146, -172, 146, 0], draw(c) { box(c, dark(col, .3), -128, -86, 256, 84, 3); box(c, '#5b6670', 40, -118, 10, 30, 2); } },
          { dz: .2, box: [-146, -172, 146, 0], draw(c) { // on the counter: till, bags and a stand of sweets
            box(c, '#5b6670', 8, -106, 74, 22, 4, () => { c.fillStyle = '#7c8890'; c.fillRect(8, -106, 80, 6); }); shape(c, '#39405a', p => poly(p, [[14, -150], [72, -156], [76, -116], [18, -110]]), () => fill(c, [[20, -144], [67, -149], [70, -121], [24, -116]], '#8fe0d0')); say(c, '$', 45, -133, 20, '#23524a');
            const q = makeRng(s1); for (const [x, k] of [[-100, '#fff8ec'], [-66, q.pick(PASTEL)]]) { shape(c, k, p => poly(p, [[x - 17, -84], [x - 19, -126], [x + 17, -126], [x + 15, -84]]), () => { c.fillStyle = 'rgba(40,30,60,.12)'; c.fillRect(x + 5, -130, 20, 50); blossom(c, x - 2, -104, 9, '#f58fb0'); }, 2.6); c.beginPath(); c.arc(x - 1, -126, 8, Math.PI, 0); c.strokeStyle = '#8a7a6a'; c.lineWidth = 2.4; c.stroke(); }
          } },
          { dz: .3, box: [-146, -96, 146, 8], draw(c) {
            box(c, col, -130, -80, 260, 80, 4, () => { c.fillStyle = light(col, .55); for (let x = -130; x < 130; x += 40) c.fillRect(x, -80, 20, 80); c.fillStyle = 'rgba(40,30,60,.16)'; c.fillRect(-130, -80, 260, 9); c.fillStyle = dark(col, .35); c.fillRect(-130, -11, 260, 12); });
            box(c, PALE, -140, -92, 280, 14, 5); box(c, '#ffffff', -46, -62, 92, 36, 6); say(c, 'PAY HERE', 0, -44, 18, '#c03f68', 84);
          } },
        ],
        spots: [...times(5, i => upTo(1.2, inside(-112 + i * 54 + r.range(-12, 12), -86, .1, 60, r.range(-.4, .4)))), ...sides(r, 106), behind(118, -r.range(10, 30), 1, 60, .3)],
      };
    },

    rack(r) { // clothes on a rail, with a shelf under them
      const cols = r.shuffle(CLOTH), s1 = r.seed(), n = 7, hem = times(n, () => r.range(112, 134)), kind = times(n, () => r.chance(.5)), at = i => -84 + i * 28, m = i => [cols[i % 8], light(cols[i % 8], .5), dark(cols[i % 8], .2), 'boards'];
      return {
        hw: 116, hd: 24, top: 196, shade: [122, 15], match: m(3), tones: ['rose', 'lilac', 'coral'],
        layers: [
          { dz: 0, box: [-126, -206, 126, 6], draw(c) { const q = makeRng(s1); for (let i = 0; i < 6; i++) garment(c, q, -70 + i * 28, -184, 32, q.range(96, 116), mix(cols[(i + 4) % 8], INK, .3), false); box(c, '#98a5ab', -108, -20, 216, 9, 3); } },
          { dz: .3, box: [-126, -206, 126, 10], draw(c) {
            const q = makeRng(s1 + 1); for (let i = 0; i < n; i++) garment(c, q, at(i), -186, 36, hem[i], cols[i % 8], kind[i]);
            for (const pts of [[[-110, -4], [-110, -190], [110, -190], [110, -4]], [[-110, -10], [110, -10]]]) { strokeLine(c, pts, inkOf(STEEL), 10); strokeLine(c, pts, STEEL, 5.5); }
            for (const x of [-110, 110]) oval(c, x, -2, 8, 8, '#4a5158', 2.4);
          } },
        ],
        spots: [...times(n - 1, i => ({ x: at(i) + 14 + r.range(-8, 8), y: -44, dz: .1, dx: 0, dy: 1, max: 30, tilt: r.range(-.3, .3), match: m(i) })), ...[-1, 1].map(k => peek(k * 92, -r.range(70, 130), k < 0 ? 180 : 0, .1, 30, k * r.range(0, .4), m(k < 0 ? 0 : 6))), ...times(2, () => peek(r.range(-70, 70), -166, -90, .1, 40, r.range(-.4, .4))), ...sides(r, 92)],
      };
    },

    mannequin(r) { // in an Easter bonnet, with a basket on one arm
      const dress = r.pick(CLOTH), hat = r.pick(['#f6dfa8', '#fff3d8', '#f8c0d0']), skin = '#f3dccb', s1 = r.seed(), match = [dress, light(dress, .65), dark(dress, .32), 'petals'];
      return {
        hw: 66, hd: 16, top: 262, shade: [62, 12], match, tones: ['rose', 'cream', 'coral'],
        layers: [
          { dz: 0, box: [-76, -272, 92, 6], draw(c) {
            oval(c, 0, -3, 40, 8, '#98a5ab', 3); strokeLine(c, [[0, -4], [0, -90]], inkOf(STEEL), 10); strokeLine(c, [[0, -4], [0, -90]], STEEL, 5);
            for (const k of [-1, 1]) strokeLine(c, [[k * 10, -74], [k * 11, -22]], inkOf(skin), 15); for (const k of [-1, 1]) { strokeLine(c, [[k * 10, -74], [k * 11, -22]], skin, 10); oval(c, k * 13, -16, 12, 6, '#f26d9b', 2.4); }
            oval(c, 54, -118, 30, 7, '#8a5a2c', 2.6); // the far rim of the basket
          } },
          { dz: .15, box: [-76, -272, 92, 6], draw(c) {
            strokeLine(c, [[-24, -186], [-40, -148], [-30, -112]], inkOf(skin), 14); strokeLine(c, [[-24, -186], [-40, -148], [-30, -112]], skin, 9);
            shape(c, dress, p => { p.moveTo(-26, -196); p.quadraticCurveTo(0, -186, 26, -196); p.lineTo(18, -140); p.quadraticCurveTo(40, -90, 46, -48); p.quadraticCurveTo(0, -36, -46, -48); p.quadraticCurveTo(-40, -90, -18, -140); p.closePath(); }, () => { const q = makeRng(s1); for (let i = 0; i < 18; i++) blossom(c, q.range(-44, 44), q.range(-180, -46), 6, light(dress, .65), dark(dress, .1)); c.fillStyle = 'rgba(40,30,60,.13)'; c.fillRect(14, -200, 50, 160); c.fillStyle = dark(dress, .3); c.fillRect(-30, -146, 60, 9); });
            strokeLine(c, [[0, -196], [0, -206]], inkOf(skin), 17); strokeLine(c, [[0, -194], [0, -208]], skin, 12); shape(c, skin, p => p.ellipse(0, -224, 18, 21, 0, 0, TAU), () => oval(c, 13, -218, 8, 22, dark(skin, .12)));
            shape(c, hat, p => p.ellipse(0, -236, 44, 11, 0, 0, TAU)); shape(c, hat, p => { p.moveTo(-22, -238); p.bezierCurveTo(-24, -270, 24, -270, 22, -238); p.quadraticCurveTo(0, -231, -22, -238); }, () => { c.fillStyle = '#f26d9b'; c.fillRect(-30, -248, 60, 9); }); for (const [x, f] of [[-16, '#ffffff'], [-4, '#ffd23f'], [8, '#c295e6']]) blossom(c, x, -243, 7, f, '#ffb52e');
          } },
          { dz: .3, box: [-30, -170, 96, 0], draw(c) {
            const q = makeRng(s1); strokeLine(c, [[24, -186], [44, -158], [54, -148]], inkOf(skin), 14); strokeLine(c, [[24, -186], [44, -158], [54, -148]], skin, 9);
            c.beginPath(); c.ellipse(54, -116, 28, 36, 0, Math.PI, 0); c.strokeStyle = inkOf(WOOD); c.lineWidth = 7; c.stroke(); c.strokeStyle = WOOD; c.lineWidth = 3.5; c.stroke();
            straw(c, q, 30, 78, -116, 20); shape(c, WOOD, p => { p.moveTo(23, -117); p.quadraticCurveTo(54, -108, 85, -117); p.lineTo(77, -88); p.quadraticCurveTo(54, -82, 31, -88); p.closePath(); }, () => { for (let j = 0; j < 4; j++) for (let x = 20 + j % 2 * 7; x < 90; x += 14) { c.fillStyle = dark(WOOD, .22); c.fillRect(x, -115 + j * 8, 7, 7); } });
          } },
        ],
        spots: [...times(4, () => upTo(.84, inside(r.range(42, 66), -90, .2, 46, r.range(-.5, .5), [WOOD, light(WOOD, .3), dark(WOOD, .3), 'weave']))), ...sides(r, 14, 60), ...times(2, i => upTo(1.2, { x: r.range(-22, 22), y: -40, dz: .1, dx: 0, dy: 1, max: 34, tilt: r.range(-.4, .4) }))],
      };
    },

    perfume(r) { // a glass case of perfume, with more on top
      const col = r.pick(['#f8c0d0', '#c9dff0', '#e0d0f0']), s1 = r.seed(), a = r.range(-44, 4), b = r.range(-44, 4), match = [col, '#ffffff', dark(col, .38), 'stars'];
      const bottles = (c, q, x0, x1, y) => { for (let x = x0 + 9; x < x1 - 6; x += q.range(20, 25)) { const k = q.pick(PASTEL), h = q.range(18, 28), w = q.range(8, 10); box(c, GOLD, x - 4, y - h - 11, 8, 11, 2, null, 2); if (q.chance(.5)) box(c, k, x - w, y - h, w * 2, h, 3, () => { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - w + 3, y - h, 4, h); }, 2.2); else shape(c, k, p => p.ellipse(x, y - h * .48, w, h * .5, 0, 0, TAU), () => oval(c, x - 3, y - h * .6, 2.6, 5, 'rgba(255,255,255,.7)'), 2.2); } };
      return {
        hw: 88, hd: 20, top: 154, shade: [94, 13], match, tones: ['rose', 'lilac', 'cream'],
        layers: [
          { dz: 0, box: [-94, -170, 94, 4], draw(c) { box(c, PALE, -84, -118, 168, 118, 4); c.fillStyle = mix(col, INK, .42); c.fillRect(-76, -110, 152, 96); } },
          { dz: .3, box: [-96, -170, 96, 6], draw(c) {
            const q = makeRng(s1); bottles(c, q, -76, a, -66); bottles(c, q, a + 46, 76, -66); bottles(c, q, -76, b, -16); bottles(c, q, b + 46, 76, -16);
            box(c, '#eef6fa', -78, -66, 156, 6, 1, null, 2); box(c, PALE, -86, -16, 172, 16, 3, () => { c.fillStyle = GOLD; c.fillRect(-90, -13, 180, 3); }); for (const x of [-86, 76]) box(c, PALE, x, -116, 10, 112, 2); box(c, PALE, -92, -122, 184, 11, 4);
            for (const x of [-52, 20]) fill(c, [[x, -18], [x + 26, -110], [x + 36, -110], [x + 10, -18]], 'rgba(255,255,255,.22)'); bottles(c, q, -80, -16, -122); bottles(c, q, 34, 82, -122);
          } },
        ],
        spots: [...[[a, -66], [b, -16]].flatMap(([x, y]) => [-1, 1].map(k => upTo(.84, beside(k < 0 ? x - 20 : x + 66, y, .1, -k, 60, r.range(-.2, .2))))), ...times(2, () => upTo(1, inside(r.range(-66, -30), -120, -.1, 50, r.range(-.4, .4)))), ...times(2, () => upTo(1, inside(r.range(44, 68), -120, -.1, 50, r.range(-.4, .4)))), ...sides(r, 62)],
      };
    },

    chocolate(r) { // chocolate rabbits on a tiered table
      const cloth = r.pick(PASTEL), s1 = r.seed(), tiers = [[-34, 90], [-82, 62], [-128, 34]], match = [CHOC, '#a8703f', '#4d2c19', 'plain'];
      const sweet = (c, q, x, y) => { const k = q.int(0, 2); rabbit(c, x, y, k ? .46 : .4, k === 2 ? GOLD : CHOC, k === 2 ? '#ffe9a0' : '#9a6238', k !== 1); if (k === 2) { strokeLine(c, [[x - 7, y - 19], [x + 7, y - 19]], '#e0503f', 4); oval(c, x, y - 17, 3, 3.4, '#fff3b0', 1.4); } };
      return {
        hw: 104, hd: 24, top: 176, shade: [108, 16], match, tones: ['cocoa', 'butter', 'rose'],
        layers: [
          { dz: 0, box: [-110, -184, 110, 6], draw(c) { const [y, w] = tiers[2]; box(c, PALE, -w, y, w * 2, 50, 3); c.fillStyle = 'rgba(70,50,90,.14)'; c.fillRect(-w, y + 9, w * 2, 34); box(c, '#ffffff', -w - 5, y - 4, w * 2 + 10, 9, 3); } },
          { dz: .1, box: [-110, -184, 110, 6], draw(c) { const q = makeRng(s1); for (const x of [-20, 18]) sweet(c, q, x, -130); const [y, w] = tiers[1]; box(c, PALE, -w, y, w * 2, 50, 3); c.fillStyle = 'rgba(70,50,90,.14)'; c.fillRect(-w, y + 9, w * 2, 34); box(c, '#ffffff', -w - 5, y - 4, w * 2 + 10, 9, 3); } },
          { dz: .2, box: [-110, -140, 110, 6], draw(c) { const q = makeRng(s1 + 1); for (const x of [-46, 0, 46]) sweet(c, q, x + q.range(-5, 5), -84); shape(c, cloth, p => { p.moveTo(-96, -36); p.lineTo(96, -36); p.lineTo(102, 0); for (let i = 5; i >= -6; i--) p.quadraticCurveTo(i * 17 + 8.5, 9, i * 17, 0); p.closePath(); }, () => { for (let x = -100; x < 110; x += 17) strokeLine(c, [[x * .94, -34], [x, 6]], dark(cloth, .18), 3); c.fillStyle = light(cloth, .5); c.fillRect(-110, -12, 220, 5); }); box(c, '#ffffff', -100, -40, 200, 9, 3); } },
          { dz: .3, box: [-110, -90, 110, 6], draw(c) { const q = makeRng(s1 + 2); for (const x of [-76, -26, 26, 76]) sweet(c, q, x + q.range(-6, 6), -40); } },
        ],
        spots: [...times(4, i => upTo(1, peek([-76, -26, 26, 76][i] + r.range(-5, 5), -62, r.range(-140, -40), .25, 50, r.range(-.5, .5)))), ...times(3, i => upTo(1, peek(-46 + i * 46, -106, r.range(-140, -40), .15, 46, r.range(-.5, .5)))), ...times(2, i => upTo(.84, peek(i ? 18 : -20, -150, r.range(-130, -50), .05, 46, r.range(-.5, .5)))), ...sides(r, 76)],
      };
    },

    cart(r) { // a shopping cart with shopping in it
      const col = r.pick(['#e0503f', '#3f9ad8', '#3fae8c', '#f26d9b']), s1 = r.seed(), match = [col, light(col, .45), dark(col, .25), 'mesh'];
      return {
        hw: 80, hd: 20, top: 138, shade: [78, 14], match, tones: ['sky', 'mint', 'coral'],
        layers: [
          { dz: 0, box: [-82, -160, 96, 4], draw(c) { const q = makeRng(s1); shape(c, dark(col, .42), p => poly(p, [[-66, -112], [60, -120], [54, -70], [-58, -66]])); goods(c, q, -58, -16, -74, 66); box(c, q.pick(PASTEL), 22, -134, 30, 60, 3, () => { c.fillStyle = '#fffdf2'; c.fillRect(22, -114, 30, 12); }); } },
          { dz: .3, box: [-84, -150, 104, 10], draw(c) {
            const wire = pts => { strokeLine(c, pts, inkOf(STEEL), 8.5); strokeLine(c, pts, STEEL, 4.5); };
            wire([[56, -84], [66, -34], [-48, -28], [-54, -8]]); wire([[66, -34], [60, -8]]); wire([[-46, -52], [-48, -28]]);
            shape(c, col, p => poly(p, [[-70, -108], [62, -116], [56, -66], [-60, -50]]), () => { for (let x = -66; x < 64; x += 13) strokeLine(c, [[x, -120], [x * .9 + 2, -46]], light(col, .45), 3); for (const y of [-92, -76]) strokeLine(c, [[-74, y + 4], [66, y - 5]], light(col, .45), 3); });
            strokeLine(c, [[-72, -108], [64, -116]], inkOf(col), 9); strokeLine(c, [[-72, -108], [64, -116]], light(col, .3), 5); wire([[62, -114], [84, -134]]); strokeLine(c, [[72, -136], [96, -134]], inkOf(col), 12); strokeLine(c, [[72, -136], [96, -134]], col, 7);
            for (const x of [-54, 60]) { oval(c, x, -3, 9, 9, '#4a5158', 2.6); oval(c, x, -3, 3, 3, STEEL); }
          } },
        ],
        spots: [...times(4, () => upTo(1.2, inside(r.range(-46, 40), -72, .1, 70, r.range(-.6, .6)))), ...times(3, () => upTo(.84, beside(r.range(-20, 20), -30, -.1, r.pick([-1, 1]), 40, r.range(-.3, .3)))), ...times(2, () => ({ x: r.range(-36, 40), y: -r.range(0, 8), dx: 0, dy: -1, max: 40, tilt: r.range(-.6, .6) }))],
      };
    },

    baskets(r) { // a stack of hand baskets
      const col = r.pick(['#e0503f', '#3f9ad8', '#3fae8c', '#f26d9b', '#ffb52e']), match = [col, light(col, .45), dark(col, .25), 'mesh'];
      return {
        hw: 62, hd: 18, top: 92, shade: [64, 12], match, tones: ['sky', 'mint', 'coral', 'butter'],
        layers: [
          { dz: 0, box: [-66, -116, 66, 4], draw(c) { c.beginPath(); c.ellipse(0, -72, 46, 36, 0, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); shape(c, dark(col, .42), p => p.roundRect(-54, -82, 108, 26, 8)); } },
          { dz: .3, box: [-66, -84, 66, 8], draw(c) { for (const [y, w] of [[0, 46], [-16, 49], [-32, 52]]) shape(c, col, p => poly(p, [[-w - 6, y - 42], [w + 6, y - 42], [w - 3, y], [-w + 3, y]]), () => { for (let x = -60; x < 64; x += 14) for (let j = 0; j < 2; j++) { c.fillStyle = dark(col, .32); c.fillRect(x, y - 30 + j * 12, 8, 7); } }); box(c, light(col, .25), -62, -80, 124, 9, 4); } },
        ],
        spots: [...times(4, i => inside(-27 + i * 18 + r.range(-6, 6), -48, .1, 56, r.range(-.6, .6))), ...sides(r, 36), ...times(2, () => over(r, r.range(-30, 30), -50, 70))],
      };
    },

    easterbasket(r) { // full of paper grass
      const bow = r.pick(BOLD), s1 = r.seed(), match = [WOOD, light(WOOD, .4), dark(WOOD, .35), 'weave'], grass = ['#8fcf6a', '#6fb552', '#b4e08a', 'blades'];
      return {
        hw: 62, hd: 18, top: 120, shade: [60, 12], match, tones: ['butter', 'mint', 'cream', 'cocoa'],
        layers: [
          { dz: 0, box: [-66, -150, 66, 4], draw(c) { for (const [w, col] of [[11, inkOf(WOOD)], [6, WOOD]]) { c.beginPath(); c.ellipse(0, -62, 48, 74, 0, Math.PI, 0); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } oval(c, 0, -60, 54, 12, dark(WOOD, .4), 3); straw(c, makeRng(s1), -46, 46, -62, 46); } },
          { dz: .3, box: [-70, -96, 70, 8], draw(c) {
            const q = makeRng(s1 + 1); straw(c, q, -50, 50, -56, 52);
            shape(c, WOOD, p => { p.moveTo(-56, -58); p.quadraticCurveTo(0, -42, 56, -58); p.lineTo(42, -2); p.quadraticCurveTo(0, 8, -42, -2); p.closePath(); }, () => { for (let j = 0; j < 7; j++) for (let x = -62 + j % 2 * 11; x < 62; x += 22) box(c, j % 2 ? light(WOOD, .3) : dark(WOOD, .18), x, -58 + j * 9, 12, 9, 2, null, 0); });
            strokeLine(c, [[-56, -57], [-28, -50], [0, -48], [28, -50], [56, -57]], inkOf(WOOD), 10); strokeLine(c, [[-56, -57], [-28, -50], [0, -48], [28, -50], [56, -57]], light(WOOD, .25), 5.5);
            shape(c, bow, p => { p.moveTo(0, -50); p.bezierCurveTo(-12, -72, -36, -66, -30, -48); p.bezierCurveTo(-28, -36, -10, -38, 0, -50); p.bezierCurveTo(12, -72, 36, -66, 30, -48); p.bezierCurveTo(28, -36, 10, -38, 0, -50); }, null, 2.6); oval(c, 0, -50, 6, 6, light(bow, .3), 2.4);
          } },
        ],
        spots: [...times(5, i => inside(-34 + i * 17 + r.range(-6, 6), -50, .1, 60, r.range(-.7, .7), i % 2 ? grass : undefined)), ...sides(r, 30)],
      };
    },

    plush(r) { // a big toy rabbit
      const col = r.pick(['#fff8ec', '#e9c9a0', '#f8c0d0', '#c9cfd6', '#d8c4ec']), bow = r.pick(BOLD), s = r.range(1.35, 1.6), match = [col, dark(col, .14), dark(col, .32), 'petals'];
      return {
        hw: 27 * s, hd: 17, top: 104 * s, shade: [29 * s, 12], match, tones: ['cream', 'rose', 'lilac', 'cocoa'],
        layers: [
          { dz: 0, box: [-50, -182, 50, 6], draw(c) { rabbit(c, 0, 0, s, col); shape(c, bow, p => { p.moveTo(0, -38 * s); p.lineTo(-17, -38 * s - 11); p.lineTo(-17, -38 * s + 11); p.closePath(); p.moveTo(0, -38 * s); p.lineTo(17, -38 * s - 11); p.lineTo(17, -38 * s + 11); p.closePath(); }, null, 2.6); } },
          { dz: .3, box: [-60, -70, 60, 8], draw(c) { for (const k of [-1, 1]) { shape(c, col, p => p.ellipse(k * 21 * s, -24 * s, 8 * s, 15 * s, k * .9, 0, TAU), null, 2.8); shape(c, col, p => p.ellipse(k * 15 * s, -4 * s, 12 * s, 7.4 * s, 0, 0, TAU), () => oval(c, k * 15 * s, -4 * s, 7 * s, 4 * s, light(col, .4)), 2.8); } } },
        ],
        spots: [...times(2, () => upTo(1, inside(r.range(-8, 8), -2, .1, 24, r.range(-.5, .5)))), ...sides(r, 10 * s), ...[-1, 1].map(k => peek(k * 12 * s, -62 * s, k < 0 ? r.range(185, 220) : r.range(-40, -5), -.1, 60, k * .4)), ...[-1, 1].map(k => peek(k * 16 * s, -30 * s, k < 0 ? 180 : 0, -.1, 60, k * .5))],
      };
    },

    gifts(r) { // wrapped parcels, stacked
      const cols = r.shuffle(PASTEL), tie = r.pick(['#ffffff', '#e0503f', '#3f7fc4']), at = [[-34, 0, 44, 54], [44, 2, 36, 44], [2, -54, 36, 38]], match = [cols[0], tie, dark(cols[0], .2), 'ribbon'];
      const parcel = (c, x, y, w, h, col, mark) => { box(c, col, x - w, y - h, w * 2, h, 3, () => { for (let i = 0; i < 18; i++) oval(c, x - w + 7 + (i % 6) * w * .36, y - h + 9 + (i / 6 | 0) * h * .32, 2.8, 2.8, light(col, .6)); c.fillStyle = mark; c.fillRect(x - 6, y - h, 12, h); c.fillRect(x - w, y - h * .6, w * 2, 9); c.fillStyle = 'rgba(40,30,60,.13)'; c.fillRect(x + w * .55, y - h, w, h); }); for (const k of [-1, 1]) shape(c, mark, p => { p.moveTo(x, y - h); p.bezierCurveTo(x + k * 8, y - h - 24, x + k * 32, y - h - 19, x, y - h); }, null, 2.4); oval(c, x, y - h, 5, 4, mark, 2.2); };
      return {
        hw: 84, hd: 20, top: 116, shade: [88, 13], match, tones: ['rose', 'sky', 'butter', 'mint', 'lilac', 'coral'],
        layers: [
          { dz: 0, box: [-88, -124, 88, 4], draw(c) { const [x, y, w, h] = at[2]; parcel(c, x, y, w, h, cols[2], tie); } },
          { dz: .3, box: [-88, -84, 88, 8], draw(c) { parcel(c, ...at[1], cols[1], light(cols[3], .2)); parcel(c, ...at[0], cols[0], tie); } },
        ],
        spots: [...times(2, () => inside(r.range(-58, -32), -44, .1, 60, r.range(-.5, .5))), ...times(2, () => inside(r.range(42, 62), -36, .1, 60, r.range(-.5, .5))), ...times(3, () => over(r, r.range(-20, 24), -76, 70, [cols[2], tie, dark(cols[2], .2), 'ribbon'])), ...sides(r, 56)],
      };
    },

    bags(r) { // paper shopping bags with tissue sticking out
      const cols = r.shuffle(PASTEL), n = r.int(2, 3), at = times(n, i => [(i - (n - 1) / 2) * 62 + r.range(-4, 4), i % 2 ? 2 : -3, r.range(64, 80)]), s1 = r.seed(), m = i => [cols[i], '#ffffff', dark(cols[i], .2), 'blanket'];
      const tissue = (c, q, x, y, col, n) => { for (let i = 0; i < n; i++) { const u = x - 20 + i * 40 / (n - 1); shape(c, mix(col, '#ffffff', q.range(.4, .75)), p => poly(p, [[u - 11, y + 8], [u - 6 + q.range(-5, 5), y - q.range(12, 22)], [u + 5, y - q.range(3, 9)], [u + 12, y + 8]]), null, 2); } };
      return {
        hw: n * 33, hd: 16, top: 96, shade: [n * 34, 12], match: m(0), tones: ['rose', 'sky', 'butter', 'mint', 'lilac', 'coral'],
        layers: [
          { dz: 0, box: [-108, -116, 108, 4], draw(c) { const q = makeRng(s1); at.forEach(([x, y, h], i) => { c.beginPath(); c.ellipse(x, y - h, 12, 20, 0, Math.PI, 0); c.strokeStyle = '#8a7a6a'; c.lineWidth = 3; c.stroke(); box(c, dark(cols[i], .36), x - 27, y - h, 54, 20, 1); tissue(c, q, x, y - h, cols[(i + 2) % 6], 4); }); } },
          { dz: .3, box: [-108, -96, 108, 8], draw(c) { const q = makeRng(s1 + 1); at.forEach(([x, y, h], i) => { tissue(c, q, x, y - h, cols[(i + 2) % 6], 5); shape(c, cols[i], p => poly(p, [[x - 28, y - h], [x + 28, y - h], [x + 26, y], [x - 26, y]]), () => { c.fillStyle = 'rgba(40,30,60,.12)'; c.fillRect(x + 12, y - h, 30, h); c.fillStyle = light(cols[i], .6); if (i % 2) for (let k = -3; k < 4; k++) c.fillRect(x + k * 14 - 3, y - h, 6, h); else { oval(c, x - 2, y - h * .46, 15, 15, '#fffdf2'); blossom(c, x - 2, y - h * .46, 12, cols[(i + 3) % 6], '#fff3b0'); } }); }); } },
        ],
        spots: [...at.flatMap(([x, y, h], i) => times(2, () => upTo(1, inside(x + r.range(-8, 8), y - h + 26, .1, 60, r.range(-.5, .5), m(i))))), ...sides(r, n * 31 - 24)],
      };
    },

    sweaters(r) { // folded in piles on a table
      const cols = r.shuffle(CLOTH), s1 = r.seed(), piles = [[-66, 4], [-2, 3], [62, 5]].map(([x, n]) => [x + r.range(-5, 5), r.int(3, 5)]), m = i => [cols[i], light(cols[i], .45), dark(cols[i], .2), 'boards'];
      return {
        hw: 110, hd: 24, top: 136, shade: [112, 15], match: m(1), tones: ['rose', 'butter', 'lilac', 'coral'],
        layers: [
          { dz: 0, box: [-114, -150, 114, 4], draw(c) { for (const x of [-88, 82]) box(c, dark(WOOD, .35), x, -56, 9, 50, 2); } },
          { dz: .3, box: [-114, -150, 114, 8], draw(c) {
            const q = makeRng(s1); box(c, WOOD, -108, -66, 216, 13, 4, () => { c.fillStyle = light(WOOD, .4); c.fillRect(-108, -66, 216, 4); }); for (const x of [-104, 92]) box(c, WOOD, x, -54, 12, 54, 2); box(c, light(WOOD, .1), -98, -22, 196, 8, 2);
            piles.forEach(([x, n], i) => { for (let j = 0; j < n; j++) { const col = cols[(i + (j % 2) * 3) % 8], y = -67 - j * 14; shape(c, col, p => { p.roundRect(x - 27 + q.range(-2, 2), y - 14, 54, 14, 6); }, () => { c.fillStyle = light(col, .4); c.fillRect(x - 30, y - 11, 60, 3); c.fillStyle = 'rgba(40,30,60,.13)'; c.fillRect(x + 12, y - 16, 20, 18); }, 2.3); } });
            goods(c, q, -84, -24, -23, 24);
          } },
        ],
        spots: [...piles.flatMap(([x, n], i) => times(2, () => upTo(1.2, peek(x + r.range(-10, 10), -74 - n * 7, r.range(-150, -30), .1, 80, r.range(-.4, .4), m(i))))), ...times(2, () => upTo(.7, beside(r.range(-50, -40), -23, .1, 1, 70, r.range(-.2, .2)))), ...times(2, () => upTo(1, inside(r.range(0, 70), -18, .1, 10, r.range(-.3, .3)))), ...sides(r, 84)],
      };
    },

    gumball(r) { // a gumball machine
      const col = r.pick(['#e0503f', '#3f9ad8', '#f26d9b']), s1 = r.seed(), match = [BOLD[0], BOLD[1], BOLD[2], 'gumballs'];
      return {
        hw: 42, hd: 15, top: 172, shade: [44, 11], match, tones: ['butter', 'coral', 'sky'],
        layers: [{ dz: 0, box: [-50, -184, 50, 8], draw(c) {
          const q = makeRng(s1); oval(c, 0, -3, 34, 8, dark(col, .2), 3); box(c, dark(col, .1), -8, -58, 16, 56, 2); shape(c, col, p => poly(p, [[-24, -92], [24, -92], [32, -52], [-32, -52]]), () => { c.fillStyle = dark(col, .2); c.fillRect(10, -94, 30, 50); }); oval(c, 0, -74, 10, 10, STEEL, 2.4); strokeLine(c, [[-6, -74], [6, -74]], INK, 3); box(c, '#39405a', -9, -62, 18, 10, 2, null, 2);
          shape(c, '#e6f4f8', p => p.ellipse(0, -130, 39, 39, 0, 0, TAU), () => { for (let y = -96, j = 0; y > -152; y -= 10, j++) for (let x = -42 + j % 2 * 6; x < 44; x += 12) oval(c, x + q.range(-1, 1), y, 6, 6, q.pick(BOLD), 1.2); oval(c, -14, -146, 8, 14, 'rgba(255,255,255,.75)', 0, .6); });
          shape(c, col, p => { p.moveTo(-20, -164); p.quadraticCurveTo(0, -184, 20, -164); p.closePath(); }); oval(c, 0, -176, 6, 5, light(col, .2), 2.4);
        } }],
        spots: [...sides(r, 8), ...times(2, i => peek((i ? 1 : -1) * 12, -r.range(112, 146), i ? r.range(-25, 25) : r.range(155, 205), -.1, 60, (i ? 1 : -1) * r.range(0, .5))), behind(0, -r.range(10, 30), r.pick([-1, 1]), 60, 0)],
      };
    },

    luggage(r) { // suitcases
      const cols = r.shuffle(['#e98a5f', '#5aa9aa', '#7f93cc', '#c9576a', '#f2c14e', '#a5bd86']), at = [[-26, 0, 34, 92], [34, 2, 30, 66]], m = i => [cols[i], light(cols[i], .4), dark(cols[i], .22), 'planks'];
      const bag = (c, [x, y, w, h], col) => { strokeLine(c, [[x - 11, y - h], [x - 11, y - h - 24], [x + 11, y - h - 24], [x + 11, y - h]], inkOf(STEEL), 8); strokeLine(c, [[x - 11, y - h], [x - 11, y - h - 24], [x + 11, y - h - 24], [x + 11, y - h]], STEEL, 4); for (const k of [-1, 1]) oval(c, x + k * (w - 9), y + 1, 6, 6, '#4a5158', 2.2); box(c, col, x - w, y - h, w * 2, h - 4, 11, () => { c.fillStyle = light(col, .35); for (let k = -w + 9; k < w; k += 13) c.fillRect(x + k, y - h, 5, h); c.fillStyle = 'rgba(40,30,60,.14)'; c.fillRect(x + w * .5, y - h, w, h); }); shape(c, '#fffdf2', p => poly(p, [[x + 12, y - h + 2], [x + 24, y - h + 5], [x + 21, y - h + 24], [x + 9, y - h + 21]]), () => strokeLine(c, [[x + 13, y - h + 13], [x + 20, y - h + 15]], '#e0503f', 3), 2); };
      return {
        hw: 70, hd: 18, top: 120, shade: [72, 12], match: m(0), tones: ['coral', 'mint', 'sky', 'butter'],
        layers: [{ dz: 0, box: [-74, -130, 74, 4], draw(c) { bag(c, at[0], cols[0]); } }, { dz: .3, box: [-74, -104, 74, 10], draw(c) { bag(c, at[1], cols[1]); } }],
        spots: [...times(3, () => peek(r.range(22, 44), -r.range(36, 56), r.range(-100, -40), .1, 70, r.range(-.5, .5), m(1))), ...times(3, () => over(r, r.range(-44, -8), -66, 80)), ...sides(r, 38)],
      };
    },

    tulips(r) { // a planter of spring flowers
      const pot = r.pick(['#ffffff', '#c9dff0', '#e8cfa8']), s1 = r.seed(), cols = r.shuffle(['#f26d9b', '#ffd23f', '#e0503f', '#b678e0', '#ffffff', '#ff9a4d']).slice(0, 3), match = ['#4fa33e', cols[0], '#86cb55', 'petals'];
      const bed = (c, q, y, n, lo, hi) => { for (let i = 0; i < n; i++) { const x = -70 + 140 * (i + .5) / n + q.range(-7, 7); for (const k of [-1, 1]) blade(c, x + k * 5, y, q.range(28, 46), k * q.range(8, 18), 11, q.pick(['#4b9a3e', '#6bb544', '#3b8442'])); if (q.chance(.8)) flute(c, q, x, y, q.range(lo, hi), q.pick(cols)); } };
      return {
        hw: 86, hd: 20, top: 122, shade: [90, 13], match, tones: ['mint', 'rose', 'butter'],
        layers: [{ dz: 0, box: [-92, -140, 92, 4], draw(c) { bed(c, makeRng(s1), -40, 9, 52, 72); } }, { dz: .3, box: [-92, -110, 92, 8], draw(c) { bed(c, makeRng(s1 + 1), -40, 8, 30, 46); box(c, pot, -80, -44, 160, 44, 5, () => { c.fillStyle = dark(pot, .1); for (let x = -80; x < 80; x += 32) c.fillRect(x, -44, 16, 44); c.fillStyle = 'rgba(40,30,60,.12)'; c.fillRect(44, -44, 50, 50); }); box(c, light(pot, .2), -86, -50, 172, 12, 4); } }],
        spots: [...times(5, i => inside(-56 + i * 28 + r.range(-9, 9), -34, .1, 60, r.range(-.7, .7))), ...times(2, () => over(r, r.range(-50, 50), -70, 80)), ...sides(r, 58)],
      };
    },

    hatboxes(r) {
      const cols = r.shuffle(PASTEL), hat = r.pick(['#f6dfa8', '#fff3d8']), match = [cols[0], '#ffffff', dark(cols[0], .2), 'planks'];
      const round = (c, x, y, w, h, col) => { shape(c, col, p => { p.moveTo(x - w, y - h); p.lineTo(x - w, y - 5); p.quadraticCurveTo(x, y + 9, x + w, y - 5); p.lineTo(x + w, y - h); p.closePath(); }, () => { c.fillStyle = light(col, .65); for (let k = -w; k < w; k += 15) c.fillRect(x + k, y - h, 7, h + 9); c.fillStyle = 'rgba(40,30,60,.13)'; c.fillRect(x + w * .45, y - h, w, h + 9); }); shape(c, light(col, .25), p => { p.moveTo(x - w - 4, y - h); p.lineTo(x - w - 4, y - h + 11); p.quadraticCurveTo(x, y - h + 23, x + w + 4, y - h + 11); p.lineTo(x + w + 4, y - h); p.quadraticCurveTo(x, y - h - 15, x - w - 4, y - h); }); };
      return {
        hw: 60, hd: 18, top: 128, shade: [62, 13], match, tones: ['cream', 'rose', 'sky', 'butter', 'mint', 'lilac', 'coral'],
        layers: [
          { dz: 0, box: [-64, -140, 64, 4], draw(c) { round(c, 4, -50, 38, 36, cols[1]); shape(c, hat, p => p.ellipse(4, -94, 46, 11, 0, 0, TAU)); shape(c, hat, p => { p.moveTo(-18, -96); p.bezierCurveTo(-20, -128, 28, -128, 26, -96); p.quadraticCurveTo(4, -89, -18, -96); }, () => { c.fillStyle = '#f26d9b'; c.fillRect(-30, -106, 70, 9); for (let x = -18; x < 30; x += 7) strokeLine(c, [[x, -130], [x, -106]], dark(hat, .12), 1.8); }); blossom(c, -8, -101, 9, '#ffffff', '#ffb52e'); } },
          { dz: .3, box: [-64, -74, 64, 10], draw(c) { round(c, 0, 0, 52, 46, cols[0]); } },
        ],
        spots: [...[-1, 1].flatMap(k => times(2, () => peek(4 + k * r.range(14, 30), -66, k < 0 ? r.range(185, 235) : r.range(-55, -5), .1, 60, k * r.range(.1, .5)))), ...times(2, () => over(r, r.range(-20, 24), -84, 70, [hat, '#f26d9b', dark(hat, .15), 'weave'])), ...sides(r, 30)],
      };
    },

    ropes(r) { // a velvet rope on brass posts
      const col = r.pick(['#c9304a', '#5a6fa8', '#8a5f9c']);
      return {
        hw: 84, hd: 14, top: 98, shade: [84, 9], match: [col, light(col, .3), dark(col, .2), 'boards'], tones: ['butter', 'coral'],
        layers: [{ dz: 0, box: [-92, -112, 92, 8], draw(c) {
          for (const [w, k] of [[20, inkOf(col)], [14, col]]) { c.beginPath(); c.moveTo(-68, -80); c.quadraticCurveTo(0, -4, 68, -80); c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); } c.beginPath(); c.moveTo(-64, -81); c.quadraticCurveTo(0, -10, 64, -81); c.strokeStyle = light(col, .35); c.lineWidth = 3; c.stroke();
          for (const x of [-70, 70]) { oval(c, x, -2, 19, 7, GOLD, 2.8); box(c, GOLD, x - 5, -90, 10, 88, 2, () => { c.fillStyle = '#fff0b0'; c.fillRect(x - 3, -92, 3, 92); }); oval(c, x, -96, 9, 9, GOLD, 2.8); oval(c, x - 3, -99, 2.6, 2.6, '#fff8d8'); }
        } }],
        spots: [...times(4, () => peek(r.range(-36, 36), -r.range(38, 50), r.pick([-90, 90]) + r.range(-25, 25), -.1, 44, r.range(-.6, .6))), ...[-70, 70].flatMap(x => [-1, 1].map(k => behind(x, -r.range(6, 20), k, 40, k * r.range(0, .5))))],
      };
    },

    shoes(r) { // an open shoe box with one shoe out
      const col = r.pick(PASTEL), shoe = r.pick(BOLD), s1 = r.seed();
      return {
        hw: 62, hd: 14, top: 58, shade: [62, 10], match: [col, '#ffffff', dark(col, .2), 'blanket'], tones: ['rose', 'sky', 'butter', 'mint', 'lilac', 'coral'],
        layers: [
          { dz: 0, box: [-68, -72, 40, 4], draw(c) { const q = makeRng(s1); shape(c, light(col, .2), p => poly(p, [[-56, -40], [-62, -62], [20, -62], [16, -40]])); c.fillStyle = dark(col, .4); c.fillRect(-54, -42, 68, 12); for (let i = 0; i < 6; i++) shape(c, '#ffffff', p => { const x = -46 + i * 11; p.moveTo(x - 9, -30); p.lineTo(x - 3, -48 - q.range(0, 8)); p.lineTo(x + 9, -30); p.closePath(); }, null, 1.8); } },
          { dz: .3, box: [-66, -46, 68, 8], draw(c) { box(c, col, -56, -38, 72, 38, 2, () => { c.fillStyle = light(col, .55); c.fillRect(-56, -26, 72, 9); c.fillStyle = 'rgba(40,30,60,.13)'; c.fillRect(0, -40, 20, 44); }); shape(c, shoe, p => { p.moveTo(14, 0); p.lineTo(13, -24); p.quadraticCurveTo(22, -28, 30, -23); p.quadraticCurveTo(40, -13, 56, -12); p.quadraticCurveTo(64, -8, 62, 0); p.closePath(); }, () => { c.fillStyle = '#ffffff'; c.fillRect(10, -5, 60, 8); }); for (const x of [30, 37]) strokeLine(c, [[x, -20 + (x - 30) * .8], [x + 7, -24 + (x - 30) * .8]], '#ffffff', 2.6); } },
        ],
        spots: [...times(3, () => upTo(1, inside(r.range(-36, -4), -14, .1, 50, r.range(-.6, .6)))), ...sides(r, 28, 50, 34)],
      };
    },

    chick(r) { // a round plush chick
      const col = r.pick(['#ffdc5e', '#ffe98f', '#ffc9a0']);
      return {
        hw: 30, hd: 11, top: 54, shade: [31, 9], match: [col, light(col, .5), dark(col, .14), 'plain'], tones: ['butter', 'cream'],
        layers: [{ dz: 0, box: [-40, -70, 40, 8], draw(c) { for (const k of [-1, 1]) oval(c, k * 10, -1, 9, 4.5, '#f28c38', 2.4); for (const x of [-4, 3]) strokeLine(c, [[0, -52], [x, -63]], inkOf(col), 3); for (const k of [-1, 1]) shape(c, col, p => p.ellipse(k * 27, -24, 8, 13, k * -.5, 0, TAU)); shape(c, col, p => p.ellipse(0, -28, 27, 27, 0, 0, TAU), () => { oval(c, 20, -20, 12, 28, dark(col, .12)); oval(c, -10, -44, 7, 5, light(col, .6)); }); for (const k of [-1, 1]) { oval(c, k * 9, -34, 3, 4, INK); oval(c, k * 17, -26, 4, 3, '#ff9fa8'); } shape(c, '#f28c38', p => poly(p, [[-6, -28], [6, -28], [0, -19]]), null, 2); } }],
        spots: [...sides(r, 6, 50), over(r, r.range(-8, 8), -20, 50)],
      };
    },

    wetfloor(r) {
      return {
        hw: 30, hd: 11, top: 78, shade: [32, 9], noFlip: true, match: ['#ffd23f', '#2f3a36', '#e8a82a', 'plain'], tones: ['butter'],
        layers: [{ dz: 0, box: [-36, -90, 36, 8], draw(c) { shape(c, '#e0a92a', p => poly(p, [[-10, -80], [14, -80], [33, -6], [20, -4]])); shape(c, '#ffd23f', p => poly(p, [[-15, -82], [11, -82], [25, 0], [-28, 0]]), () => { fill(c, [[-2, -64], [12, -38], [-16, -38]], INK); strokeLine(c, [[-2, -56], [-2, -48]], '#ffd23f', 3.4); oval(c, -2, -42.5, 1.9, 1.9, '#ffd23f'); }); say(c, 'WET', -2, -24, 14, INK, 36); say(c, 'FLOOR', -2, -11, 12, INK, 40); } }],
        spots: [...sides(r, 4, 50), behind(0, -r.range(8, 20), r.pick([-1, 1]), 50, 0)],
      };
    },

    // ---- Only when the signs take over ----
    sandwich(r) { // a board standing on the floor
      const col = r.pick(BOLD), lines = r.pick([['BUY 1', 'GET 9'], ['SALE', 'SALE', 'SALE'], ['HOP IN', 'SAVE BIG'], ['EVERYTHING', 'MUST HOP'], ['50% OFF', '50% OFF']]);
      return {
        hw: 52, hd: 15, top: 124, shade: [54, 11], noFlip: true, match: [col, '#fff6d8', dark(col, .2), 'hazard'], tones: ['coral', 'butter', 'sky'],
        layers: [{ dz: 0, box: [-58, -132, 62, 8], draw(c) { shape(c, dark(col, .4), p => poly(p, [[-30, -122], [42, -122], [58, -4], [44, -2]])); shape(c, col, p => poly(p, [[-40, -124], [36, -124], [48, 0], [-52, 0]]), () => fill(c, [[-34, -116], [30, -116], [40, -12], [-44, -12]], '#fffdf2')); lines.forEach((t, i) => say(c, t, -2, -64 + (i - (lines.length - 1) / 2) * 31, 25, i % 2 ? INK : dark(col, .18), 68)); } }],
        spots: [...sides(r, 24), ...times(2, () => over(r, r.range(-20, 16), -94, 60)), ...[-1, 1].map(k => peek(k * 26 - 2, -r.range(50, 80), k < 0 ? 180 : 0, -.1, 60, k * .3))],
      };
    },
    burst(r) { // a starburst on a pole
      const col = r.pick(BOLD), text = r.pick(['SALE!', 'WOW!', '-70%', 'NEW!', '99¢', 'DEAL!']), s = r.range(50, 60), y = -r.range(128, 156);
      return {
        hw: 52, hd: 13, top: 200, shade: [36, 9], noFlip: true, match: [col, '#ffe066', dark(col, .2), 'stars'], tones: ['coral', 'butter', 'sky', 'lilac'],
        layers: [{ dz: 0, box: [-66, -222, 66, 8], draw(c) { oval(c, 0, -3, 28, 8, '#98a5ab', 3); strokeLine(c, [[0, -5], [0, y]], inkOf(STEEL), 10); strokeLine(c, [[0, -5], [0, y]], STEEL, 5); star(c, 0, y, s, '#ffe066'); star(c, 0, y, s * .84, col, 2); say(c, text, 0, y, 30, '#fffdf2', s * 1.25, dark(col, .4)); } }],
        spots: [...times(5, () => peek(r.range(-12, 12), y + r.range(-8, 12), r.range(0, 360), -.1, 70, r.range(-.6, .6))), behind(0, -r.range(4, 14), -1, 40, -.2), behind(0, -r.range(4, 14), 1, 40, .2)],
      };
    },
    arrow(r) { // a giant arrow with light bulbs, pointing at nothing much
      const col = r.pick(BOLD), text = r.pick(['LOOK HERE', 'BUY THIS', 'MORE STUFF', 'NO, HERE']);
      return {
        hw: 84, hd: 15, top: 150, shade: [70, 11], noFlip: true, match: [col, '#fff3b0', dark(col, .2), 'gumballs'], tones: ['coral', 'butter', 'sky'],
        layers: [{ dz: 0, box: [-92, -166, 96, 8], draw(c) { for (const x of [-42, 32]) { strokeLine(c, [[x, -4], [x, -84]], INK, 9); strokeLine(c, [[x - 15, -2], [x + 15, -2]], INK, 9); } const pts = [[-84, -128], [36, -128], [36, -156], [90, -104], [36, -52], [36, -80], [-84, -80]]; shape(c, col, p => poly(p, pts), () => { c.fillStyle = 'rgba(40,30,60,.14)'; c.fillRect(-90, -92, 190, 50); }); pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % 7], n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 19)); for (let j = 0; j < n; j++) { const a = x + (u - x) * j / n, b = y + (v - y) * j / n; oval(c, a + (-5 - a) * .07, b + (-104 - b) * .1, 4.4, 4.4, '#fff3b0', 1.8); } }); say(c, text, -18, -104, 23, '#fffdf2', 104, dark(col, .4)); } }],
        spots: [...times(4, () => peek(r.range(-64, 40), -102, r.pick([-90, 90]) + r.range(-30, 30), -.1, 60, r.range(-.5, .5))), ...[-42, 32].flatMap(x => [-1, 1].map(k => behind(x, -r.range(4, 14), k, 40, k * r.range(0, .4))))],
      };
    },
    standee(r) { // a cardboard rabbit with a lot to say
      const text = r.pick(['BUY!', 'SALE!', 'MORE!', 'CHEAP!']), col = r.pick(['#fff8ec', '#f8c0d0', '#c9cfd6']), say2 = r.pick(BOLD);
      return {
        hw: 62, hd: 15, top: 214, shade: [56, 11], noFlip: true, match: [col, '#f8c0d0', dark(col, .14), 'petals'], tones: ['cream', 'rose', 'coral'],
        layers: [{ dz: 0, box: [-70, -222, 76, 8], draw(c) { box(c, WOOD, -40, -9, 76, 11, 2); rabbit(c, -6, -6, 1.95, col); box(c, say2, -62, -74, 116, 46, 8, () => { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-62, -74, 116, 12); }); say(c, text, -4, -50, 36, '#fffdf2', 104, dark(say2, .4)); for (const x of [-58, 50]) oval(c, x, -50, 11, 9, col, 2.8); } }],
        spots: [...sides(r, 20), ...[-1, 1].map(k => peek(-6 + k * 26, -112, k < 0 ? r.range(180, 220) : r.range(-40, 0), -.1, 70, k * .4)), ...times(2, () => peek(r.range(-20, 10), -136, -90 + r.range(-20, 20), -.1, 80, r.range(-.3, .3))), ...[-1, 1].map(k => peek(k * 40, -50, k < 0 ? 180 : 0, -.1, 60, k * .4))],
      };
    },
    pricetag(r) { // a giant price tag leaning about
      const col = r.pick(['#ffe066', '#ffffff', '#a8e0c8', '#ffc0d0']), text = r.pick(['$0.99', '$1.99', '2 for 3', '$9.98', 'FREE?']), lean = r.range(-.25, .25);
      return {
        hw: 52, hd: 12, top: 70, shade: [52, 9], noFlip: true, match: [col, '#e0503f', dark(col, .15), 'ribbon'], tones: ['butter', 'mint', 'rose', 'cream'],
        layers: [{ dz: 0, box: [-66, -96, 66, 12], draw(c) { c.save(); c.translate(0, -36); c.rotate(lean); shape(c, col, p => { p.moveTo(-52, 0); p.lineTo(-30, -28); p.lineTo(50, -28); p.lineTo(50, 28); p.lineTo(-30, 28); p.closePath(); }, () => { c.fillStyle = '#e0503f'; c.fillRect(-60, 19, 120, 10); }); oval(c, -33, 0, 6, 6, '#8a7a6a', 2.4); say(c, text, 11, -4, 27, '#c9304a', 70); c.restore(); c.beginPath(); c.moveTo(-32, -40); c.bezierCurveTo(-58, -60, -62, -84, -40, -88); c.strokeStyle = '#8a7a6a'; c.lineWidth = 2.6; c.stroke(); } }],
        spots: [...sides(r, 22), ...times(2, () => over(r, r.range(-16, 26), -36, 60))],
      };
    },

    blocks: r => SCENES.livingroom.kinds.blocks(r),
    slippers: r => SCENES.livingroom.kinds.slippers(r),
    clothes: r => SCENES.livingroom.kinds.blanket(r),
  };

  kinds.ballbin = r => { // the bin they all came from, tipped over
    const s1 = r.seed(), col = r.pick(BOLD), match = [col, light(col, .5), dark(col, .25), 'mesh'];
    return {
      hw: 104, hd: 22, top: 112, shade: [110, 15], noFlip: true, match, tones: ['coral', 'sky', 'mint'],
      layers: [
        { dz: 0, box: [-110, -124, 116, 6], draw(c) { shape(c, dark(col, .5), p => p.ellipse(28, -52, 24, 52, 0, 0, TAU)); } },
        { dz: .15, box: [-110, -124, 116, 6], draw(c) { const q = makeRng(s1); for (const [x, y] of [[26, -74], [40, -56], [22, -50], [44, -32], [24, -24]]) ball(c, x, y, 15, q(), q() * 6); } },
        { dz: .3, box: [-116, -124, 120, 10], draw(c) {
          const q = makeRng(s1 + 1); shape(c, col, p => { p.moveTo(28, -104); p.lineTo(-88, -92); p.quadraticCurveTo(-104, -50, -88, -6); p.lineTo(28, 0); p.bezierCurveTo(0, -18, 0, -86, 28, -104); p.closePath(); }, () => { for (let x = -96; x < 30; x += 17) strokeLine(c, [[x, -110], [x - 4, 6]], light(col, .5), 3.4); for (const y of [-76, -50, -24]) strokeLine(c, [[-110, y], [30, y]], light(col, .5), 3.4); });
          box(c, '#fffdf2', -76, -66, 66, 32, 5); say(c, 'BALLS $1', -43, -50, 17, '#c9304a', 58); for (const [x, y] of [[52, -14], [78, -12], [64, 2], [96, 1], [38, 3]]) ball(c, x, y - 4, 14, q(), q() * 6);
        } },
      ],
      spots: [...times(4, () => upTo(1, peek(r.range(20, 38), -r.range(30, 72), r.range(-30, 30), .2, 50, r.range(-.6, .6)))), ...times(2, () => over(r, r.range(-70, 10), -64, 70)), ...times(3, () => inside(r.range(48, 90), 0, .2, 50, r.range(-.6, .6))), ...sides(r, 78).slice(0, 2)],
    };
  };
  kinds.balls = r => { // a heap of balls
    const s1 = r.seed(), n = r.int(3, 4), match = [r.pick(BOLD), '#fffdf2', '#ffd23f', 'plain'];
    const row = (c, q, n, y) => { for (let i = 0; i < n; i++) ball(c, (i - (n - 1) / 2) * 27 + q.range(-3, 3), y + q.range(-2, 2), q.range(13, 16), q(), q() * 6); };
    return {
      hw: n * 15, hd: 12, top: 62, shade: [n * 16, 9], match, tones: [],
      layers: [{ dz: 0, box: [-80, -76, 80, 4], draw(c) { const q = makeRng(s1); if (n > 3) row(c, q, n - 2, -50); row(c, q, n - 1, -33); } }, { dz: .3, box: [-80, -40, 80, 10], draw(c) { row(c, makeRng(s1 + 1), n, -12); } }],
      spots: [...times(4, () => inside(r.range(-10, 10) * n, -2, .1, 54, r.range(-.8, .8))), ...times(2, () => inside(r.range(-7, 7) * n, -16, -.1, 60, r.range(-.6, .6)))],
    };
  };
  // A bouncy ball. `look` (0 to 1) picks its color and marking.
  function ball(c, x, y, s, look, turn = 0) {
    const col = BOLD[Math.floor(look * 6) % 6], kind = Math.floor(look * 60) % 4;
    shape(c, col, p => p.ellipse(x, y, s, s, 0, 0, TAU), () => {
      c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = kind === 1 ? '#ffe066' : '#fffdf2';
      if (kind < 2) c.fillRect(-s * 1.1, -s * .26, s * 2.2, s * .52); else if (kind === 2) star(c, 0, 0, s * .62, '#ffe066', 0, 5, .48); else for (let i = 0; i < 5; i++) oval(c, Math.cos(i * 1.257) * s * .6, Math.sin(i * 1.257) * s * .6, s * .17, s * .17, '#fffdf2');
      c.restore(); oval(c, x + s * .5, y + s * .45, s * .75, s * .75, 'rgba(40,30,70,.15)'); oval(c, x - s * .36, y - s * .42, s * .26, s * .17, 'rgba(255,255,255,.85)', 0, -.7);
    }, 2.4);
  }

  const SIGNS = ['SALE', '50% OFF', 'BUY 1 GET 1', 'WOW!', 'NEW!', 'BIG DEALS', 'LAST CHANCE', 'HURRY!', 'SAVE', '-70%', 'HOP ON IN', 'BEST PRICE', 'TODAY ONLY', 'SALE SALE SALE'];
  const home = () => SCENES.livingroom;

  SCENES.store = {
    name: 'store', indoor: true, glassOnly: true, signs: true, avoid: ['cream'], small: ['balls', 'shoes', 'chick', 'wetfloor', 'blocks', 'slippers', 'clothes', 'pricetag'], shadow: 'rgba(60,45,90,.28)', kinds,
    eggs: {
      cream: [['#fff6e2', '#e0a63a', '#f26d9b'], ['#fffaf0', '#8fa8d8', '#e9c48c']],
      rose: [['#f58fb0', '#d23f74', '#ffe3ec'], ['#ee9aa8', '#c04a60', '#ffe7ea']],
      butter: [['#ffd764', '#e08a2a', '#fff6c8'], ['#f2c14e', '#b8741f', '#fff3cc']],
      sky: [['#8fcbe6', '#3f83b8', '#eefaff'], ['#5a9fd4', '#205f94', '#d6ecfa']],
      mint: [['#84d3b6', '#2f8f72', '#e8fbf4'], ['#a8d98a', '#5a9a3e', '#eef9e0']],
      lilac: [['#c295e6', '#7f4bb0', '#f2e2fb'], ['#a99be0', '#5a4a9c', '#ecE8fb'.toLowerCase()]],
      coral: [['#ff9a7c', '#d2502f', '#ffe8dc'], ['#e0654f', '#ffc4ae', '#8f2f20']],
      cocoa: [['#a8703f', '#6b4225', '#ecc890'], ['#8a5a3a', '#d9a870', '#4d2c19']],
      navy: [['#7f93cc', '#3c4f86', '#e6ebfa'], ['#5a6fa8', '#c3cff0', '#2c3a66']],
    },
    fenceBase: (W, H) => W > H ? H * .375 : H * .3,
    size: (y, W, H) => home().size(y, W, H),
    window(W, H) { const f = this.fenceBase(W, H), w = Math.min(430, W * .44), h = Math.min(196, f - 108); return { x: W / 2 - w / 2, y: f - 34 - h, w, h }; },

    plan(r, W, H, weather, wx) {
      const wide = W > H, area = W * H / 1e6, list = [], flip = r.chance(.5);
      const add = (kind, from, to, x) => list.push({ kind, from, to, x: x && (flip ? [1 - x[1], 1 - x[0]] : x) });
      add('shelves', .004, .012, wide ? [.08, .12] : [.15, .17]);
      add('checkout', .05, .12, wide ? [.82, .88] : [.78, .8]);
      if (wide) { add('mannequin', .01, .04, [.24, .29]); add('mannequin', .01, .04, [.68, .71]); }
      const mid = r.shuffle(['rack', 'chocolate', 'perfume', 'sweaters', 'rack', 'tulips', 'cart', 'gifts']), low = r.shuffle(['easterbasket', 'plush', 'bags', 'baskets', 'gumball', 'luggage', 'hatboxes', 'ropes', 'easterbasket', 'plush']);
      for (const k of mid.slice(0, wide ? wx.party ? 4 : 6 : wx.party ? 3 : 4)) add(k, .2, .88);
      if (wx.party) for (const k of r.shuffle(['sandwich', 'burst', 'arrow', 'standee', 'burst', 'sandwich', 'pricetag', 'pricetag', 'arrow', 'burst', 'standee', 'sandwich']).slice(0, wide ? 11 : 9)) add(k, .1, .96);
      if (wx.balls) { add('ballbin', .2, .6); for (let i = 0; i < (wide ? 7 : 5); i++) add('balls', .1, .96); }
      for (const k of low.slice(0, wide ? wx.party ? 4 : 7 : wx.party ? 3 : 5)) add(k, .22, .97);
      const small = ['shoes', 'chick', 'wetfloor', 'blocks', 'slippers', 'clothes', 'shoes', 'chick'];
      for (const k of r.shuffle(small).slice(0, Math.round((wx.party ? 3 : 5.5) * area) + 1)) add(k, .14, .97);
      return list;
    },

    paintSky(c, r, W, H, weather, wx) { home().paintSky.call(this, c, r, W, H, weather, wx); },
    cloud: (c, r) => SCENES.backyard.cloud(c, r),
    paintView(c, r, W, H, wx) { // the street outside, in front of the clouds
      const v = this.window(W, H), b = v.y + v.h, t = col => wx.night ? mix(col, '#101b40', .72) : wx.lightning ? mix(col, '#16213a', .5) : wx.rain ? mix(col, '#6c7f8c', .3) : col;
      c.save(); c.beginPath(); c.rect(v.x, v.y, v.w, v.h); c.clip();
      for (let x = v.x - 30, i = 0; x < v.x + v.w; i++) { const w = r.range(70, 104), h = v.h * r.range(.42, .66), col = t(['#e6b89c', '#c9d3b0', '#d8b7c9', '#b3c9d6'][i % 4]); shape(c, col, p => p.rect(x, b - 24 - h, w, h), () => { for (let y = b - h - 10; y < b - 64; y += 24) for (let u = x + 10; u < x + w - 12; u += 21) { c.fillStyle = wx.night ? r.chance(.5) ? '#ffe08a' : '#26345f' : t('#eaf4f8'); c.fillRect(u, y, 11, 14); } for (let k = 0; k < w; k += 12) { c.fillStyle = (k / 12) % 2 ? t('#ffffff') : t(BOLD[i % 6]); c.fillRect(x + k, b - 62, 12, 11); } }, 2); x += w; }
      c.fillStyle = t('#c9c4bb'); c.fillRect(v.x, b - 26, v.w, 30); c.fillStyle = t('#a9a49b'); c.fillRect(v.x, b - 12, v.w, 14);
      for (const k of [.2, .82]) { const x = v.x + v.w * k; strokeLine(c, [[x, b - 20], [x, b - 70]], t('#7d5638'), 7); leafClump(c, r, x, b - 84, 30, 28, t('#8fc76a')); } c.restore();
    },

    paintGround(c, r, W, H, wx) {
      const f = this.fenceBase(W, H), v = this.window(W, H), wall = r.pick(['#fbe3e8', '#e3eef6', '#f6edd2', '#e6f2e0', '#ece4f6']), trim = mix(wall, '#8a5fa8', .28), wide = W > H;
      c.fillStyle = wall; c.fillRect(0, 0, W, f); c.fillStyle = mix(wall, '#ffffff', .5); for (let x = 0; x < W; x += 64) c.fillRect(x, 0, 32, f);
      // Ceiling lights
      c.fillStyle = mix(wall, '#6a5a80', .16); c.fillRect(0, 0, W, 34); box(c, '#ffffff', -10, 32, W + 20, 9, 0, null, 2.4); for (let x = W * .5 % 150; x < W; x += 150) { oval(c, x, 22, 34, 9, '#fffdf0', 2.4); oval(c, x, 22, 24, 5, '#fff3b8'); }
      const shadeTop = c.createLinearGradient(0, 0, 0, f); shadeTop.addColorStop(0, 'rgba(70,50,110,.14)'); shadeTop.addColorStop(.4, 'rgba(70,50,110,0)'); shadeTop.addColorStop(1, 'rgba(70,50,110,.12)'); c.fillStyle = shadeTop; c.fillRect(0, 0, W, f);
      box(c, trim, -10, f - 22, W + 20, 26, 0); box(c, light(trim, .4), -10, f - 27, W + 20, 8, 0, null, 2);
      const gapL = v.x - 24, side = gapL; // room on each side of the window
      // One side: an escalator going up. Other side: changing rooms
      const left = r.chance(.5), at = (x0, draw) => { c.save(); c.beginPath(); c.rect(x0, 42, side, f - 42); c.clip(); c.translate(x0, 0); draw(side); c.restore(); };
      at(left ? 0 : W - side, w => {
        const up = left ? 1 : -1, x0 = left ? w * .22 : w * .78, x1 = x0 + up * Math.min(300, w * .62), y1 = 92; c.fillStyle = mix(wall, '#6a5a80', .2); c.fillRect(0, 42, w, y1 - 42); box(c, '#ffffff', -10, y1 - 8, w + 20, 15, 0);
        for (let x = 10; x < w; x += 26) strokeLine(c, [[x, 56], [x, y1 - 8]], '#a9b7c0', 3); strokeLine(c, [[0, 56], [w, 56]], inkOf(trim), 8); strokeLine(c, [[0, 56], [w, 56]], trim, 4.5);
        shape(c, '#aab6be', p => poly(p, [[x0 - up * 36, f], [x0, f - 8], [x1, y1], [x1 + up * 50, y1], [x1 + up * 50, y1 + 20], [x0 + up * 60, f]]));
        const n = 15; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = f - 8 - (f - 8 - y1) * (i + 1) / n; shape(c, '#717e88', p => p.rect(Math.min(a, a + up * 30), b, 30, 13), () => { c.fillStyle = '#ffe066'; c.fillRect(a - 40, b, 80, 2.6); }, 1.8); }
        const rail = [[x0 - up * 40, f - 50], [x0, f - 58], [x1, y1 - 50], [x1 + up * 50, y1 - 50]]; fill(c, [...rail, [x1 + up * 50, y1 + 6], [x1, y1 + 6], [x0, f - 4], [x0 - up * 40, f - 4]], 'rgba(190,225,238,.55)'); strokeLine(c, rail, INK, 11); strokeLine(c, rail, '#5b6478', 5);
      });
      at(left ? W - side : 0, w => {
        const n = w > 330 ? 3 : w > 200 ? 2 : 1, cw = Math.min(104, w * .8 / n), x0 = (w - n * cw) * (!wide ? .5 : left ? .18 : .82), cur = r.pick(PASTEL), top = f - 186; box(c, PALE, x0 - 14, top - 16, n * cw + 28, 204, 4);
        for (let i = 0; i < n; i++) { const x = x0 + i * cw + 5, k = cw - 10; c.fillStyle = mix(cur, INK, .55); c.fillRect(x, top, k, f - top - 22); shape(c, cur, p => { p.rect(x, top, i === 1 ? k * .45 : k, f - top - 34); }, () => { for (let u = 6; u < k; u += 13) strokeLine(c, [[x + u, top], [x + u, f]], u % 2 ? dark(cur, .17) : light(cur, .35), 5); }, 2.4); strokeLine(c, [[x - 4, top + 2], [x + k + 4, top + 2]], GOLD, 5); }
        box(c, trim, x0 + n * cw / 2 - 84, top - 46, 168, 30, 8); say(c, 'FITTING ROOMS', x0 + n * cw / 2, top - 31, 19, INK, 152);
      });
      // The shop window: its glass is left clear, so the street shows through
      c.clearRect(v.x, v.y, v.w, v.h); c.fillStyle = 'rgba(255,255,255,.17)'; for (const k of [.1, .58]) fill(c, [[v.x + v.w * k, v.y + v.h], [v.x + v.w * (k + .14), v.y], [v.x + v.w * (k + .2), v.y], [v.x + v.w * (k + .06), v.y + v.h]], 'rgba(255,255,255,.17)');
      c.strokeStyle = inkOf(trim); c.lineWidth = 17; c.strokeRect(v.x, v.y, v.w, v.h); c.strokeStyle = '#ffffff'; c.lineWidth = 11; c.strokeRect(v.x, v.y, v.w, v.h);
      for (const k of [1 / 3, 2 / 3]) { const x = v.x + v.w * k; strokeLine(c, [[x, v.y], [x, v.y + v.h]], inkOf(trim), 10); strokeLine(c, [[x, v.y], [x, v.y + v.h]], '#ffffff', 5.5); }
      // Awning and the store's Easter sign
      const sy = v.y - 34, sw = v.w * .5 + 22; for (let i = 0; i < 14; i++) { const x = v.x - 22 + i * (v.w + 44) / 14, w = (v.w + 44) / 14; shape(c, i % 2 ? '#ffffff' : '#f58fb0', p => { p.moveTo(x, v.y - 12); p.lineTo(x + w, v.y - 12); p.lineTo(x + w, v.y + 14); p.arc(x + w / 2, v.y + 14, w / 2, 0, Math.PI); p.closePath(); }, null, 2.2); }
      box(c, '#7a5aa8', v.x + v.w / 2 - sw / 2 - 20, sy - 20, sw + 40, 42, 12, () => { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, sy - 20, W, 12); }); say(c, 'HAPPY EASTER', v.x + v.w / 2, sy + 1, 26, '#fffdf2', sw); for (const k of [-1, 1]) blossom(c, v.x + v.w / 2 + k * (sw / 2 + 8), sy + 1, 11, '#ffd764', '#f26d9b');
      // Floor: big glossy tiles
      const tile = r.pick([['#fdf6ea', '#f3dfe6'], ['#f8f6f2', '#d8e6ee'], ['#fbf5e4', '#e2ecd6'], ['#f8f2fa', '#e2d8ee']]), vx = W / 2, rows = []; let y = f; while (y < H) { const h = 30 * this.size(y, W, H) * (1 + (y - f) / (H - f) * .9); rows.push([y, y + h]); y += h; }
      const n = Math.ceil(W / 92), ex = (i, yy) => vx + (i - n / 2) * (W / n) * (.9 + .65 * (yy - f) / (H - f)); rows.forEach(([a, b], j) => { for (let i = -n; i < n * 2; i++) { const pts = [[ex(i, a), a], [ex(i + 1, a), a], [ex(i + 1, b), b], [ex(i, b), b]]; fill(c, pts, tile[((i + j) % 2 + 2) % 2]); c.beginPath(); poly(c, pts); c.strokeStyle = 'rgba(110,90,140,.16)'; c.lineWidth = 1.5; c.stroke(); } });
      for (let i = 0; i < 9; i++) { const x = r() * W, w = r.range(30, 90); const g = c.createLinearGradient(0, f, 0, f + (H - f) * .8); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); fill(c, [[x, f], [x + w, f], [x + w * 1.3 + (x - vx) * .5, H], [x + (x - vx) * .5, H]], g); }
      const sh = c.createLinearGradient(0, f, 0, f + 50); sh.addColorStop(0, 'rgba(80,55,110,.3)'); sh.addColorStop(1, 'rgba(80,55,110,0)'); c.fillStyle = sh; c.fillRect(0, f, W, 50);
      // A spring green carpet down the aisle
      const ry = f + (H - f) * r.range(.42, .54), rh = (H - f) * .1, mat = r.pick(['#a8d98a', '#f8b8cc', '#b8d8f0', '#d4bfee']); for (const [k, col] of [[1, dark(mat, .14)], [.84, mat]]) { c.fillStyle = col; c.fillRect(0, ry - rh * k, W, rh * 2 * k); } for (let x = 40; x < W; x += 120) blossom(c, x, ry, 17, light(mat, .55), mix(mat, '#ffb52e', .6)); strokeLine(c, [[0, ry - rh], [W, ry - rh]], dark(mat, .3), 2.4); strokeLine(c, [[0, ry + rh], [W, ry + rh]], dark(mat, .3), 2.4);
      c.fillStyle = wx.night ? 'rgba(190,210,255,.14)' : 'rgba(255,248,214,.26)'; for (const q of this.beam(W, H)) { c.beginPath(); poly(c, q); c.fill(); }
      // Paper flower garland along the ceiling
      const sag = x => 50 + Math.sin((x / W * 4 % 1) * Math.PI) * 20; if (!wx.party) for (let x = 14, i = 0; x < W; x += 30, i++) { strokeLine(c, [[x - 15, sag(x - 15)], [x + 15, sag(x + 15)]], '#6fb552', 3.4); blossom(c, x, sag(x), 9, PASTEL[i % 6], '#fff6c8'); }
      if (wx.party) this.advertise(c, r, W, H, f);
      if (wx.balls) this.scatter(c, r, W, H, f, wx.balls);
    },
    ball,
    scatter(c, r, W, H, f, much) { // balls all over the floor, the far ones first
      const all = times(Math.round(W * (H - f) / 2700 * much), () => f + 8 + (H - f) * r() ** .9).sort((a, b) => a - b);
      for (const y of all) { const s = this.size(y, W, H), x = r() * W, q = 14 * s * r.range(.85, 1.15); oval(c, x + 4 * s, y + q * .2, q * 1.1, q * .42, 'rgba(60,45,90,.25)'); ball(c, x, y - q * .7, q, r(), r() * 6); }
    },
    // Balls rolled up against an object. They are a layer of their own, so the game knows what they cover.
    spill(obj, r) {
      const s1 = r.seed(), w = obj.hw * .92, n = Math.max(3, Math.round(w / 15));
      obj.layers.push({ dz: .4, box: [-w - 20, -50, w + 20, 16], draw(c) { const q = makeRng(s1); for (const [k, y] of [[.62, -24], [1, -6]]) for (let i = 0; i < n * k; i++) ball(c, (i / (n * k - 1) * 2 - 1) * w * k + q.range(-7, 7), y + q.range(-4, 4), q.range(12, 16), q(), q() * 6); } });
    },
    // Signs on every free bit of wall, hanging from the ceiling and stuck to the floor.
    advertise(c, r, W, H, f) {
      const text = r.shuffle(SIGNS); let k = 0; const next = () => text[k++ % text.length];
      for (let x = 50; x < W; x += r.range(120, 165)) { const y = r.range(88, 128), col = r.pick(BOLD), w = r.range(92, 128), a = r.range(-.07, .07); strokeLine(c, [[x - w * .35, 36], [x - w * .35, y]], '#8a7a9a', 2); strokeLine(c, [[x + w * .35, 36], [x + w * .35, y]], '#8a7a9a', 2); c.save(); c.translate(x, y); c.rotate(a); if (r.chance(.4)) { star(c, 0, 0, w * .47, '#ffe066'); say(c, next(), 0, 0, 23, col === '#ffb52e' ? '#c9304a' : dark(col, .25), w * .68); } else { box(c, col, -w / 2, -19, w, 38, 6, () => { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-w, -19, w * 2, 11); }); say(c, next(), 0, 0, 22, '#fffdf2', w - 14); } c.restore(); }
      for (let x = 30; x < W; x += r.range(84, 124)) { const v = this.window(W, H); if (x > v.x - 50 && x < v.x + v.w + 50) continue; const w = r.range(66, 92), h = r.range(40, 62), y = f - r.range(70, 150), col = r.pick(['#ffe066', '#ffffff', ...BOLD]), pale = col === '#ffe066' || col === '#ffffff'; c.save(); c.translate(x, y); c.rotate(r.range(-.14, .14)); box(c, col, -w / 2, -h / 2, w, h, 3, () => { if (pale) { c.fillStyle = '#e0503f'; c.fillRect(-w, h / 2 - 11, w * 2, 12); } }); say(c, next(), 0, pale ? -4 : 0, 19, pale ? '#c9304a' : '#fffdf2', w - 10); c.restore(); }
      for (let i = 0; i < Math.round(W * (H - f) / 62000); i++) { const y = f + (H - f) * r.range(.08, .97), s = this.size(y, W, H), col = r.pick(BOLD); c.save(); c.translate(r() * W, y); c.scale(s, s * .42); c.rotate(r.range(-.3, .3)); c.globalAlpha = .8; if (r.chance(.5)) star(c, 0, 0, 62, '#ffe066', 2); else oval(c, 0, 0, 62, 62, col, 2); say(c, next(), 0, 0, 30, r.chance(.5) ? INK : '#8a1f38', 98, '#fffdf2'); c.restore(); }
    },
    // Price stickers: on every object, and now and then on an egg. Small pictures get one.
    confetti(c, r, x, y, w, h, n) {
      for (let i = 0; i < Math.max(1, Math.round(n / 5)); i++) { const s = w < 110 ? 7 : 12; c.save(); c.translate(x + w * r.range(.2, .8), y + h * r.range(.15, .85)); c.rotate(r.range(-.5, .5)); if (i % 2) box(c, '#ffe066', -s * 1.4, -s * .8, s * 2.8, s * 1.6, 2, null, 1.6); else star(c, 0, 0, s * 1.25, r.pick(['#ffe066', '#ff8a6a', '#ffffff']), 1.6, 9); say(c, r.pick(['99¢', '$1', '-50%', '$2', 'NEW']), 0, 0, s * .95, '#b3203c', s * 1.9); c.restore(); }
    },
    flyer(c, b) { // a sale leaflet, drifting down. b.col is its color
      c.scale(1, .55 + .45 * Math.abs(Math.sin(b.a * 1.7 + b.y * 9))); box(c, b.col, -32, -42, 64, 84, 3, () => { c.fillStyle = '#fffdf2'; c.fillRect(-26, -12, 52, 46); for (const y of [20, 27]) { c.fillStyle = '#b9b3c6'; c.fillRect(-20, y, 40, 3); } }); say(c, 'SALE', 0, -26, 22, '#fffdf2', 54); say(c, b.s > 1 ? '-70%' : '99¢', 0, 3, 21, '#c9304a', 46);
    },
    beam(W, H) { return home().beam.call(this, W, H); },
  };
})();
