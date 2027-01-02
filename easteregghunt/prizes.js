// What is inside the two eggs at the end of a level. Each picture is about 100 across, centered on 0,0.
'use strict';
const PRIZES = [
  { name: 'a rubber duck', draw(c) {
    shape(c, '#ffd23f', p => { p.moveTo(-42, 2); p.quadraticCurveTo(-52, -22, -30, -12); p.quadraticCurveTo(-10, -6, 0, -8); p.lineTo(34, -6); p.quadraticCurveTo(46, 38, 0, 38); p.quadraticCurveTo(-40, 38, -42, 2); }, () => oval(c, 10, 40, 46, 16, '#eda52a'));
    shape(c, '#ff8f3a', p => { p.moveTo(36, -30); p.quadraticCurveTo(58, -32, 56, -22); p.quadraticCurveTo(48, -14, 34, -18); p.closePath(); });
    shape(c, '#ffd23f', p => p.ellipse(18, -26, 23, 22, 0, 0, TAU), () => oval(c, 9, -36, 9, 6, '#fff0a8'));
    oval(c, 26, -31, 3.6, 4.6, '#2b2b2b'); shape(c, '#f5bb33', p => p.ellipse(-8, 12, 20, 11, -.2, 0, TAU));
  } },
  { name: 'a chocolate rabbit', draw(c) {
    const col = '#8a5233';
    for (const [x, a] of [[-10, -.15], [11, .15]]) { c.save(); c.translate(x, -20); c.rotate(a); shape(c, col, p => p.ellipse(0, -18, 8, 21, 0, 0, TAU), () => oval(c, 0, -17, 3.5, 14, '#a86a45')); c.restore(); }
    shape(c, col, p => p.ellipse(0, 24, 27, 24, 0, 0, TAU), () => oval(c, -10, 16, 8, 11, '#a86a45')); shape(c, col, p => p.ellipse(0, -10, 21, 19, 0, 0, TAU), () => oval(c, -8, -18, 7, 5, '#a86a45'));
    oval(c, -7, -11, 2.4, 3.2, '#fff8e6'); oval(c, 8, -11, 2.4, 3.2, '#fff8e6');
    shape(c, '#f26d9b', p => { p.moveTo(0, 8); p.lineTo(-20, 0); p.lineTo(-20, 17); p.closePath(); p.moveTo(0, 8); p.lineTo(20, 0); p.lineTo(20, 17); p.closePath(); }); oval(c, 0, 8, 5, 5, '#f26d9b', 2.5);
  } },
  { name: 'a pile of jelly beans', draw(c) {
    [[-30, 28, '#e0503f', .3], [0, 31, '#3fae8c', -.2], [30, 27, '#ffb52e', -.5], [-17, 9, '#b678e0', -.5], [15, 9, '#f26d9b', .4], [0, -11, '#3f9ad8', .1]].forEach(([x, y, col, a]) => { c.save(); c.translate(x, y); c.rotate(a); shape(c, col, p => { p.moveTo(-17, 0); p.bezierCurveTo(-20, -15, 20, -15, 18, 0); p.bezierCurveTo(16, 15, 8, 8, 0, 7); p.bezierCurveTo(-8, 8, -15, 13, -17, 0); }, () => oval(c, -6, -6, 6, 2.8, light(col, .7))); c.restore(); });
  } },
  { name: 'a toy car', draw(c) {
    shape(c, '#3f7fc4', p => { p.moveTo(-25, -4); p.quadraticCurveTo(-18, -30, -4, -30); p.lineTo(12, -30); p.quadraticCurveTo(24, -28, 32, -4); p.closePath(); });
    shape(c, '#cdeef8', p => poly(p, [[-18, -5], [-10, -22], [0, -22], [0, -5]]), null, 2.4); shape(c, '#cdeef8', p => poly(p, [[6, -5], [6, -22], [14, -22], [23, -5]]), null, 2.4);
    shape(c, '#3f7fc4', p => p.roundRect(-46, -6, 92, 26, 10), () => { c.fillStyle = '#ffffff'; c.fillRect(-50, 3, 100, 6); });
    for (const x of [-25, 25]) { oval(c, x, 21, 13, 13, '#33383a', 3); oval(c, x, 21, 5.5, 5.5, '#ffd23f', 2); } oval(c, 42, 1, 4, 5, '#ffe98a', 2);
  } },
  { name: 'a yo-yo', draw(c) {
    c.beginPath(); c.moveTo(8, -12); c.bezierCurveTo(50, -50, -20, -58, 14, -46); c.strokeStyle = '#6b6f6c'; c.lineWidth = 3; c.stroke();
    shape(c, '#e0503f', p => p.ellipse(0, 8, 34, 34, 0, 0, TAU), () => { oval(c, 0, 8, 24, 24, '#ffd23f'); oval(c, 0, 8, 14, 14, '#e0503f'); oval(c, -14, -10, 10, 5, 'rgba(255,255,255,.7)', 0, -.7); }); oval(c, 0, 8, 5, 5, '#fff8e6', 2);
  } },
  { name: 'a gold coin', draw(c) {
    shape(c, '#e59f22', p => p.ellipse(3, 6, 37, 37, 0, 0, TAU)); shape(c, '#ffd23f', p => p.ellipse(-2, 2, 36, 36, 0, 0, TAU), () => { oval(c, -2, 2, 27, 27, '#f5b92e'); oval(c, -2, 2, 24, 24, '#ffdf6b'); });
    c.save(); c.translate(-2, 2); c.scale(.55, .55); shape(c, '#f5b92e', eggPath, () => CAMO.boards(c, null, '#ffe78f', '#d9921e'), 5); c.restore();
  } },
];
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
