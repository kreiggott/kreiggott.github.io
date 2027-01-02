// What is inside the two eggs at the end of a level, and the trophies made from it. Each picture is about 100 across, centered on 0,0.
// `place` says which shelf a prize belongs to: every place has a set of six.
'use strict';
const PRIZES = [
  { id: 'duck', place: 'livingroom', name: 'a rubber duck', draw(c) {
    shape(c, '#ffd23f', p => { p.moveTo(-42, 2); p.quadraticCurveTo(-52, -22, -30, -12); p.quadraticCurveTo(-10, -6, 0, -8); p.lineTo(34, -6); p.quadraticCurveTo(46, 38, 0, 38); p.quadraticCurveTo(-40, 38, -42, 2); }, () => oval(c, 10, 40, 46, 16, '#eda52a'));
    shape(c, '#ff8f3a', p => { p.moveTo(36, -30); p.quadraticCurveTo(58, -32, 56, -22); p.quadraticCurveTo(48, -14, 34, -18); p.closePath(); });
    shape(c, '#ffd23f', p => p.ellipse(18, -26, 23, 22, 0, 0, TAU), () => oval(c, 9, -36, 9, 6, '#fff0a8'));
    oval(c, 26, -31, 3.6, 4.6, '#2b2b2b'); shape(c, '#f5bb33', p => p.ellipse(-8, 12, 20, 11, -.2, 0, TAU));
  } },
  { id: 'rabbit', place: 'store', name: 'a chocolate rabbit', draw(c) {
    const col = '#8a5233';
    for (const [x, a] of [[-10, -.15], [11, .15]]) { c.save(); c.translate(x, -20); c.rotate(a); shape(c, col, p => p.ellipse(0, -18, 8, 21, 0, 0, TAU), () => oval(c, 0, -17, 3.5, 14, '#a86a45')); c.restore(); }
    shape(c, col, p => p.ellipse(0, 24, 27, 24, 0, 0, TAU), () => oval(c, -10, 16, 8, 11, '#a86a45')); shape(c, col, p => p.ellipse(0, -10, 21, 19, 0, 0, TAU), () => oval(c, -8, -18, 7, 5, '#a86a45'));
    oval(c, -7, -11, 2.4, 3.2, '#fff8e6'); oval(c, 8, -11, 2.4, 3.2, '#fff8e6');
    shape(c, '#f26d9b', p => { p.moveTo(0, 8); p.lineTo(-20, 0); p.lineTo(-20, 17); p.closePath(); p.moveTo(0, 8); p.lineTo(20, 0); p.lineTo(20, 17); p.closePath(); }); oval(c, 0, 8, 5, 5, '#f26d9b', 2.5);
  } },
  { id: 'beans', place: 'store', name: 'a pile of jelly beans', draw(c) {
    [[-30, 28, '#e0503f', .3], [0, 31, '#3fae8c', -.2], [30, 27, '#ffb52e', -.5], [-17, 9, '#b678e0', -.5], [15, 9, '#f26d9b', .4], [0, -11, '#3f9ad8', .1]].forEach(([x, y, col, a]) => { c.save(); c.translate(x, y); c.rotate(a); shape(c, col, p => { p.moveTo(-17, 0); p.bezierCurveTo(-20, -15, 20, -15, 18, 0); p.bezierCurveTo(16, 15, 8, 8, 0, 7); p.bezierCurveTo(-8, 8, -15, 13, -17, 0); }, () => oval(c, -6, -6, 6, 2.8, light(col, .7))); c.restore(); });
  } },
  { id: 'car', place: 'livingroom', name: 'a toy car', draw(c) {
    shape(c, '#3f7fc4', p => { p.moveTo(-25, -4); p.quadraticCurveTo(-18, -30, -4, -30); p.lineTo(12, -30); p.quadraticCurveTo(24, -28, 32, -4); p.closePath(); });
    shape(c, '#cdeef8', p => poly(p, [[-18, -5], [-10, -22], [0, -22], [0, -5]]), null, 2.4); shape(c, '#cdeef8', p => poly(p, [[6, -5], [6, -22], [14, -22], [23, -5]]), null, 2.4);
    shape(c, '#3f7fc4', p => p.roundRect(-46, -6, 92, 26, 10), () => { c.fillStyle = '#ffffff'; c.fillRect(-50, 3, 100, 6); });
    for (const x of [-25, 25]) { oval(c, x, 21, 13, 13, '#33383a', 3); oval(c, x, 21, 5.5, 5.5, '#ffd23f', 2); } oval(c, 42, 1, 4, 5, '#ffe98a', 2);
  } },
  { id: 'yoyo', place: 'livingroom', name: 'a yo-yo', draw(c) {
    c.beginPath(); c.moveTo(8, -12); c.bezierCurveTo(50, -50, -20, -58, 14, -46); c.strokeStyle = '#6b6f6c'; c.lineWidth = 3; c.stroke();
    shape(c, '#e0503f', p => p.ellipse(0, 8, 34, 34, 0, 0, TAU), () => { oval(c, 0, 8, 24, 24, '#ffd23f'); oval(c, 0, 8, 14, 14, '#e0503f'); oval(c, -14, -10, 10, 5, 'rgba(255,255,255,.7)', 0, -.7); }); oval(c, 0, 8, 5, 5, '#fff8e6', 2);
  } },
  { id: 'coin', place: 'store', name: 'a gold coin', draw(c) {
    shape(c, '#e59f22', p => p.ellipse(3, 6, 37, 37, 0, 0, TAU)); shape(c, '#ffd23f', p => p.ellipse(-2, 2, 36, 36, 0, 0, TAU), () => { oval(c, -2, 2, 27, 27, '#f5b92e'); oval(c, -2, 2, 24, 24, '#ffdf6b'); });
    c.save(); c.translate(-2, 2); c.scale(.55, .55); shape(c, '#f5b92e', eggPath, () => CAMO.boards(c, null, '#ffe78f', '#d9921e'), 5); c.restore();
  } },
  // ---- Backyard ----
  { id: 'gnome', place: 'backyard', name: 'a garden gnome', draw(c) {
    shape(c, '#3f7fc4', p => { p.moveTo(-24, 42); p.quadraticCurveTo(-30, 0, 0, -6); p.quadraticCurveTo(30, 0, 24, 42); p.closePath(); }, () => { c.fillStyle = '#5f4029'; c.fillRect(-40, 22, 80, 7); c.fillStyle = '#ffd23f'; c.fillRect(-5, 20, 10, 11); });
    for (const k of [-1, 1]) oval(c, k * 12, 43, 12, 6, '#5f4029', 2.6); oval(c, 0, -8, 15, 12, '#f3c9a4', 2.6);
    shape(c, '#fffdf5', p => { p.moveTo(-17, -6); p.quadraticCurveTo(-16, 20, 0, 26); p.quadraticCurveTo(16, 20, 17, -6); p.quadraticCurveTo(0, 6, -17, -6); }); oval(c, 0, -4, 5, 4, '#ee9a80', 2); for (const k of [-1, 1]) oval(c, k * 7, -11, 2, 2.6, '#2b2b2b');
    shape(c, '#e0503f', p => { p.moveTo(-20, -13); p.quadraticCurveTo(-10, -34, 6, -52); p.quadraticCurveTo(12, -30, 20, -13); p.quadraticCurveTo(0, -21, -20, -13); }, () => { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-14, -50, 9, 50); });
  } },
  { id: 'ladybug', place: 'backyard', name: 'a ladybug', draw(c) {
    for (const k of [-1, 1]) for (const y of [-4, 12, 28]) strokeLine(c, [[k * 26, y], [k * 44, y + 7]], '#2b2b2b', 4);
    oval(c, 0, -26, 20, 16, '#33383a', 3); for (const k of [-1, 1]) { strokeLine(c, [[k * 8, -39], [k * 16, -50]], '#2b2b2b', 3); oval(c, k * 17, -51, 4, 4, '#33383a'); oval(c, k * 8, -30, 5, 6, '#ffffff'); oval(c, k * 8, -29, 2.4, 3.2, '#2b2b2b'); }
    shape(c, '#e0503f', p => p.ellipse(0, 10, 36, 33, 0, 0, TAU), () => { oval(c, -14, -8, 11, 7, '#f58a78', 0, -.5); for (const [x, y, s] of [[-18, 8, 7], [18, 8, 7], [-13, 28, 6], [13, 28, 6], [0, -12, 7]]) oval(c, x, y, s, s, '#33383a'); }); strokeLine(c, [[0, -20], [0, 42]], '#4d1a16', 3);
  } },
  { id: 'kite', place: 'backyard', name: 'a kite', draw(c) {
    c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(26, 34, -30, 44, 6, 54); c.strokeStyle = '#6b6f6c'; c.lineWidth = 3; c.stroke();
    shape(c, '#3f9ad8', p => poly(p, [[0, -52], [34, -16], [0, 28], [-34, -16]]), () => { c.fillStyle = '#ffd23f'; c.fillRect(0, -60, 50, 44); c.fillStyle = '#e0503f'; c.fillRect(-50, -16, 50, 60); c.fillStyle = '#3fae8c'; c.fillRect(0, -16, 50, 60); }); strokeLine(c, [[0, -52], [0, 28]], '#24405a', 2.4); strokeLine(c, [[-34, -16], [34, -16]], '#24405a', 2.4);
    for (const [x, y, col] of [[10, 36, '#f26d9b'], [-8, 44, '#ffb52e']]) shape(c, col, p => { poly(p, [[x, y], [x - 11, y - 6], [x - 11, y + 6]]); poly(p, [[x, y], [x + 11, y - 6], [x + 11, y + 6]]); }, null, 2);
  } },
  { id: 'frog', place: 'backyard', name: 'a frog', draw(c) {
    const g = '#6bb544'; for (const k of [-1, 1]) { shape(c, g, p => p.ellipse(k * 30, 24, 17, 14, k * .5, 0, TAU)); oval(c, k * 32, 39, 15, 5, '#4b9a3e', 2.6); }
    shape(c, g, p => p.ellipse(0, 14, 30, 27, 0, 0, TAU), () => oval(c, 0, 24, 20, 20, '#d9efb0')); for (const k of [-1, 1]) oval(c, k * 17, -34, 12, 12, g, 3); shape(c, g, p => p.ellipse(0, -14, 34, 22, 0, 0, TAU), () => oval(c, -14, -25, 9, 4, light(g, .5)));
    for (const k of [-1, 1]) { oval(c, k * 17, -35, 7.5, 7.5, '#fffdf5', 2); oval(c, k * 17, -34, 3.6, 4.6, '#2b2b2b'); oval(c, k * 24, -9, 5, 3, '#f58fb0'); } c.beginPath(); c.arc(0, -16, 15, .25, Math.PI - .25); c.strokeStyle = '#2f5c26'; c.lineWidth = 3; c.stroke();
  } },
  { id: 'birdhouse', place: 'backyard', name: 'a birdhouse', draw(c) {
    shape(c, '#8fcbe6', p => poly(p, [[-26, 40], [-26, -12], [0, -34], [26, -12], [26, 40]]), () => { c.fillStyle = 'rgba(30,60,90,.16)'; c.fillRect(10, -40, 30, 90); for (const y of [4, 22]) strokeLine(c, [[-30, y], [30, y]], '#5f9fc0', 2); });
    oval(c, 0, 0, 11, 11, '#3a2a26', 3); strokeLine(c, [[0, 19], [0, 27]], '#5f4029', 5); shape(c, '#ffd23f', p => p.ellipse(3, -1, 7, 7, 0, 0, TAU), null, 2); oval(c, 5, -3, 1.6, 2, '#2b2b2b'); shape(c, '#ff8f3a', p => poly(p, [[9, -2], [16, 0], [9, 3]]), null, 1.6);
    shape(c, '#e0503f', p => poly(p, [[-38, -8], [0, -48], [38, -8], [30, 0], [0, -32], [-30, 0]])); oval(c, 0, 41, 32, 5, '#c98d52', 2.6);
  } },
  { id: 'sunflower', place: 'backyard', name: 'a sunflower', draw(c) {
    strokeLine(c, [[0, 2], [0, 44]], '#2f6f38', 9); strokeLine(c, [[0, 2], [0, 44]], '#5fae4a', 5); for (const k of [-1, 1]) shape(c, '#5fae4a', p => { p.moveTo(0, 36); p.quadraticCurveTo(k * 14, 12, k * 34, 20); p.quadraticCurveTo(k * 24, 40, 0, 36); }, null, 2.6);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; oval(c, Math.cos(a) * 24, -18 + Math.sin(a) * 24, 12, 6.5, i % 2 ? '#ffd23f' : '#f5b92e', 2.2, a); } oval(c, 0, -18, 17, 17, '#7a4a2c', 3); for (let i = 0; i < 9; i++) oval(c, Math.cos(i * 2.4) * i * 1.4, -18 + Math.sin(i * 2.4) * i * 1.4, 1.8, 1.8, '#b5793f');
  } },
  // ---- Living room ----
  { id: 'robot', place: 'livingroom', name: 'a robot', draw(c) {
    const m = '#9db4c0'; strokeLine(c, [[0, -38], [0, -50]], '#4a5f6a', 4); oval(c, 0, -51, 5, 5, '#e0503f', 2.4); for (const k of [-1, 1]) { strokeLine(c, [[k * 22, 4], [k * 38, 18]], '#4a5f6a', 11); strokeLine(c, [[k * 22, 4], [k * 38, 18]], m, 6); oval(c, k * 39, 20, 7, 7, '#ffd23f', 2.4); shape(c, m, p => p.roundRect(k * 12 - 8, 30, 16, 14, 3)); }
    shape(c, m, p => p.roundRect(-25, -6, 50, 38, 6), () => { c.fillStyle = light(m, .4); c.fillRect(-30, -6, 60, 6); }); shape(c, '#33505f', p => p.roundRect(-15, 4, 30, 17, 3), null, 2); [['#e0503f', -8], ['#ffd23f', 0], ['#6bb544', 8]].forEach(([col, x]) => oval(c, x, 12, 3, 3, col));
    shape(c, m, p => p.roundRect(-22, -38, 44, 30, 7), () => { c.fillStyle = light(m, .4); c.fillRect(-30, -38, 60, 6); }); for (const k of [-1, 1]) { oval(c, k * 9, -25, 6, 6, '#fff6c8', 2.4); oval(c, k * 9, -25, 2.4, 2.4, '#2b2b2b'); } strokeLine(c, [[-8, -14], [8, -14]], '#33505f', 3.4);
  } },
  { id: 'teapot', place: 'livingroom', name: 'a teapot', draw(c) {
    const t = '#f58fb0'; c.beginPath(); c.ellipse(34, 2, 14, 17, 0, -1.7, 1.7); c.strokeStyle = inkOf(t); c.lineWidth = 11; c.stroke(); c.strokeStyle = t; c.lineWidth = 6; c.stroke(); shape(c, t, p => { p.moveTo(-26, 14); p.quadraticCurveTo(-42, 8, -52, -18); p.lineTo(-42, -20); p.quadraticCurveTo(-36, -6, -24, -6); p.closePath(); });
    shape(c, t, p => p.ellipse(0, 10, 35, 29, 0, 0, TAU), () => { oval(c, 20, 18, 22, 30, dark(t, .14)); blossom(c, -4, 12, 15, '#ffffff', '#ffd23f'); oval(c, -18, -6, 8, 5, light(t, .6), 0, -.6); }); oval(c, 0, 38, 20, 5, dark(t, .15), 2.6); shape(c, t, p => { p.moveTo(-20, -16); p.quadraticCurveTo(0, -36, 20, -16); p.quadraticCurveTo(0, -10, -20, -16); }); oval(c, 0, -32, 6, 6, '#ffd23f', 2.6);
  } },
  { id: 'guitar', place: 'livingroom', name: 'a guitar', draw(c) {
    c.save(); c.rotate(.5); shape(c, '#7a4a2c', p => p.rect(-4, -50, 8, 50)); shape(c, '#5f4029', p => p.roundRect(-7, -58, 14, 14, 3), null, 2.6); for (const k of [-1, 1]) for (const y of [-54, -48]) oval(c, k * 9, y, 2.4, 2.4, '#e8e0c8', 1.4);
    shape(c, '#e08a3a', p => { p.moveTo(0, -8); p.bezierCurveTo(-24, -14, -24, 8, -17, 12); p.bezierCurveTo(-34, 20, -30, 48, 0, 47); p.bezierCurveTo(30, 48, 34, 20, 17, 12); p.bezierCurveTo(24, 8, 24, -14, 0, -8); }, () => oval(c, -14, 2, 5, 9, '#ffc98a', 0, .4)); oval(c, 0, 14, 8.5, 8.5, '#3a2a26', 2.6); shape(c, '#5f4029', p => p.rect(-10, 31, 20, 5), null, 2); for (const x of [-2, 2]) strokeLine(c, [[x, -46], [x, 32]], '#fff6dc', 1.2); c.restore();
  } },
  // ---- Construction site ----
  { id: 'hardhat', place: 'construction', name: 'a hard hat', draw(c) {
    const h = '#f6b92c'; shape(c, h, p => { p.moveTo(-36, 16); p.bezierCurveTo(-38, -44, 38, -44, 36, 16); p.closePath(); }, () => { oval(c, 28, 4, 24, 40, dark(h, .16)); oval(c, -16, -14, 8, 11, light(h, .7), 0, .5); }); for (const x of [-11, 11]) strokeLine(c, [[x * 1.3, 12], [x, -28]], dark(h, .3), 3); shape(c, light(h, .2), p => { p.moveTo(-48, 20); p.quadraticCurveTo(0, 0, 48, 20); p.quadraticCurveTo(50, 30, 38, 30); p.quadraticCurveTo(0, 14, -38, 30); p.quadraticCurveTo(-50, 30, -48, 20); });
  } },
  { id: 'truck', place: 'construction', name: 'a dump truck', draw(c) {
    shape(c, '#9c7147', p => { p.moveTo(-44, -16); p.quadraticCurveTo(-28, -44, -8, -30); p.quadraticCurveTo(4, -38, 10, -16); p.closePath(); }); shape(c, '#f6b92c', p => poly(p, [[-50, -20], [14, -20], [8, 14], [-42, 14]]), () => { c.fillStyle = '#d4951a'; for (const x of [-34, -16, 2]) c.fillRect(x, -20, 5, 40); });
    shape(c, '#e0503f', p => { p.moveTo(14, 20); p.lineTo(14, -24); p.lineTo(34, -24); p.lineTo(46, -2); p.lineTo(46, 20); p.closePath(); }); shape(c, '#cdeef8', p => poly(p, [[20, -18], [31, -18], [39, -3], [20, -3]]), null, 2.2); shape(c, '#4a5158', p => p.rect(-46, 13, 92, 9)); for (const x of [-30, -6, 31]) { oval(c, x, 27, 12, 12, '#33383a', 3); oval(c, x, 27, 5, 5, '#c9d3d3', 1.6); }
  } },
  { id: 'wrench', place: 'construction', name: 'a wrench', draw(c) {
    c.save(); c.rotate(.7); const m = '#aebcc4'; shape(c, m, p => { p.moveTo(-7, 30); p.lineTo(-7, -18); p.quadraticCurveTo(-24, -28, -19, -48); p.lineTo(-8, -38); p.lineTo(8, -38); p.lineTo(19, -48); p.quadraticCurveTo(24, -28, 7, -18); p.lineTo(7, 30); p.closePath(); }, () => { c.fillStyle = light(m, .6); c.fillRect(-7, -20, 4, 60); }); shape(c, m, p => { p.ellipse(0, 38, 15, 15, 0, 0, TAU); }); oval(c, 0, 38, 7, 7, '#5f6d70', 2.4); c.restore();
  } },
  { id: 'cone', place: 'construction', name: 'a traffic cone', draw(c) {
    shape(c, '#d9661f', p => p.roundRect(-38, 30, 76, 12, 4)); shape(c, '#f47c2c', p => { p.moveTo(-26, 32); p.lineTo(-6, -44); p.quadraticCurveTo(0, -50, 6, -44); p.lineTo(26, 32); p.closePath(); }, () => { c.fillStyle = '#fffaf0'; c.fillRect(-40, 4, 80, 14); c.fillRect(-40, -24, 80, 12); c.fillStyle = 'rgba(120,40,10,.22)'; c.fillRect(6, -60, 30, 100); });
  } },
  { id: 'hammer', place: 'construction', name: 'a hammer', draw(c) {
    c.save(); c.rotate(-.6); shape(c, '#d9a866', p => p.roundRect(-6, -26, 12, 76, 5), () => { c.fillStyle = '#e0503f'; c.fillRect(-10, 24, 20, 30); }); shape(c, '#98a8b0', p => { p.moveTo(-30, -44); p.lineTo(14, -44); p.quadraticCurveTo(36, -42, 42, -24); p.quadraticCurveTo(28, -30, 14, -24); p.lineTo(-30, -22); p.closePath(); }, () => { c.fillStyle = '#d3dde1'; c.fillRect(-40, -44, 90, 6); }); shape(c, '#7c8c94', p => p.roundRect(-38, -47, 12, 28, 3)); c.restore();
  } },
  { id: 'lunchbox', place: 'construction', name: 'a lunch box', draw(c) {
    c.beginPath(); c.moveTo(-15, -20); c.bezierCurveTo(-15, -46, 15, -46, 15, -20); c.strokeStyle = '#1d3a5c'; c.lineWidth = 10; c.stroke(); c.strokeStyle = '#c9d3d3'; c.lineWidth = 5; c.stroke(); shape(c, '#3f7fc4', p => { p.moveTo(-42, 36); p.lineTo(-42, 2); p.quadraticCurveTo(-42, -20, -22, -20); p.lineTo(22, -20); p.quadraticCurveTo(42, -20, 42, 2); p.lineTo(42, 36); p.closePath(); }, () => { c.fillStyle = '#7fb0e0'; c.fillRect(-50, -20, 100, 7); c.fillStyle = '#2d629c'; c.fillRect(-50, 7, 100, 4); });
    for (const x of [-22, 22]) shape(c, '#ffd23f', p => p.roundRect(x - 6, 3, 12, 13, 2), null, 2.2); oval(c, 0, 24, 9, 9, '#e0503f', 2.2); shape(c, '#5fae4a', p => p.ellipse(5, 15, 5, 2.6, -.5, 0, TAU), null, 1.6);
  } },
  // ---- Department store ----
  { id: 'shoe', place: 'store', name: 'a fancy shoe', draw(c) {
    const s = '#d9336e'; strokeLine(c, [[36, -14], [40, 38]], inkOf(s), 11); strokeLine(c, [[36, -14], [40, 38]], s, 6); shape(c, s, p => { p.moveTo(42, -34); p.quadraticCurveTo(48, -14, 40, -4); p.quadraticCurveTo(14, 8, -2, 30); p.quadraticCurveTo(-14, 42, -44, 38); p.quadraticCurveTo(-54, 32, -44, 24); p.quadraticCurveTo(-18, 14, 0, -6); p.quadraticCurveTo(16, -22, 28, -20); p.quadraticCurveTo(34, -24, 42, -34); }, () => { c.fillStyle = light(s, .4); oval(c, -20, 22, 14, 4, light(s, .5), 0, -.5); }); blossom(c, -26, 20, 9, '#ffffff', '#ffd23f');
  } },
  { id: 'bag', place: 'store', name: 'a shopping bag', draw(c) {
    c.beginPath(); c.moveTo(-13, -18); c.bezierCurveTo(-13, -50, 13, -50, 13, -18); c.strokeStyle = '#6b4a2c'; c.lineWidth = 5; c.stroke(); for (const [x, y] of [[-14, -32], [2, -36], [15, -30]]) shape(c, '#fffdf5', p => poly(p, [[x - 10, -12], [x, y], [x + 10, -12]]), null, 2.2); shape(c, '#c295e6', p => poly(p, [[-30, -20], [30, -20], [27, 42], [-27, 42]]), () => { c.fillStyle = 'rgba(50,20,80,.15)'; c.fillRect(12, -20, 30, 70); blossom(c, -1, 12, 18, '#fff3b0', '#f26d9b'); });
  } },
  { id: 'crown', place: 'store', name: 'a crown', draw(c) {
    shape(c, '#ffd23f', p => { p.moveTo(-36, 34); p.lineTo(-44, -18); p.lineTo(-20, 4); p.lineTo(0, -32); p.lineTo(20, 4); p.lineTo(44, -18); p.lineTo(36, 34); p.quadraticCurveTo(0, 44, -36, 34); }, () => { c.fillStyle = '#e5a52a'; c.fillRect(-50, 20, 100, 30); oval(c, -26, 8, 4, 12, '#fff3b0', 0, .2); }); [[-44, -20, '#e0503f'], [0, -35, '#3f9ad8'], [44, -20, '#3fae8c']].forEach(([x, y, col]) => oval(c, x, y, 7, 7, col, 2.6)); for (const x of [-20, 0, 20]) oval(c, x, 29, 5, 4, x ? '#f26d9b' : '#ffffff', 2);
  } },
];
const PRIZE_SETS = [['backyard', 'Backyard'], ['livingroom', 'Living room'], ['construction', 'Construction'], ['store', 'Department store']];
const prizeById = id => PRIZES.find(p => p.id === id) || PRIZES[0];
// A prize as a small trophy, about the size of an egg. Finding the same one again turns it from bronze to silver, then gold.
const METALS = [['Bronze', '#cf8a4e'], ['Silver', '#c3ced6'], ['Gold', '#ffd23f']];
function drawTrophy(c, prize, times = 1) {
  const col = METALS[Math.min(3, Math.max(1, times)) - 1][1];
  shape(c, '#7a4a2c', p => p.roundRect(-18, 17, 36, 12, 2.5), () => { c.fillStyle = '#a06a40'; c.fillRect(-20, 17, 40, 3); c.fillStyle = col; c.fillRect(-9, 20.5, 18, 5.5); }, 2);
  shape(c, col, p => { p.moveTo(-15, 17); p.quadraticCurveTo(-13, 11, -5, 11); p.lineTo(5, 11); p.quadraticCurveTo(13, 11, 15, 17); p.closePath(); }, () => { c.fillStyle = light(col, .6); c.fillRect(-9, 10, 5, 8); }, 2);
  c.save(); c.translate(0, -9.5); c.scale(.42, .42); prize.draw(c); c.restore();
}
function drawSandwich(c) {
  shape(c, '#eaf3f5', p => p.ellipse(0, 32, 56, 15, 0, 0, TAU), () => oval(c, 0, 31, 42, 9, '#d3e3e8'));
  const slice = (y, col) => shape(c, col, p => p.roundRect(-42, y, 84, 17, 7), () => { c.fillStyle = light(col, .5); c.fillRect(-36, y + 4, 72, 9); });
  slice(18, '#c98d52');
  shape(c, '#86cb55', p => { p.moveTo(-48, 14); for (let i = 0; i < 8; i++) p.quadraticCurveTo(-42 + i * 12, i % 2 ? 8 : 28, -36 + i * 12, 15); p.lineTo(46, 8); p.lineTo(-46, 8); p.closePath(); }, null, 2.4);
  for (const x of [-25, 0, 25]) { oval(c, x, 5, 17, 8.5, '#ffffff', 2.6); oval(c, x, 4, 8, 4.6, '#ffc02e'); }
  shape(c, '#d79c60', p => { p.moveTo(-43, 0); p.quadraticCurveTo(-52, -32, -24, -30); p.lineTo(24, -30); p.quadraticCurveTo(52, -32, 43, 0); p.closePath(); }, () => oval(c, -14, -23, 20, 4, '#f0c48e'));
}
// Egg number 0 or 1 on its button. `open` runs from 0 (shut) to 1 (open).
function drawChoice(cv, look, inside, open) {
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 300, 300); c.translate(150, 160);
  const half = (top, dx, dy, turn) => { c.save(); c.translate(dx, dy); c.rotate(turn); c.scale(3.5, 3.5); c.beginPath(); c.rect(-40, top ? -40 : 0, 80, 40); c.clip(); drawEgg(c, look); strokeLine(c, [[-22.5, 0], [22.5, 0]], inkOf(look.base), 2.6); c.restore(); };
  if (!open) { c.save(); c.scale(3.5, 3.5); drawEgg(c, look); c.restore(); return; }
  if (inside) {
    half(true, -34 * open, -50 * open, -.75 * open); half(false, 0, 34 * open, 0);
    c.save(); c.translate(20 * open, 10 - 30 * open); c.scale(.5 + .95 * open, .5 + .95 * open); inside.draw(c); c.restore();
  } else { c.save(); c.scale(.6 + 1.5 * open, .6 + 1.5 * open); drawSandwich(c); c.restore(); }
}
