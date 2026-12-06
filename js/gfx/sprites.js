// 角色與魔物像素圖（全部以程式繪製）
import { Pix, finish } from './pixel.js';

const D = {};
const def = (id, w, h, draw, o = {}) => { D[id] = { w, h, draw, ...o }; };
const eye = (p, x, y, c = 'k', hl = 'w') => { p.px(x, y, c).px(x, y + 1, c); if (hl) p.px(x, y, hl === true ? 'w' : hl); };

// ================= 英雄 =================
def('knight', 32, 32, (p) => {
  // 披風
  p.poly([[8, 13], [14, 13], [15, 28], [5, 29], [6, 20]], 'red', { deep: true });
  // 腿
  p.rect(11, 23, 4, 6, 'steel', { shade: 'cyl' });
  p.rect(16, 23, 4, 6, 'steel', { shade: 'cyl' });
  p.rect(10, 28, 5, 2, 'brown').rect(16, 28, 5, 2, 'brown');
  // 身體
  p.rect(10, 14, 11, 10, 'steel', { shade: 'cyl' });
  p.rect(10, 21, 11, 2, 'brown', { shade: 'flat', flat: 1 });
  p.px(15, 21, 'y').px(15, 22, 'y');
  p.ell(15.5, 17, 2.2, 2, 'fire', { flat: 2 });
  p.px(15, 16, 'Y');
  // 肩甲
  p.ell(11, 15, 3.2, 2.6, 'steel');
  p.ell(20, 15, 3, 2.6, 'steel');
  // 頭
  p.ell(15.5, 9, 6, 5.8, 'skin');
  // 頭髮（紅）
  p.ell(14.5, 6.5, 6.6, 4.2, 'red', { clip: (x, y) => y <= 7 || x < 12 });
  p.poly([[8.5, 6], [12, 6], [11, 15], [8, 13]], 'red');
  p.poly([[17, 3.5], [21.5, 6], [21, 8], [18, 6.5]], 'red');
  p.px(13, 3, 's').px(14, 3, 's').px(12, 4, 's');
  // 臉
  eye(p, 17, 9);
  eye(p, 20, 9);
  p.px(18, 12, 'E').px(19, 12, 'E');
  p.px(21, 11, 's');
  // 手與劍
  p.ell(23, 19, 2, 2, 'steel');
  p.line(24, 17, 30, 3, 'l', 2);
  p.line(25, 17, 30, 5, 'G', 1);
  p.line(24, 14, 28, 6, 'w', 1);
  p.rect(21, 17, 6, 2, 'gold', { shade: 'flat', flat: 2 });
  p.px(23, 20, 'U').px(22, 21, 'U');
  p.px(29, 4, 'Y').px(28, 7, 'y');
});

def('mage', 32, 32, (p) => {
  // 長袍
  p.poly([[10, 14], [21, 14], [24, 29], [7, 29]], 'blue', { deep: true });
  p.poly([[13, 14], [18, 14], [19, 29], [12, 29]], 'navy', { flat: 2 });
  p.rect(10, 20, 12, 2, 'gold', { shade: 'flat', flat: 2 });
  p.px(15, 20, 'Y');
  // 星星點綴
  p.px(9, 26, 'c').px(22, 25, 'c').px(11, 23, 'Y');
  // 頭
  p.ell(15.5, 11, 5.6, 5.2, 'skin');
  // 頭髮（米色短髮）
  p.ell(15, 9, 6, 3.4, 'sand', { clip: (x, y) => y <= 9 });
  p.px(10, 10, 'T').px(10, 11, 'T').px(21, 10, 'T');
  // 帽子
  p.poly([[7, 8], [25, 8], [22, 10], [10, 10]], 'blue');
  p.poly([[11, 8], [20, 8], [17, -1], [21, -2], [14, 3]], 'blue');
  p.rect(11, 6, 10, 2, 'gold', { shade: 'flat', flat: 2 });
  p.px(17, 1, 'Y').px(16, 6, 'Y');
  // 臉
  eye(p, 14, 12);
  eye(p, 18, 12);
  p.px(16, 15, 'E');
  p.px(12, 14, 's').px(20, 14, 's');
  // 法杖
  p.line(25, 9, 25, 30, 'u', 1);
  p.line(26, 9, 26, 30, 'U', 1);
  p.ell(25.5, 6, 2.6, 2.6, 'cyan');
  p.px(24, 5, 'w');
  p.ell(22, 18, 2, 1.8, 'skin');
});

def('rogue', 32, 32, (p) => {
  // 圍巾
  p.poly([[9, 15], [13, 15], [6, 22], [4, 20]], 'purple');
  // 腿
  p.rect(12, 23, 3, 6, 'dark', { shade: 'cyl' });
  p.rect(17, 23, 3, 6, 'dark', { shade: 'cyl' });
  p.rect(11, 28, 4, 2, 'brown').rect(17, 28, 4, 2, 'brown');
  // 身體
  p.poly([[10, 14], [22, 14], [21, 24], [11, 24]], 'violet', { deep: true });
  p.rect(11, 20, 11, 2, 'brown', { shade: 'flat', flat: 2 });
  p.px(14, 20, 'G').px(18, 21, 'G');
  p.ell(16, 15, 6, 2.2, 'purple');
  // 頭
  p.ell(16, 9, 5.6, 5.4, 'skin');
  // 兜帽
  p.ell(15.5, 7.5, 7, 6, 'violet', { clip: (x, y) => y <= 7 || x <= 11 || (x >= 21 && y <= 10) });
  p.poly([[8, 6], [11, 7], [11, 14], [8, 13]], 'violet');
  // 銀髮瀏海
  p.poly([[12, 5], [21, 5], [20, 8], [17, 7], [14, 9], [12, 8]], 'white');
  // 臉
  eye(p, 16, 10, 'k', 'M');
  eye(p, 19, 10, 'k', 'M');
  p.px(17, 13, 'E');
  // 匕首
  p.ell(23, 20, 1.8, 1.8, 'skin');
  p.line(24, 19, 29, 14, 'l', 1);
  p.line(24, 20, 29, 15, 'G', 1);
  p.px(23, 18, 'y').px(25, 21, 'y');
  p.ell(9.5, 20, 1.6, 1.6, 'skin');
  p.line(8, 21, 5, 26, 'l', 1);
});

// ================= NPC =================
def('storyteller', 32, 32, (p) => {
  p.poly([[9, 13], [22, 13], [24, 30], [7, 30]], 'brown', { deep: true });
  p.poly([[14, 13], [17, 13], [18, 30], [13, 30]], 'wood', { flat: 2 });
  p.ell(15.5, 9, 5.2, 5.2, 'skin');
  // 白髮白鬍
  p.ell(15.5, 6.5, 5.6, 3, 'white', { clip: (x, y) => y <= 7 });
  p.poly([[11, 10], [20, 10], [19, 16], [15.5, 18], [12, 16]], 'white');
  p.px(13, 9, 'k').px(18, 9, 'k');
  p.rect(13, 11, 6, 1, 'G', { shade: 'flat', flat: 0 });
  // 提燈
  p.line(23, 13, 23, 18, 'K', 1);
  p.rect(21, 18, 5, 6, 'gold', { shade: 'flat', flat: 1 });
  p.rect(22, 19, 3, 4, 'yellow', { shade: 'flat', flat: 2 });
  p.px(23, 20, 'w');
  p.ell(21, 16, 1.6, 1.6, 'skin');
  // 書
  p.rect(8, 19, 5, 6, 'red', { shade: 'box' });
  p.rect(9, 20, 3, 4, 'sand', { shade: 'flat', flat: 2 });
}, { glow: '#feae34' });

def('cat', 32, 32, (p) => {
  // 背包
  p.rect(5, 8, 12, 15, 'brown', { shade: 'box' });
  p.rect(6, 11, 10, 2, 'gold', { shade: 'flat', flat: 1 });
  p.ell(11, 7, 6, 3, 'brown');
  // 身體
  p.ell(18, 22, 7, 7, 'dark');
  p.ell(18, 24, 3.5, 4, 'stone', { flat: 1 });
  // 頭
  p.ell(19, 12, 7, 6, 'dark');
  p.poly([[12, 9], [14, 2], [17, 7]], 'dark');
  p.poly([[21, 7], [24, 2], [26, 9]], 'dark');
  p.px(14, 5, 'M').px(24, 5, 'M');
  // 眼睛（黃）
  p.rect(15, 11, 2, 2, 'Y', { shade: 'flat', flat: 0 }).px(16, 11, 'k').px(16, 12, 'k');
  p.rect(21, 11, 2, 2, 'Y', { shade: 'flat', flat: 0 }).px(22, 11, 'k').px(22, 12, 'k');
  p.px(19, 14, 's');
  p.px(18, 15, 'n').px(20, 15, 'n');
  // 尾巴
  p.line(25, 26, 29, 20, 'K', 2);
  p.px(29, 19, 'K');
  // 腳
  p.ell(15, 29, 2, 1.4, 'dark').ell(21, 29, 2, 1.4, 'dark');
});

def('lia', 32, 32, (p) => {
  // 洋裝
  p.poly([[12, 15], [20, 15], [23, 28], [9, 28]], 'white', { deep: true });
  p.rect(12, 15, 8, 3, 'red', { shade: 'box' });
  // 腿
  p.rect(13, 28, 2, 2, 'skin', { shade: 'flat' }).rect(17, 28, 2, 2, 'skin', { shade: 'flat' });
  // 頭
  p.ell(16, 10, 5.4, 5.2, 'skin');
  // 頭髮（棕色長髮）
  p.ell(16, 8, 6.2, 4, 'brown', { clip: (x, y) => y <= 8 });
  p.poly([[9.8, 8], [12, 8], [12, 18], [10, 17]], 'brown');
  p.poly([[20, 8], [22.2, 8], [22, 17], [20, 18]], 'brown');
  // 紅髮帶
  p.ell(20, 5, 2, 1.6, 'red').ell(23, 5, 1.6, 1.4, 'red');
  // 臉
  eye(p, 14, 10);
  eye(p, 18, 10);
  p.px(13, 13, 's').px(19, 13, 's');
  p.px(16, 13, 'E');
  // 提燈
  p.line(24, 15, 24, 19, 'K', 1);
  p.rect(22, 19, 5, 5, 'gold', { shade: 'flat', flat: 1 });
  p.rect(23, 20, 3, 3, 'ice', { shade: 'flat', flat: 2 });
  p.ell(21.5, 17, 1.4, 1.4, 'skin');
}, { glow: '#2ce8f5' });

// ================= 第一幕 =================
def('slime', 32, 32, (p) => {
  p.ell(16, 21.5, 12, 8.5, 'green', { dither: true, clip: (x, y) => y <= 28 });
  p.ell(16, 15, 6.5, 6, 'green', { dither: true });
  p.rect(5, 27, 22, 2, 'green', { shade: 'flat', flat: 0, clip: (x, y) => Math.abs(x + 0.5 - 16) < 11 });
  p.px(10, 15, 'w').px(11, 14, 'w').px(9, 17, 'Y');
  p.rect(11, 19, 2, 3, 'k', { shade: 'flat' }).px(11, 19, 'w');
  p.rect(19, 19, 2, 3, 'k', { shade: 'flat' }).px(19, 19, 'w');
  p.pxs([[14, 24], [15, 25], [16, 25], [17, 24]], 'D');
});

def('shroom', 32, 32, (p) => {
  p.rect(11, 15, 10, 12, 'sand', { shade: 'cyl' });
  p.ell(12, 27.5, 3, 1.8, 'sand').ell(20, 27.5, 3, 1.8, 'sand');
  p.ell(16, 13, 13, 8, 'purple', { clip: (x, y) => y <= 15 });
  p.rect(4, 14, 24, 2, 'violet', { shade: 'flat', flat: 1, clip: (x, y) => Math.abs(x + 0.5 - 16) < 12 });
  p.ell(10, 9, 2, 1.6, 'pink', { flat: 3 }).ell(17, 7, 2.4, 1.8, 'pink', { flat: 3 }).ell(23, 11, 1.8, 1.5, 'pink', { flat: 3 }).ell(14, 12, 1.2, 1, 'pink', { flat: 3 });
  eye(p, 13, 19, 'k', false);
  eye(p, 18, 19, 'k', false);
  p.pxs([[14, 23], [15, 22], [16, 22], [17, 23]], 'U');
});

def('goblin', 32, 32, (p) => {
  p.rect(12, 24, 3, 5, 'green', { shade: 'cyl' }).rect(17, 24, 3, 5, 'green', { shade: 'cyl' });
  p.poly([[10, 16], [22, 16], [23, 25], [9, 25]], 'brown', { deep: true });
  p.rect(9, 22, 15, 2, 'wood', { shade: 'flat', flat: 1 });
  p.ell(16, 11, 7, 6, 'green', { dither: true });
  p.poly([[9.5, 9], [2, 6], [9, 13]], 'green');
  p.poly([[22.5, 9], [30, 6], [23, 13]], 'green');
  p.rect(12, 9, 3, 2, 'Y', { shade: 'flat', flat: 2 }).px(14, 10, 'k');
  p.rect(18, 9, 3, 2, 'Y', { shade: 'flat', flat: 2 }).px(18, 10, 'k');
  p.rect(13, 14, 6, 1, 'k', { shade: 'flat' });
  p.px(14, 14, 'w').px(17, 14, 'w');
  // 短刀
  p.ell(24, 20, 1.8, 1.8, 'green');
  p.line(25, 19, 29, 13, 'l', 1);
  p.line(26, 19, 30, 14, 'G', 1);
  p.ell(8, 20, 1.8, 1.8, 'green');
});

def('wolf', 32, 32, (p) => {
  // 身體（朝左）
  p.ell(18, 18, 10, 6, 'steel', { dither: true });
  p.poly([[26, 15], [31, 10], [30, 17], [27, 19]], 'steel');
  p.rect(10, 21, 3, 8, 'steel', { shade: 'cyl' }).rect(15, 22, 3, 7, 'steel', { shade: 'cyl' });
  p.rect(21, 22, 3, 7, 'steel', { shade: 'cyl' }).rect(25, 21, 3, 8, 'steel', { shade: 'cyl' });
  // 頭
  p.ell(8, 13, 6, 5, 'steel');
  p.poly([[3, 13], [0, 16], [4, 18], [8, 16]], 'steel');
  p.poly([[6, 9], [7, 3], [10, 8]], 'steel');
  p.poly([[9, 9], [11, 3], [13, 9]], 'steel');
  p.px(7, 6, 'R').px(11, 6, 'R');
  p.px(6, 12, 'c').px(5, 12, 'c').px(5, 13, 'B');
  p.px(0, 15, 'k').px(1, 17, 'w').px(3, 17, 'w');
  // 月影紋
  p.pxs([[17, 14], [18, 13], [19, 13], [20, 14]], 'c');
});

def('sapling', 32, 32, (p) => {
  p.poly([[13, 12], [19, 12], [21, 27], [11, 27]], 'wood', { deep: true });
  p.poly([[11, 27], [7, 29], [12, 29], [14, 26]], 'wood');
  p.poly([[19, 26], [25, 29], [20, 29], [18, 26]], 'wood');
  p.line(12, 17, 5, 12, 'U', 2).line(20, 16, 27, 10, 'U', 2);
  p.ell(16, 8, 9, 6.5, 'leaf', { dither: true });
  p.ell(6, 11, 3.5, 3, 'leaf').ell(27, 9, 3.5, 3, 'leaf');
  // 刺
  p.pxs([[11, 20], [21, 19], [12, 24], [20, 23]], 'l');
  p.pxs([[10, 20], [22, 19], [11, 24], [21, 23]], 'G');
  // 臉
  p.px(14, 17, 'Y').px(18, 17, 'Y');
  p.pxs([[14, 21], [15, 22], [16, 22], [17, 21]], 'k');
  p.pxs([[13, 6], [17, 4], [21, 7], [9, 9]], 'r');
});

def('owl', 32, 32, (p) => {
  p.ell(16, 18, 9, 10, 'brown', { dither: true });
  p.ell(16, 21, 5.5, 6.5, 'sand', { flat: 2 });
  p.pxs([[14, 19], [17, 21], [15, 23], [18, 18]], 'T');
  p.poly([[8, 10], [10, 5], [13, 10]], 'brown').poly([[19, 10], [22, 5], [24, 10]], 'brown');
  p.ell(12.5, 13, 3.4, 3.4, 'Y', { flat: 0 }).ell(19.5, 13, 3.4, 3.4, 'Y', { flat: 0 });
  p.ell(12.5, 13, 3, 3, 'yellow', { flat: 2 }).ell(19.5, 13, 3, 3, 'yellow', { flat: 2 });
  p.rect(12, 12, 2, 3, 'k', { shade: 'flat' }).rect(19, 12, 2, 3, 'k', { shade: 'flat' });
  p.px(12, 12, 'w').px(19, 12, 'w');
  p.poly([[15, 16], [17, 16], [16, 18.5]], 'orange');
  p.ell(7.5, 19, 2.5, 6, 'wood').ell(24.5, 19, 2.5, 6, 'wood');
  p.pxs([[13, 28], [14, 28], [18, 28], [19, 28]], 'y');
});

def('ogre', 40, 40, (p) => {
  p.rect(12, 30, 6, 8, 'green', { shade: 'cyl' }).rect(22, 30, 6, 8, 'green', { shade: 'cyl' });
  p.ell(20, 24, 13, 10, 'green', { dither: true });
  p.ell(20, 27, 9, 6, 'leaf', { flat: 1 });
  p.rect(8, 28, 24, 3, 'brown', { shade: 'box' });
  p.ell(20, 12, 8, 7, 'green', { dither: true });
  p.poly([[12, 9], [6, 6], [12, 13]], 'green').poly([[28, 9], [34, 6], [28, 13]], 'green');
  p.rect(15, 10, 3, 2, 'r', { shade: 'flat' }).rect(22, 10, 3, 2, 'r', { shade: 'flat' });
  p.px(16, 10, 'Y').px(23, 10, 'Y');
  p.line(14, 8, 18, 9, 'd').line(26, 8, 22, 9, 'd');
  p.rect(15, 15, 10, 2, 'k', { shade: 'flat' });
  p.px(16, 14, 'w').px(23, 14, 'w');
  // 棍棒
  p.ell(33, 22, 3, 3, 'green');
  p.line(34, 21, 38, 5, 'u', 3);
  p.ell(38, 5, 3, 3.5, 'brown');
  p.pxs([[36, 3], [40, 6], [37, 8]], 'l');
  p.ell(7, 22, 3, 3, 'green');
});

def('mothershroom', 44, 44, (p) => {
  p.rect(14, 22, 16, 18, 'sand', { shade: 'cyl' });
  p.ell(14, 40, 5, 3, 'sand').ell(30, 40, 5, 3, 'sand');
  p.ell(22, 17, 21, 13, 'red', { dither: true, clip: (x, y) => y <= 22 });
  p.rect(2, 21, 40, 2, 'blood', { shade: 'flat', flat: 1, clip: (x, y) => Math.abs(x + 0.5 - 22) < 20 });
  for (const [x, y, r] of [[10, 13, 2.8], [21, 8, 3.4], [32, 13, 2.6], [16, 18, 1.8], [27, 18, 2], [38, 18, 1.6], [6, 18, 1.4]]) p.ell(x, y, r, r * 0.8, 'white', { flat: 3 });
  // 臉（睡眼）
  p.pxs([[17, 28], [18, 29], [19, 29], [20, 28]], 'k');
  p.pxs([[24, 28], [25, 29], [26, 29], [27, 28]], 'k');
  p.ell(22, 34, 2.5, 1.6, 'k', { flat: 0 });
  p.pxs([[15, 31], [29, 31]], 's');
});

def('stag', 44, 44, (p) => {
  // 身體（朝左）
  p.ell(25, 25, 13, 8, 'brown', { dither: true });
  p.ell(23, 28, 8, 4, 'sand', { flat: 1 });
  p.rect(15, 28, 3, 13, 'wood', { shade: 'cyl' }).rect(20, 30, 3, 11, 'wood', { shade: 'cyl' });
  p.rect(30, 30, 3, 11, 'wood', { shade: 'cyl' }).rect(35, 28, 3, 13, 'wood', { shade: 'cyl' });
  // 脖子與頭
  p.poly([[11, 14], [17, 13], [20, 24], [14, 26]], 'brown');
  p.ell(11, 14, 5, 4, 'brown');
  p.poly([[7, 14], [3, 18], [7, 19], [11, 17]], 'brown');
  p.px(3, 18, 'k');
  p.px(9, 13, 'p').px(9, 14, 'R');
  // 鹿角（腐化）
  p.line(9, 10, 4, 2, 'violet', 2).line(6, 6, 1, 5, 'violet', 1).line(5, 4, 7, 0, 'violet', 1);
  p.line(13, 10, 19, 2, 'violet', 2).line(16, 6, 22, 6, 'violet', 1).line(18, 4, 17, 0, 'violet', 1);
  // 花環
  p.pxs([[8, 9], [10, 9], [12, 9], [14, 9]], 's');
  p.pxs([[9, 9], [11, 9], [13, 9]], 'f');
  // 黑暗紋路
  p.pxs([[24, 20], [26, 21], [28, 20], [30, 22], [32, 21]], 'm');
});

def('treant', 64, 64, (p) => {
  // 根
  p.poly([[14, 52], [4, 62], [14, 61], [22, 54]], 'wood');
  p.poly([[42, 54], [60, 62], [50, 62], [40, 56]], 'wood');
  p.poly([[26, 56], [24, 63], [34, 63], [32, 56]], 'wood');
  // 樹幹
  p.poly([[20, 22], [44, 22], [46, 58], [18, 58]], 'brown', { deep: true, leftLight: true });
  p.line(24, 30, 26, 52, 'U', 1).line(38, 28, 40, 54, 'U', 1).line(31, 40, 33, 55, 'v', 1);
  // 手臂
  p.poly([[20, 28], [6, 22], [4, 26], [19, 34]], 'brown');
  p.poly([[44, 28], [58, 20], [60, 24], [45, 34]], 'brown');
  p.ell(5, 21, 4, 3, 'leaf').ell(59, 19, 4, 3, 'leaf');
  // 樹冠
  p.ell(32, 14, 24, 13, 'leaf', { dither: true });
  p.ell(14, 18, 9, 7, 'leaf', { dither: true });
  p.ell(50, 18, 9, 7, 'leaf', { dither: true });
  p.ell(32, 6, 12, 6, 'leaf', { dither: true });
  for (const [x, y] of [[20, 10], [40, 8], [30, 16], [48, 14], [12, 18], [36, 3], [25, 4]]) p.px(x, y, 'r');
  // 臉
  p.ell(26, 36, 2.6, 2.2, 'k', { flat: 0 }).ell(38, 36, 2.6, 2.2, 'k', { flat: 0 });
  p.px(26, 36, 'Y').px(38, 36, 'Y');
  p.line(23, 32, 29, 34, 'v', 1).line(41, 32, 35, 34, 'v', 1);
  p.poly([[27, 44], [37, 44], [35, 48], [29, 48]], 'k', { flat: 0 });
  p.pxs([[28, 44], [31, 44], [34, 44]], 'T');
});

def('wolfking', 60, 56, (p) => {
  // 身體
  p.ell(34, 30, 20, 12, 'navy', { dither: true });
  p.ell(30, 34, 12, 6, 'steel', { flat: 1 });
  p.poly([[50, 26], [60, 16], [58, 28], [52, 34]], 'navy');
  p.rect(18, 36, 5, 18, 'navy', { shade: 'cyl' }).rect(27, 38, 5, 16, 'navy', { shade: 'cyl' });
  p.rect(40, 38, 5, 16, 'navy', { shade: 'cyl' }).rect(48, 36, 5, 18, 'navy', { shade: 'cyl' });
  // 鬃毛
  p.ell(20, 22, 11, 10, 'steel', { dither: true });
  // 頭
  p.ell(14, 20, 9, 8, 'navy');
  p.poly([[7, 20], [0, 26], [6, 29], [13, 26]], 'navy');
  p.poly([[9, 13], [9, 2], [15, 11]], 'navy').poly([[15, 12], [19, 2], [21, 13]], 'navy');
  p.px(11, 7, 'b').px(18, 7, 'b');
  // 眼與牙
  p.rect(9, 18, 3, 2, 'c', { shade: 'flat', flat: 2 }).px(10, 18, 'w');
  p.pxs([[2, 27], [4, 28], [6, 28]], 'w');
  p.px(0, 25, 'k');
  // 月蝕（背上的月亮）
  p.ell(40, 12, 7, 7, 'yellow', { flat: 2 });
  p.ell(43, 10, 6, 6, 'k', { flat: 0 });
  p.px(36, 9, 'Y').px(35, 12, 'w');
  p.pxs([[30, 26], [33, 25], [36, 26], [39, 25], [42, 26]], 'c');
});

// ================= 第二幕 =================
def('skeleton', 32, 32, (p) => {
  p.rect(12, 23, 2, 7, 'bone', { shade: 'flat', flat: 2 }).rect(18, 23, 2, 7, 'bone', { shade: 'flat', flat: 2 });
  p.rect(11, 29, 4, 1, 'bone', { shade: 'flat' }).rect(17, 29, 4, 1, 'bone', { shade: 'flat' });
  p.rect(15, 13, 2, 10, 'bone', { shade: 'flat', flat: 2 });
  for (let i = 0; i < 4; i++) p.rect(11, 14 + i * 2, 10, 1, 'bone', { shade: 'flat', flat: 2 - (i === 3 ? 1 : 0) });
  p.rect(12, 21, 8, 2, 'bone', { shade: 'flat', flat: 1 });
  p.ell(16, 8, 6, 5.6, 'bone');
  p.rect(13, 12, 6, 2, 'bone', { shade: 'flat', flat: 2 });
  p.ell(13.5, 8, 1.8, 2, 'k', { flat: 0 }).ell(18.5, 8, 1.8, 2, 'k', { flat: 0 });
  p.px(13, 8, 'c').px(18, 8, 'c');
  p.px(16, 10, 'k');
  p.pxs([[14, 13], [16, 13], [18, 13]], 'n');
  // 劍與盾
  p.line(23, 19, 28, 6, 'G', 1).line(24, 19, 29, 7, 'l', 1);
  p.rect(21, 18, 5, 1, 'U', { shade: 'flat' });
  p.ell(7, 19, 4, 5, 'wood');
  p.ell(7, 19, 1.5, 2, 'gold', { flat: 2 });
});

def('wisp', 32, 32, (p) => {
  p.poly([[10, 18], [16, 28], [22, 18], [20, 24], [16, 31], [12, 24]], 'cyan');
  p.ell(16, 16, 8, 8, 'cyan', { dither: true });
  p.poly([[10, 12], [13, 2], [15, 9], [18, 1], [20, 9], [23, 4], [22, 13]], 'cyan');
  p.ell(16, 17, 4.5, 4.5, 'ice', { flat: 3 });
  p.rect(13, 15, 2, 3, 'b', { shade: 'flat' }).rect(18, 15, 2, 3, 'b', { shade: 'flat' });
  p.px(16, 20, 'b');
}, { glow: '#2ce8f5' });

def('gargoyle', 36, 36, (p) => {
  // 翅膀
  p.poly([[11, 12], [1, 4], [2, 16], [6, 14], [5, 22], [12, 20]], 'stone');
  p.poly([[25, 12], [35, 4], [34, 16], [30, 14], [31, 22], [24, 20]], 'stone');
  p.rect(12, 27, 4, 7, 'stone', { shade: 'cyl' }).rect(20, 27, 4, 7, 'stone', { shade: 'cyl' });
  p.ell(18, 21, 8, 8, 'stone', { dither: true });
  p.ell(18, 11, 6.5, 6, 'stone');
  p.poly([[12, 8], [10, 1], [15, 6]], 'stone').poly([[24, 8], [26, 1], [21, 6]], 'stone');
  p.rect(14, 10, 2, 2, 'r', { shade: 'flat', flat: 2 }).rect(20, 10, 2, 2, 'r', { shade: 'flat', flat: 2 });
  p.px(14, 10, 'Y').px(20, 10, 'Y');
  p.rect(15, 14, 6, 1, 'k', { shade: 'flat' }).px(15, 15, 'l').px(20, 15, 'l');
  p.pxs([[13, 19], [14, 21], [22, 18], [21, 23], [17, 25]], 'K');
});

def('mimic', 36, 32, (p) => {
  p.rect(4, 14, 28, 15, 'brown', { shade: 'box' });
  p.rect(4, 14, 28, 2, 'gold', { shade: 'flat', flat: 1 });
  p.rect(4, 27, 28, 2, 'gold', { shade: 'flat', flat: 1 });
  p.rect(4, 14, 2, 15, 'gold', { shade: 'flat', flat: 2 }).rect(30, 14, 2, 15, 'gold', { shade: 'flat', flat: 1 });
  // 蓋子（打開）
  p.poly([[4, 13], [32, 13], [30, 4], [6, 4]], 'brown');
  p.rect(6, 4, 24, 2, 'gold', { shade: 'flat', flat: 2 });
  // 嘴與牙
  p.rect(6, 12, 24, 3, 'k', { shade: 'flat' });
  p.rect(8, 13, 20, 1, 'R', { shade: 'flat' });
  for (let x = 7; x < 29; x += 3) { p.px(x, 12, 'w').px(x + 1, 14, 'w'); }
  p.poly([[13, 14], [23, 14], [20, 20], [16, 20]], 'red');
  // 眼
  p.px(10, 8, 'Y').px(11, 8, 'p').px(25, 8, 'Y').px(24, 8, 'p');
  // 鎖
  p.rect(16, 18, 4, 4, 'gold', { shade: 'box' }).px(17, 19, 'k').px(18, 20, 'k');
});

def('hexer', 32, 32, (p) => {
  p.poly([[11, 12], [21, 12], [25, 30], [7, 30]], 'violet', { deep: true });
  p.rect(13, 16, 6, 14, 'purple', { shade: 'flat', flat: 1 });
  p.ell(16, 9, 6.5, 6.5, 'violet');
  p.poly([[11, 6], [16, -1], [21, 6]], 'violet');
  p.ell(16, 10, 3.6, 3.6, 'k', { flat: 0 });
  p.px(14, 10, 'p').px(18, 10, 'p');
  // 法杖與黑火
  p.line(25, 8, 25, 30, 'U', 1);
  p.ell(25, 6, 2.5, 3, 'violet', { flat: 3 });
  p.px(25, 4, 'M').px(25, 6, 'w');
  p.ell(23, 17, 1.6, 1.6, 'skin', { flat: 1 });
  p.pxs([[8, 22], [9, 19], [10, 25]], 'M');
});

def('bat', 32, 28, (p) => {
  p.poly([[13, 12], [1, 4], [3, 10], [0, 14], [5, 14], [5, 19], [12, 16]], 'violet');
  p.poly([[19, 12], [31, 4], [29, 10], [32, 14], [27, 14], [27, 19], [20, 16]], 'violet');
  p.ell(16, 14, 5, 5, 'violet', { dither: true });
  p.poly([[12, 11], [12, 5], [15, 10]], 'violet').poly([[20, 11], [20, 5], [17, 10]], 'violet');
  p.px(14, 13, 'p').px(18, 13, 'p');
  p.px(15, 17, 'w').px(17, 17, 'w');
});

def('deathknight', 44, 48, (p) => {
  // 披風
  p.poly([[12, 16], [32, 16], [38, 46], [6, 46]], 'violet', { deep: true });
  p.rect(14, 36, 6, 10, 'dark', { shade: 'cyl' }).rect(24, 36, 6, 10, 'dark', { shade: 'cyl' });
  p.rect(12, 18, 20, 18, 'dark', { shade: 'cyl' });
  p.ell(22, 24, 3, 3, 'gold', { flat: 2 });
  p.px(22, 23, 'Y').px(21, 24, 'Y').px(23, 24, 'Y').px(22, 25, 'Y');
  p.ell(12, 18, 5, 4, 'dark').ell(32, 18, 5, 4, 'dark');
  p.pxs([[9, 15], [12, 14], [32, 14], [35, 15]], 'G');
  // 頭盔
  p.ell(22, 10, 7, 7.5, 'dark');
  p.rect(17, 10, 10, 2, 'k', { shade: 'flat' });
  p.px(19, 10, 'c').px(20, 10, 'c').px(24, 10, 'c').px(25, 10, 'c');
  p.poly([[20, 3], [22, -2], [24, 3]], 'red');
  // 大劍
  p.line(38, 44, 41, 6, 'G', 3);
  p.line(39, 44, 42, 6, 'l', 1);
  p.rect(34, 30, 10, 2, 'gold', { shade: 'flat', flat: 1 });
  p.ell(36, 33, 2.5, 2.5, 'dark');
});

def('tome', 40, 36, (p) => {
  p.poly([[4, 10], [20, 14], [20, 34], [4, 30]], 'sand');
  p.poly([[36, 10], [20, 14], [20, 34], [36, 30]], 'sand');
  p.poly([[2, 10], [4, 10], [4, 31], [20, 35], [36, 31], [36, 10], [38, 10], [38, 33], [20, 37], [2, 33]], 'red');
  for (let i = 0; i < 5; i++) { p.line(7, 15 + i * 3, 17, 18 + i * 3, 'U', 1); p.line(23, 18 + i * 3, 33, 15 + i * 3, 'U', 1); }
  // 眼睛
  p.ell(20, 9, 6, 4, 'white');
  p.ell(20, 9, 2.6, 2.6, 'red', { flat: 2 });
  p.rect(19, 8, 2, 2, 'k', { shade: 'flat' });
  // 飛舞的書頁
  p.rect(1, 2, 4, 5, 'sand', { shade: 'flat', flat: 3 }).rect(34, 1, 4, 5, 'sand', { shade: 'flat', flat: 3 });
  p.line(2, 4, 4, 4, 'u').line(35, 3, 37, 3, 'u');
}, { glow: '#f6757a' });

def('vampire', 40, 44, (p) => {
  p.poly([[8, 14], [32, 14], [38, 42], [2, 42]], 'navy', { deep: true });
  p.poly([[12, 14], [28, 14], [30, 42], [10, 42]], 'red', { deep: true });
  p.rect(15, 16, 10, 26, 'dark', { shade: 'cyl' });
  p.rect(18, 16, 4, 6, 'white', { shade: 'flat', flat: 3 });
  p.px(20, 18, 'r');
  // 高領
  p.poly([[8, 14], [4, 2], [13, 10]], 'red').poly([[32, 14], [36, 2], [27, 10]], 'red');
  p.ell(20, 9, 5.5, 6, 'white');
  p.poly([[14, 6], [20, 9], [26, 6], [24, 2], [16, 2]], 'dark');
  p.px(18, 9, 'r').px(22, 9, 'r');
  p.px(19, 13, 'w').px(21, 13, 'w');
  p.pxs([[19, 12], [20, 12], [21, 12]], 'k');
});

def('hollowking', 60, 64, (p) => {
  // 王座斗篷
  p.poly([[14, 22], [46, 22], [56, 62], [4, 62]], 'purple', { deep: true });
  p.poly([[10, 58], [50, 58], [52, 62], [8, 62]], 'white', { flat: 2 });
  p.pxs([[14, 59], [22, 60], [30, 59], [38, 60], [46, 59]], 'k');
  // 盔甲身
  p.rect(18, 24, 24, 22, 'steel', { shade: 'cyl' });
  p.rect(18, 40, 24, 3, 'gold', { shade: 'flat', flat: 1 });
  p.ell(30, 31, 4, 4, 'violet', { flat: 1 });
  p.ell(30, 31, 2, 2, 'k', { flat: 0 });
  p.ell(17, 24, 7, 5, 'steel').ell(43, 24, 7, 5, 'steel');
  // 空洞的頭
  p.ell(30, 14, 8, 8.5, 'steel');
  p.rect(24, 13, 12, 6, 'k', { shade: 'flat' });
  p.px(27, 15, 'p').px(33, 15, 'p');
  // 王冠
  p.poly([[21, 8], [22, 0], [25, 5], [28, -1], [30, 4], [32, -1], [35, 5], [38, 0], [39, 8]], 'gold');
  p.rect(21, 7, 18, 2, 'gold', { shade: 'flat', flat: 1 });
  p.px(25, 7, 'r').px(30, 7, 'c').px(35, 7, 'r');
  // 劍
  p.line(50, 60, 54, 18, 'G', 3).line(51, 60, 55, 18, 'l', 1);
  p.rect(46, 44, 12, 3, 'gold', { shade: 'flat', flat: 2 });
  p.ell(48, 40, 3, 3, 'steel');
});

def('golem', 60, 60, (p) => {
  p.rect(16, 44, 10, 14, 'brown', { shade: 'cyl' }).rect(34, 44, 10, 14, 'brown', { shade: 'cyl' });
  p.rect(14, 56, 13, 3, 'stone', { shade: 'box' }).rect(33, 56, 13, 3, 'stone', { shade: 'box' });
  p.rect(12, 18, 36, 28, 'brown', { shade: 'cyl' });
  // 熔爐
  p.rect(22, 26, 16, 12, 'k', { shade: 'flat' });
  p.rect(23, 28, 14, 9, 'fire', { shade: 'box' });
  p.rect(25, 31, 10, 4, 'Y', { shade: 'flat' });
  for (let x = 22; x < 38; x += 3) p.px(x, 26, 'g');
  // 鉚釘
  for (const [x, y] of [[14, 20], [45, 20], [14, 43], [45, 43], [30, 20]]) p.px(x, y, 'T');
  p.pxs([[18, 24], [20, 40], [40, 22], [42, 38]], 'x');
  // 手臂
  p.ell(8, 24, 6, 6, 'brown');
  p.rect(3, 28, 9, 16, 'brown', { shade: 'cyl' });
  p.ell(7, 46, 6, 5, 'stone');
  p.ell(52, 24, 6, 6, 'brown');
  p.rect(48, 28, 9, 16, 'brown', { shade: 'cyl' });
  p.ell(53, 46, 6, 5, 'stone');
  // 頭
  p.rect(22, 6, 16, 13, 'brown', { shade: 'box' });
  p.rect(24, 10, 12, 3, 'k', { shade: 'flat' });
  p.px(26, 11, 'o').px(27, 11, 'y').px(33, 11, 'y').px(34, 11, 'o');
  p.line(30, 6, 30, 1, 'g', 2);
  p.ell(30, 1, 2, 1.5, 'fire', { flat: 2 });
}, { glow: '#f77622' });

// ================= 第三幕 =================
def('starling', 32, 32, (p) => {
  p.poly([[16, 2], [19, 11], [29, 12], [21, 18], [24, 28], [16, 22], [8, 28], [11, 18], [3, 12], [13, 11]], 'yellow');
  p.ell(16, 15, 5, 5, 'yellow', { flat: 3 });
  p.px(14, 14, 'k').px(18, 14, 'k').px(14, 15, 'k').px(18, 15, 'k');
  p.pxs([[15, 18], [16, 18], [17, 18]], 'u');
  p.px(13, 17, 's').px(19, 17, 's');
}, { glow: '#fee761' });

def('voideye', 36, 36, (p) => {
  // 觸手
  for (const [x0, y0, x1, y1] of [[10, 24, 4, 34], [14, 26, 12, 35], [22, 26, 24, 35], [26, 24, 32, 34]]) p.line(x0, y0, x1, y1, 'm', 2);
  p.ell(18, 16, 13, 12, 'violet', { dither: true });
  p.ell(18, 16, 9, 7, 'white', { flat: 2 });
  p.ell(18, 16, 5, 5, 'purple', { flat: 1 });
  p.ell(18, 16, 2.5, 4, 'k', { flat: 0 });
  p.px(16, 13, 'w').px(15, 14, 'w');
  p.pxs([[7, 8], [28, 9], [10, 24], [27, 24]], 'M');
});

def('drakin', 36, 40, (p) => {
  p.poly([[26, 26], [35, 36], [30, 37], [24, 30]], 'red');
  p.rect(12, 30, 4, 9, 'red', { shade: 'cyl' }).rect(20, 30, 4, 9, 'red', { shade: 'cyl' });
  p.ell(18, 24, 8, 9, 'red', { dither: true });
  p.ell(17, 25, 4, 6, 'gold', { flat: 2 });
  for (let y = 21; y < 31; y += 2) p.line(14, y, 20, y, 'u', 1);
  p.ell(17, 11, 6.5, 6, 'red');
  p.poly([[11, 12], [4, 15], [11, 17]], 'red');
  p.poly([[16, 5], [20, 0], [21, 7]], 'gold').poly([[20, 7], [26, 3], [23, 10]], 'gold');
  p.rect(13, 9, 3, 2, 'Y', { shade: 'flat', flat: 2 }).px(14, 9, 'k');
  p.px(5, 15, 'k');
  // 戰斧
  p.line(28, 36, 30, 8, 'U', 2);
  p.poly([[26, 8], [34, 4], [35, 14], [28, 13]], 'steel');
  p.ell(27, 22, 2.4, 2.4, 'red');
});

def('clockwork', 36, 40, (p) => {
  p.rect(13, 30, 3, 9, 'gold', { shade: 'cyl' }).rect(20, 30, 3, 9, 'gold', { shade: 'cyl' });
  p.rect(10, 14, 16, 17, 'gold', { shade: 'cyl' });
  // 齒輪
  p.ell(18, 22, 5, 5, 'steel');
  for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; p.px(18 + Math.round(Math.cos(t) * 6), 22 + Math.round(Math.sin(t) * 6), 'G'); }
  p.ell(18, 22, 1.6, 1.6, 'k', { flat: 0 });
  p.rect(12, 4, 12, 10, 'gold', { shade: 'box' });
  p.ell(18, 9, 3, 3, 'white', { flat: 3 });
  p.px(18, 9, 'r').px(18, 8, 'k');
  p.line(18, 4, 18, 0, 'g', 1);
  p.px(18, 0, 'r');
  // 鋸臂
  p.line(26, 18, 31, 24, 'U', 2);
  p.ell(32, 27, 4, 4, 'steel');
  for (let a = 0; a < 10; a++) { const t = (a / 10) * Math.PI * 2; p.px(32 + Math.round(Math.cos(t) * 5), 27 + Math.round(Math.sin(t) * 5), 'l'); }
  // 錘臂
  p.line(10, 18, 5, 24, 'U', 2);
  p.rect(1, 24, 8, 6, 'steel', { shade: 'box' });
});

def('chimera', 60, 52, (p) => {
  // 身體
  p.ell(32, 30, 20, 11, 'gold', { dither: true });
  p.rect(16, 36, 5, 14, 'gold', { shade: 'cyl' }).rect(24, 38, 5, 12, 'gold', { shade: 'cyl' });
  p.rect(38, 38, 5, 12, 'gold', { shade: 'cyl' }).rect(46, 36, 5, 14, 'gold', { shade: 'cyl' });
  // 蛇尾
  p.line(52, 28, 58, 16, 'green', 3);
  p.line(57, 16, 54, 8, 'green', 3);
  p.ell(53, 7, 3.4, 2.6, 'green');
  p.px(52, 6, 'r').px(50, 8, 'p');
  // 羊頭（背上）
  p.ell(36, 17, 6, 5, 'white');
  p.line(32, 13, 28, 8, 'brown', 2).line(40, 13, 44, 8, 'brown', 2);
  p.px(35, 17, 'k').px(38, 17, 'k');
  // 獅頭
  p.ell(14, 22, 11, 11, 'orange', { dither: true });
  p.ell(12, 24, 7, 6.5, 'gold');
  p.poly([[6, 26], [1, 29], [6, 31], [11, 29]], 'gold');
  p.rect(8, 21, 3, 2, 'Y', { shade: 'flat', flat: 2 }).px(9, 21, 'k');
  p.pxs([[2, 30], [4, 31], [6, 31]], 'w');
  p.px(1, 28, 'k');
});

def('warden', 44, 52, (p) => {
  p.rect(14, 40, 6, 11, 'navy', { shade: 'cyl' }).rect(24, 40, 6, 11, 'navy', { shade: 'cyl' });
  p.rect(12, 18, 20, 23, 'navy', { shade: 'cyl' });
  p.rect(12, 30, 20, 2, 'gold', { shade: 'flat', flat: 2 });
  p.ell(12, 19, 5, 4, 'gold').ell(32, 19, 5, 4, 'gold');
  // 頭盔
  p.ell(22, 10, 7, 8, 'navy');
  p.poly([[15, 6], [22, -1], [29, 6]], 'gold');
  p.rect(17, 10, 10, 2, 'c', { shade: 'flat', flat: 2 });
  // 大盾
  p.poly([[0, 16], [14, 16], [14, 36], [7, 44], [0, 36]], 'cyan');
  p.poly([[2, 18], [12, 18], [12, 35], [7, 41], [2, 35]], 'navy');
  p.poly([[7, 21], [9, 27], [7, 35], [5, 27]], 'yellow', { flat: 2 });
  // 長槍
  p.line(38, 50, 38, 4, 'gold', 2);
  p.poly([[35, 6], [38, -1], [41, 6], [38, 10]], 'ice');
  p.ell(36, 26, 2.6, 2.6, 'navy');
}, { glow: '#2ce8f5' });

def('dragon', 80, 64, (p) => {
  // 翅膀
  p.poly([[42, 20], [60, 0], [80, 4], [74, 12], [79, 20], [68, 22], [72, 30], [52, 32]], 'red', { deep: true });
  p.line(60, 1, 52, 30, 'R', 1).line(80, 5, 56, 30, 'R', 1);
  // 尾巴
  p.poly([[60, 46], [80, 52], [78, 58], [56, 54]], 'red');
  p.poly([[76, 50], [80, 46], [80, 56]], 'gold');
  // 身體
  p.ell(48, 42, 18, 14, 'red', { dither: true });
  p.ell(42, 46, 11, 9, 'gold', { flat: 2 });
  for (let y = 40; y < 55; y += 3) p.line(34, y, 50, y, 'u', 1);
  // 太陽之光（腹中）
  p.ell(44, 46, 4, 4, 'yellow', { flat: 3 });
  p.ell(44, 46, 2, 2, 'w', { flat: 0 });
  // 腿
  p.rect(32, 52, 7, 11, 'red', { shade: 'cyl' }).rect(54, 52, 7, 11, 'red', { shade: 'cyl' });
  p.pxs([[31, 63], [34, 63], [37, 63], [53, 63], [56, 63], [59, 63]], 'w');
  // 脖子與頭
  p.poly([[30, 34], [20, 18], [28, 14], [40, 32]], 'red');
  p.ell(18, 16, 10, 8, 'red', { dither: true });
  p.poly([[10, 14], [0, 18], [1, 24], [12, 22]], 'red');
  p.poly([[16, 9], [12, 0], [20, 7]], 'gold').poly([[22, 9], [26, 1], [26, 10]], 'gold');
  p.rect(12, 13, 4, 2, 'Y', { shade: 'flat', flat: 2 }).px(13, 13, 'k');
  p.pxs([[1, 22], [3, 23], [5, 23], [7, 23]], 'w');
  p.px(2, 19, 'k');
  // 鼻息火星
  p.pxs([[0, 26], [2, 28]], 'o');
}, { glow: '#feae34' });

def('phantom', 32, 32, (p) => {
  p.poly([[9, 12], [23, 12], [26, 30], [22, 26], [19, 31], [16, 26], [13, 31], [10, 26], [6, 30]], 'white', { deep: true });
  p.ell(16, 11, 7, 7, 'white', { dither: true });
  p.ell(13, 11, 1.8, 2.4, 'K', { flat: 0 }).ell(19, 11, 1.8, 2.4, 'K', { flat: 0 });
  p.ell(16, 16, 1.5, 1.8, 'K', { flat: 0 });
}, { glow: '#c0cbdc' });

def('endlessnight', 72, 72, (p) => {
  // 漩渦狀的斗篷
  p.poly([[20, 24], [52, 24], [70, 70], [2, 70]], 'night', { deep: true });
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 7;
    p.line(x, 70, 36, 30, i % 2 ? 'K' : 'n', 1);
  }
  // 書頁碎片
  for (const [x, y] of [[6, 30], [62, 26], [10, 50], [60, 52], [30, 62], [44, 60]]) { p.rect(x, y, 5, 6, 'sand', { shade: 'flat', flat: 3 }); p.line(x + 1, y + 2, x + 3, y + 2, 'u'); }
  // 頭部（燈籠臉）
  p.ell(36, 18, 13, 13, 'dark', { dither: true });
  p.ell(36, 20, 8, 8, 'k', { flat: 0 });
  p.ell(36, 20, 4, 5, 'yellow', { flat: 2 });
  p.ell(36, 21, 2, 3, 'Y', { flat: 0 });
  p.px(36, 18, 'w');
  // 眼睛
  p.rect(26, 12, 4, 2, 'c', { shade: 'flat', flat: 2 }).rect(42, 12, 4, 2, 'c', { shade: 'flat', flat: 2 });
  // 冠
  p.poly([[24, 8], [22, -1], [30, 5], [36, -2], [42, 5], [50, -1], [48, 8]], 'violet');
  for (const [x, y] of [[22, 0], [36, -1], [50, 0]]) p.px(x, y + 1, 'c');
  // 手
  p.ell(10, 38, 5, 4, 'dark').ell(62, 38, 5, 4, 'dark');
  p.pxs([[6, 40], [8, 42], [64, 42], [66, 40]], 'c');
}, { glow: '#2ce8f5' });

// ================= 繪製 =================
const canvasCache = new Map();
const urlCache = new Map();

export function spriteDef(id) { return D[id]; }

export function spritePix(id) {
  const d = D[id];
  if (!d) return null;
  const p = new Pix(d.w, d.h);
  d.draw(p);
  return finish(p);
}

// 影之鏡像：把英雄圖轉成黑影
const SHADOW_MAP = { w: 'n', l: 'K', G: 'K', t: 'n', e: 'K', E: 'k', T: 'K', s: 'R', r: 'K', R: 'k', y: 'n', Y: 'g', c: 'p', B: 'K', o: 'K', f: 'K', F: 'K', u: 'K', U: 'k', g: 'K', M: 'K', m: 'k', b: 'k' };
export function spriteCanvas(id, hero = 'knight') {
  const key = id === '@shadow' ? `@shadow:${hero}` : id;
  if (canvasCache.has(key)) return canvasCache.get(key);
  let pix;
  if (id === '@shadow') {
    pix = spritePix(hero);
    pix.recolor(SHADOW_MAP);
    pix.outline('p');
  } else pix = spritePix(id);
  if (!pix) return null;
  const c = pix.toCanvas(1);
  canvasCache.set(key, c);
  return c;
}
export function spriteURL(id, hero) {
  const key = id === '@shadow' ? `@shadow:${hero}` : id;
  if (urlCache.has(key)) return urlCache.get(key);
  const c = spriteCanvas(id, hero);
  if (!c) return '';
  const u = c.toDataURL();
  urlCache.set(key, u);
  return u;
}
export function spriteSize(id, hero) {
  const c = spriteCanvas(id, hero);
  return c ? { w: c.width, h: c.height } : { w: 32, h: 32 };
}
export const SPRITE_IDS = Object.keys(D);
export function spriteGlow(id) { return (D[id] && D[id].glow) || null; }
