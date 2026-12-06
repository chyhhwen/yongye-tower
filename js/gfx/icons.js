// 16×16 圖示（卡圖、遺物、藥水、意圖、地圖節點）
import { Pix, finish } from './pixel.js';
import { RAMPS } from './palette.js';

const I = {};
const ic = (id, draw) => { I[id] = draw; };
// R = [暗, 中, 亮, 高光]
const blade = (p, x0, y0, x1, y1, R, w = 2) => { p.line(x0, y0, x1, y1, R[2], w); p.line(x0 + 1, y0, x1 + 1, y1, R[1], 1); p.line(x0, y0 - 1, x1 - 1, y1, R[3], 1); };

ic('sword', (p, R) => {
  p.line(3, 12, 12, 3, R[2], 2);
  p.line(4, 13, 13, 4, R[1], 1);
  p.line(3, 11, 11, 3, R[3], 1);
  p.px(13, 2, R[3]);
  p.line(2, 10, 6, 14, 'y', 1).line(3, 10, 6, 13, 'u', 1);
  p.line(1, 14, 3, 12, 'U', 2);
  p.px(1, 15, 'y');
});
ic('greatsword', (p, R) => {
  p.line(4, 11, 13, 2, R[2], 3);
  p.line(5, 12, 14, 3, R[1], 1);
  p.line(4, 10, 12, 2, R[3], 1);
  p.line(1, 9, 7, 15, 'y', 2);
  p.line(0, 15, 3, 12, 'U', 2);
});
ic('dagger', (p, R) => {
  p.poly([[6, 9], [12, 2], [14, 3], [8, 11]], R);
  p.line(7, 9, 12, 3, R[3], 1);
  p.line(4, 8, 8, 12, 'y', 1);
  p.line(2, 14, 5, 11, 'U', 2);
});
ic('daggers', (p, R) => {
  p.poly([[2, 10], [9, 1], [11, 2], [5, 11]], R);
  p.poly([[14, 10], [7, 1], [5, 2], [11, 11]], R);
  p.line(3, 10, 9, 2, R[3], 1).line(13, 10, 7, 2, R[3], 1);
  p.line(1, 9, 5, 13, 'y', 1).line(15, 9, 11, 13, 'y', 1);
  p.line(1, 15, 3, 12, 'U', 2).line(14, 15, 12, 12, 'U', 2);
});
ic('axe', (p, R) => {
  p.line(4, 15, 10, 2, 'u', 2);
  p.poly([[7, 2], [14, 1], [15, 8], [9, 7]], R);
  p.line(14, 2, 15, 7, R[3], 1);
});
ic('claw', (p, R) => {
  for (let i = 0; i < 3; i++) { p.line(3 + i * 4, 2, 7 + i * 4, 14, R[2], 2); p.line(3 + i * 4, 2, 5 + i * 4, 8, R[3], 1); }
});
ic('shield', (p, R) => {
  p.poly([[2, 2], [14, 2], [14, 9], [8, 15], [2, 9]], R);
  p.poly([[5, 4], [11, 4], [11, 9], [8, 12], [5, 9]], R, { flat: 1 });
  p.rect(7, 4, 2, 8, 'y', { shade: 'flat', flat: 0 });
  p.rect(5, 6, 6, 2, 'y', { shade: 'flat', flat: 0 });
});
ic('flame', (p, R) => {
  p.poly([[8, 1], [13, 7], [13, 11], [10, 15], [5, 15], [2, 11], [3, 6], [6, 8]], R);
  p.poly([[8, 6], [11, 10], [10, 14], [6, 14], [5, 11]], R, { flat: 3 });
  p.ell(8, 12, 1.6, 2, 'w', { flat: 0 });
});
ic('snow', (p, R) => {
  for (const [a, b, c, d] of [[8, 1, 8, 15], [1, 8, 15, 8], [3, 3, 13, 13], [13, 3, 3, 13]]) p.line(a, b, c, d, R[2], 1);
  for (const [x, y] of [[8, 1], [8, 15], [1, 8], [15, 8]]) p.px(x, y, R[3]);
  p.ell(8, 8, 2, 2, R, { flat: 3 });
});
ic('bolt', (p, R) => {
  p.poly([[9, 0], [3, 9], [8, 9], [6, 16], [13, 6], [8, 6], [11, 0]], R);
  p.line(9, 1, 5, 8, R[3], 1);
});
ic('star', (p, R) => {
  p.poly([[8, 0], [10, 6], [16, 6], [11, 10], [13, 16], [8, 12], [3, 16], [5, 10], [0, 6], [6, 6]], R);
  p.px(7, 6, R[3]).px(6, 7, R[3]);
});
ic('orb', (p, R) => {
  p.ell(8, 8, 6.5, 6.5, R, { dither: true });
  p.px(5, 5, 'w').px(6, 4, 'w');
});
ic('heart', (p, R) => {
  p.ell(5, 6, 3.6, 3.6, R).ell(11, 6, 3.6, 3.6, R);
  p.poly([[1.5, 7], [14.5, 7], [8, 14.5]], R);
  p.px(4, 4, R[3]).px(3, 5, R[3]);
});
ic('skull', (p, R) => {
  p.ell(8, 7, 6, 5.5, R);
  p.rect(5, 11, 6, 3, R, { shade: 'box' });
  p.ell(5.5, 7.5, 1.6, 1.8, 'k', { flat: 0 }).ell(10.5, 7.5, 1.6, 1.8, 'k', { flat: 0 });
  p.px(8, 10, 'k').px(6, 13, 'k').px(8, 13, 'k').px(10, 13, 'k');
});
ic('eye', (p, R) => {
  p.poly([[0, 8], [5, 3], [11, 3], [16, 8], [11, 13], [5, 13]], ['G', 'l', 'w', 'w']);
  p.ell(8, 8, 3.6, 3.6, R, { flat: 2 });
  p.ell(8, 8, 1.6, 1.6, 'k', { flat: 0 });
  p.px(7, 7, 'w');
});
ic('book', (p, R) => {
  p.rect(2, 2, 12, 13, R, { shade: 'box' });
  p.rect(4, 2, 9, 11, 'sand', { shade: 'flat', flat: 2 });
  p.rect(3, 2, 1, 13, R, { shade: 'flat', flat: 0 });
  p.line(6, 5, 11, 5, 'u').line(6, 7, 11, 7, 'u').line(6, 9, 10, 9, 'u');
  p.rect(4, 13, 10, 1, 'sand', { shade: 'flat', flat: 1 });
});
ic('scroll', (p, R) => {
  p.rect(3, 3, 10, 10, 'sand', { shade: 'box' });
  p.rect(2, 1, 12, 3, R, { shade: 'cyl' }).rect(2, 12, 12, 3, R, { shade: 'cyl' });
  p.line(5, 6, 11, 6, 'u').line(5, 8, 10, 8, 'u').line(5, 10, 11, 10, 'u');
});
ic('potion', (p, R) => {
  p.rect(6, 1, 4, 2, 'brown', { shade: 'box' });
  p.rect(6, 3, 4, 3, ['g', 'G', 'l', 'w'], { shade: 'cyl' });
  p.ell(8, 10.5, 5.5, 5, R, { dither: true });
  p.ell(8, 8.5, 4.5, 2, ['g', 'G', 'l', 'w'], { clip: (x, y) => y <= 8 });
  p.px(5, 9, 'w').px(5, 10, 'w');
});
ic('coin', (p, R) => {
  p.ell(8, 8, 6.5, 6.5, R);
  p.ell(8, 8, 4, 4, R, { flat: 1 });
  p.rect(7, 5, 2, 6, R, { shade: 'flat', flat: 3 });
});
ic('gem', (p, R) => {
  p.poly([[4, 2], [12, 2], [15, 6], [8, 15], [1, 6]], R);
  p.poly([[4, 2], [8, 2], [6, 6], [1, 6]], R, { flat: 3 });
  p.line(1, 6, 15, 6, R[1]);
  p.line(6, 6, 8, 14, R[1]);
});
ic('ring', (p, R) => {
  p.ell(8, 10, 5.5, 5, R);
  p.ell(8, 10, 3, 2.6, 'k', { flat: 0 });
  p.erase((x, y) => ((x + 0.5 - 8) / 3) ** 2 + ((y + 0.5 - 10) / 2.6) ** 2 <= 1);
  p.poly([[5, 4], [11, 4], [8, 0]], ['b', 'B', 'c', 'w']);
});
ic('feather', (p, R) => {
  p.poly([[14, 0], [15, 5], [11, 10], [6, 13], [3, 12], [4, 7], [8, 3]], R);
  p.line(14, 1, 2, 14, R[0], 1);
  p.pxs([[10, 3], [8, 5], [6, 7], [12, 6], [10, 8]], R[3]);
});
ic('bread', (p, R) => {
  p.ell(8, 9, 7, 5, R);
  p.ell(8, 8, 6, 3.5, R, { flat: 2 });
  p.line(4, 7, 6, 9, R[0]).line(7, 6, 9, 8, R[0]).line(10, 6, 12, 8, R[0]);
});
ic('bag', (p, R) => {
  p.ell(8, 10, 6.5, 5.5, R, { dither: true });
  p.poly([[5, 2], [11, 2], [10, 6], [6, 6]], R);
  p.rect(5, 5, 6, 1, 'y', { shade: 'flat', flat: 2 });
  p.px(8, 10, R[3]);
});
ic('lantern', (p, R) => {
  p.line(8, 0, 8, 2, 'n');
  p.rect(4, 2, 8, 2, 'grey', { shade: 'box' });
  p.rect(4, 4, 8, 9, R, { shade: 'cyl' });
  p.rect(6, 5, 4, 7, 'yellow', { shade: 'flat', flat: 3 });
  p.ell(8, 9, 1.4, 2, 'w', { flat: 0 });
  p.rect(3, 13, 10, 2, 'grey', { shade: 'box' });
});
ic('candle', (p, R) => {
  p.rect(5, 6, 6, 9, R, { shade: 'cyl' });
  p.poly([[8, 0], [10, 4], [8, 6], [6, 4]], 'fire');
  p.px(8, 4, 'w');
  p.ell(8, 15, 6, 1.2, 'grey', { flat: 1 });
});
ic('hourglass', (p, R) => {
  p.rect(2, 1, 12, 2, 'brown', { shade: 'box' }).rect(2, 13, 12, 2, 'brown', { shade: 'box' });
  p.poly([[4, 3], [12, 3], [9, 8], [12, 13], [4, 13], [7, 8]], ['G', 'l', 'w', 'w'], { flat: 1 });
  p.poly([[5, 4], [11, 4], [8, 7]], R);
  p.poly([[8, 10], [11, 12.5], [5, 12.5]], R);
});
ic('crown', (p, R) => {
  p.poly([[1, 13], [1, 4], [5, 8], [8, 2], [11, 8], [15, 4], [15, 13]], R);
  p.rect(1, 11, 15, 3, R, { shade: 'box' });
  p.px(8, 6, 'r').px(4, 11, 'c').px(8, 11, 'r').px(12, 11, 'c');
});
ic('bell', (p, R) => {
  p.poly([[5, 4], [11, 4], [13, 12], [3, 12]], R);
  p.ell(8, 5, 3.5, 3, R);
  p.rect(2, 12, 12, 2, R, { shade: 'box' });
  p.ell(8, 14.5, 1.6, 1.4, 'U');
  p.px(6, 5, R[3]).px(5, 7, R[3]);
});
ic('drum', (p, R) => {
  p.rect(2, 5, 12, 9, R, { shade: 'cyl' });
  p.ell(8, 5, 6, 2.5, 'sand', { flat: 2 });
  for (let x = 3; x < 14; x += 3) p.line(x, 7, x + 2, 12, 'y');
  p.line(11, 0, 14, 3, 'u', 1).line(3, 1, 6, 3, 'u', 1);
});
ic('fang', (p, R) => {
  p.poly([[3, 2], [8, 2], [6, 14]], R);
  p.poly([[9, 2], [14, 2], [11, 11]], R);
  p.line(2, 2, 15, 2, 'brown', 1);
});
ic('wing', (p, R) => {
  p.poly([[2, 14], [3, 5], [8, 1], [15, 1], [13, 5], [15, 6], [11, 10], [13, 11], [7, 14]], R);
  p.line(3, 13, 12, 3, R[1]);
});
ic('moon', (p, R) => {
  p.ell(8, 8, 6.5, 6.5, R);
  p.ell(11, 6, 5, 5, 'k', { flat: 0 });
  p.erase((x, y) => ((x + 0.5 - 11) / 5) ** 2 + ((y + 0.5 - 6) / 5) ** 2 <= 1);
});
ic('sun', (p, R) => {
  for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; p.line(8 + Math.cos(t) * 5, 8 + Math.sin(t) * 5, 8 + Math.cos(t) * 7.5, 8 + Math.sin(t) * 7.5, R[2], 1); }
  p.ell(8, 8, 4.5, 4.5, R);
  p.px(6, 6, 'w');
});
ic('cloud', (p, R) => {
  p.ell(5, 10, 4, 3.5, R).ell(10, 8, 5, 4.5, R).ell(12, 11, 3.5, 3, R);
  p.rect(3, 11, 11, 3, R, { shade: 'flat', flat: 2 });
});
ic('cape', (p, R) => {
  p.poly([[4, 1], [12, 1], [15, 15], [10, 13], [8, 15], [6, 13], [1, 15]], R, { deep: true });
  p.rect(4, 1, 8, 2, 'y', { shade: 'flat', flat: 2 });
});
ic('hammer', (p, R) => {
  p.line(4, 15, 9, 5, 'u', 2);
  p.poly([[6, 1], [14, 5], [11, 10], [3, 6]], R);
  p.line(6, 2, 13, 5, R[3]);
});
ic('gear', (p, R) => {
  for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; p.rect(Math.round(8 + Math.cos(t) * 6) - 1, Math.round(8 + Math.sin(t) * 6) - 1, 2, 2, R, { shade: 'flat', flat: 1 }); }
  p.ell(8, 8, 5, 5, R);
  p.ell(8, 8, 2, 2, 'k', { flat: 0 });
});
ic('mask', (p, R) => {
  p.ell(8, 8, 7, 6.5, R);
  p.ell(5, 7, 2, 1.5, 'k', { flat: 0 }).ell(11, 7, 2, 1.5, 'k', { flat: 0 });
  p.line(5, 12, 11, 12, R[0]);
  p.px(8, 3, R[3]);
});
ic('cup', (p, R) => {
  p.poly([[2, 2], [14, 2], [12, 8], [4, 8]], R);
  p.rect(7, 8, 2, 4, R, { shade: 'flat', flat: 1 });
  p.rect(4, 12, 8, 2, R, { shade: 'box' });
  p.rect(3, 2, 10, 1, 'R', { shade: 'flat' });
  p.px(4, 4, R[3]);
});
ic('leaf', (p, R) => {
  p.poly([[2, 14], [3, 6], [9, 1], [15, 1], [14, 8], [8, 13]], R);
  p.line(3, 13, 13, 3, R[0]);
});
ic('mushroom', (p, R) => {
  p.rect(6, 8, 4, 7, 'sand', { shade: 'cyl' });
  p.ell(8, 7, 7, 5, R, { clip: (x, y) => y <= 8 });
  p.px(5, 4, 'w').px(10, 3, 'w').px(12, 6, 'w');
});
ic('horn', (p, R) => {
  p.poly([[1, 10], [10, 4], [15, 1], [15, 9], [9, 10], [3, 14]], R);
  p.ell(15, 5, 1.4, 4, R, { flat: 0 });
  p.line(1, 10, 3, 14, 'y');
});
ic('fist', (p, R) => {
  p.rect(4, 8, 9, 7, R, { shade: 'box' });
  for (let i = 0; i < 4; i++) p.ell(5.5 + i * 2.2, 5.5, 1.5, 2.6, R);
  p.poly([[2, 8], [7, 8], [8, 11], [3, 12]], R);
  p.line(3, 11, 7, 10, R[1]);
  p.rect(5, 14, 7, 2, 'brown', { shade: 'box' });
});
ic('drop', (p, R) => {
  p.poly([[8, 1], [12, 8], [4, 8]], R);
  p.ell(8, 10, 4.5, 4.5, R);
  p.px(6, 9, 'w').px(6, 10, 'w');
});
ic('knife', (p, R) => {
  p.poly([[4, 10], [13, 2], [14, 3], [7, 12]], R);
  p.line(5, 10, 13, 3, R[3]);
  p.line(2, 14, 5, 11, 'U', 2);
});
ic('spiral', (p, R) => {
  let px = 8; let py = 8;
  for (let t = 0; t < 14; t += 0.12) {
    const r = t * 0.5;
    const x = 8 + Math.cos(t) * r; const y = 8 + Math.sin(t) * r;
    p.line(px, py, x, y, t > 10 ? R[3] : R[2], 1);
    px = x; py = y;
  }
});
ic('crest', (p, R) => {
  p.poly([[8, 0], [15, 4], [13, 12], [8, 16], [3, 12], [1, 4]], ['U', 'u', 'y', 'Y']);
  p.ell(8, 8, 3.6, 3.6, R);
  p.px(7, 7, 'w');
});
ic('astrolabe', (p, R) => {
  p.ell(8, 8, 7, 7, R);
  p.ell(8, 8, 5, 5, 'navy', { flat: 1 });
  p.line(3, 8, 13, 8, R[2]).line(8, 3, 8, 13, R[2]);
  p.px(10, 5, 'Y').px(5, 10, 'Y').px(8, 8, 'w');
});
ic('shell', (p, R) => {
  p.ell(8, 10, 7, 5.5, R, { clip: (x, y) => y <= 12 });
  for (let i = 0; i < 4; i++) p.line(8, 14, 2 + i * 4, 6, R[0]);
  p.rect(6, 13, 4, 2, R, { shade: 'box' });
});
ic('medal', (p, R) => {
  p.poly([[4, 0], [7, 0], [9, 6], [6, 6]], 'red').poly([[12, 0], [9, 0], [7, 6], [10, 6]], 'blue');
  p.ell(8, 10.5, 4.8, 4.8, R);
  p.poly([[8, 7], [9, 10], [11, 10], [9, 12], [10, 14], [8, 12.5], [6, 14], [7, 12], [5, 10], [7, 10]], ['u', 'y', 'Y', 'w'], { flat: 3 });
});
ic('watch', (p, R) => {
  p.rect(7, 0, 2, 2, R, { shade: 'flat' });
  p.ell(8, 9, 6.5, 6.5, R);
  p.ell(8, 9, 4.6, 4.6, 'white', { flat: 3 });
  p.line(8, 9, 8, 6, 'k').line(8, 9, 10, 10, 'k');
});
ic('ribbon', (p, R) => {
  p.poly([[8, 7], [1, 2], [1, 11]], R).poly([[8, 7], [15, 2], [15, 11]], R);
  p.poly([[7, 8], [4, 15], [6, 15], [8, 10], [10, 15], [12, 15], [9, 8]], R);
  p.ell(8, 7, 2, 2, R, { flat: 3 });
});
ic('egg', (p, R) => {
  p.ell(8, 9, 5.5, 6.8, R, { dither: true });
  p.line(4, 9, 6, 7, 'y').line(6, 7, 8, 10, 'y').line(8, 10, 11, 7, 'y');
  p.px(6, 5, 'w');
});
ic('scales', (p, R) => {
  p.line(8, 1, 8, 14, R[1], 1);
  p.line(2, 4, 14, 4, R[2], 1);
  p.poly([[0, 9], [5, 9], [4, 11], [1, 11]], R).poly([[11, 9], [16, 9], [15, 11], [12, 11]], R);
  p.line(2, 4, 1, 9, R[1]).line(2, 4, 4, 9, R[1]).line(14, 4, 12, 9, R[1]).line(14, 4, 15, 9, R[1]);
  p.rect(5, 14, 7, 2, R, { shade: 'box' });
});
ic('chest', (p, R) => {
  p.rect(1, 6, 14, 9, ['v', 'U', 'u', 'T'], { shade: 'box' });
  p.poly([[1, 7], [2, 2], [14, 2], [15, 7]], ['v', 'U', 'u', 'T']);
  p.rect(1, 6, 14, 2, R, { shade: 'flat', flat: 2 });
  p.rect(7, 7, 2, 3, R, { shade: 'flat', flat: 3 });
});
ic('mirror', (p, R) => {
  p.ell(8, 7, 6, 6.5, ['U', 'u', 'y', 'Y']);
  p.ell(8, 7, 4.4, 5, R, { flat: 2 });
  p.line(6, 4, 5, 7, 'w');
  p.rect(7, 13, 2, 3, ['U', 'u', 'y', 'Y'], { shade: 'flat' });
});
ic('up', (p, R) => {
  p.poly([[8, 1], [15, 8], [11, 8], [11, 15], [5, 15], [5, 8], [1, 8]], R);
});
ic('down', (p, R) => {
  p.poly([[8, 15], [15, 8], [11, 8], [11, 1], [5, 1], [5, 8], [1, 8]], R);
});
ic('zzz', (p, R) => {
  p.rows(1, 2, ['333333', '....3.', '...3..', '..3...', '.3....', '333333'].map((r) => r.replace(/3/g, R[2])));
  p.rows(9, 9, ['3333', '..3.', '.3..', '3333'].map((r) => r.replace(/3/g, R[3])));
});
ic('question', (p, R) => {
  p.rows(3, 1, ['.33333.', '33...33', '.....33', '....33.', '...33..', '...33..', '.......', '...33..', '...33..'].map((r) => r.replace(/3/g, R[2])));
});
ic('bang', (p, R) => {
  p.poly([[6, 1], [11, 1], [10, 10], [7, 10]], R);
  p.ell(8.5, 13.5, 2, 2, R);
});
ic('campfire', (p, R) => {
  p.line(2, 14, 14, 11, 'u', 2).line(2, 11, 14, 14, 'U', 2);
  p.poly([[8, 1], [12, 7], [12, 10], [9, 12], [6, 12], [4, 10], [4, 6], [6, 7]], 'fire');
  p.poly([[8, 6], [10, 9], [9, 11], [7, 11], [6, 9]], 'yellow', { flat: 3 });
});
ic('door', (p, R) => {
  p.rect(3, 2, 10, 13, R, { shade: 'box' });
  p.ell(8, 3, 5, 2.5, R, { clip: (x, y) => y <= 3 });
  p.rect(5, 4, 6, 11, 'k', { shade: 'flat' });
  p.px(9, 10, 'y');
});

// ---------------- 繪製與快取 ----------------
const urlCache = new Map();
export function iconPix(spec) {
  const [name, rampName] = spec.split(':');
  const draw = I[name];
  if (!draw) return null;
  const R = RAMPS[rampName || 'grey'] || RAMPS.grey;
  const p = new Pix(16, 16);
  draw(p, R);
  return finish(p);
}
export function iconURL(spec) {
  if (!spec) return '';
  if (urlCache.has(spec)) return urlCache.get(spec);
  const pix = iconPix(spec);
  const u = pix ? pix.toCanvas(1).toDataURL() : '';
  urlCache.set(spec, u);
  return u;
}
export const ICON_IDS = Object.keys(I);

// 意圖圖示
export const INTENT_ICON = {
  attack: 'sword:red', attackDebuff: 'sword:purple', attackDefend: 'sword:blue', attackBuff: 'sword:orange',
  defend: 'shield:blue', defendBuff: 'shield:orange', buff: 'up:red', debuff: 'drop:purple', summon: 'skull:white',
  charge: 'bang:yellow', sleep: 'zzz:white', unknown: 'question:white', stun: 'star:yellow', heal: 'heart:green',
};
// 地圖節點圖示
export const NODE_ICON = {
  monster: 'sword:grey', elite: 'skull:red', rest: 'campfire:orange', shop: 'coin:yellow', event: 'question:cyan',
  treasure: 'chest:yellow', boss: 'crown:red',
};
