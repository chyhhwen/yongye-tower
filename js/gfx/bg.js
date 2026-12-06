// 程式生成的像素背景（320×180，顯示時放大兩倍）
import { PAL } from './palette.js';
import { RNG } from '../engine/rng.js';

export const BG_W = 320;
export const BG_H = 180;
const BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const C = (ch) => PAL[ch] || ch;

function canvas() {
  const c = document.createElement('canvas');
  c.width = BG_W; c.height = BG_H;
  return c;
}

// 垂直漸層（以有序抖色在色帶之間過渡）
function gradient(ctx, y0, y1, colors) {
  const n = colors.length - 1;
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0 - 1)) * n;
    const i = Math.min(n - 1, Math.floor(t));
    const f = t - i;
    for (let x = 0; x < BG_W; x++) {
      const th = (BAYER4[y & 3][x & 3] + 0.5) / 16;
      ctx.fillStyle = C(f > th ? colors[i + 1] : colors[i]);
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
function rect(ctx, x, y, w, h, c) { ctx.fillStyle = C(c); ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function px(ctx, x, y, c) { ctx.fillStyle = C(c); ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
function disc(ctx, cx, cy, r, c) {
  ctx.fillStyle = C(c);
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}
function stars(ctx, rng, n, yMax, cols = ['l', 'G', 'w', 'g']) {
  for (let i = 0; i < n; i++) {
    const x = rng.int(BG_W); const y = rng.int(yMax);
    const c = rng.pick(cols);
    px(ctx, x, y, c);
    if (rng.chance(0.06)) { px(ctx, x - 1, y, 'g'); px(ctx, x + 1, y, 'g'); px(ctx, x, y - 1, 'g'); px(ctx, x, y + 1, 'g'); px(ctx, x, y, 'w'); }
  }
}
// 起伏的山／樹林剪影
function ridge(ctx, rng, base, amp, color, step = 1, jag = 0) {
  let h = base;
  ctx.fillStyle = C(color);
  const phase = rng.next() * 10;
  for (let x = 0; x < BG_W; x += step) {
    h = base + Math.sin(x * 0.02 + phase) * amp + Math.sin(x * 0.067 + phase * 2) * amp * 0.4 + (jag ? rng.range(-jag, jag) : 0);
    ctx.fillRect(x, Math.round(h), step, BG_H - Math.round(h));
  }
}
function pine(ctx, x, base, h, color, light) {
  const w = Math.max(3, Math.round(h * 0.38));
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const row = Math.round(w * t * (0.75 + 0.25 * ((y % 4) / 3)));
    rect(ctx, x - row, base - h + y, row * 2 + 1, 1, color);
    if (light && row > 1 && y % 4 === 3) px(ctx, x - row, base - h + y, light);
  }
  rect(ctx, x, base, 1, 3, color);
}
function forestLine(ctx, rng, base, minH, maxH, color, light, gap = 7) {
  for (let x = -4; x < BG_W + 6; x += rng.range(gap - 3, gap + 3)) pine(ctx, x, base + rng.range(-3, 3), rng.range(minH, maxH), color, light);
  rect(ctx, 0, base + 2, BG_W, BG_H - base, color);
}

// 黑塔
function tower(ctx, x, top, base, w, color, glow) {
  for (let y = top; y < base; y++) {
    const t = (y - top) / (base - top);
    const ww = Math.round(2 + w * t);
    rect(ctx, x - ww, y, ww * 2 + 1, 1, color);
  }
  if (glow) {
    disc(ctx, x, top + 2, 4, glow[0]);
    disc(ctx, x, top + 2, 2, glow[1]);
    px(ctx, x, top + 2, 'w');
  }
  for (let y = top + 12; y < base - 4; y += 9) px(ctx, x + ((y / 9) % 2 ? 1 : -1), y, 'm');
}

const DRAW = {
  town(ctx, rng) {
    gradient(ctx, 0, 120, ['k', 'k', 'K', 'n', 'm']);
    stars(ctx, rng, 120, 90);
    // 遠方的黑塔
    ridge(ctx, rng, 112, 6, 'K', 2);
    tower(ctx, 250, 6, 116, 9, 'k', ['m', 'M']);
    ridge(ctx, rng, 124, 4, 'k', 2);
    // 房屋
    const houses = [[4, 40, 30], [40, 34, 38], [80, 44, 26], [196, 40, 34], [232, 30, 42], [268, 48, 28], [292, 30, 36]];
    for (const [x, w, h] of houses) {
      const top = 150 - h;
      rect(ctx, x, top, w, h + 30, 'v');
      for (let i = 0; i <= w / 2 + 1; i++) rect(ctx, x - 2 + i, top - i * 0.7, w + 4 - i * 2, 1, 'U');
      rect(ctx, x - 2, top, w + 4, 2, 'x');
      for (let wx = x + 5; wx < x + w - 6; wx += 11) {
        for (let wy = top + 7; wy < 140; wy += 13) {
          if (rng.chance(0.75)) { rect(ctx, wx, wy, 5, 6, 'y'); rect(ctx, wx, wy, 5, 2, 'Y'); rect(ctx, wx + 2, wy, 1, 6, 'u'); } else rect(ctx, wx, wy, 5, 6, 'K');
        }
      }
    }
    // 石板路
    rect(ctx, 0, 150, BG_W, 30, 'K');
    for (let y = 152; y < BG_H; y += 5) for (let x = (y % 10) ? 0 : 5; x < BG_W; x += 10) { rect(ctx, x, y, 8, 3, 'n'); px(ctx, x, y, 'g'); }
    // 大燈
    const lx = 160;
    for (let y = 10; y < 90; y++) for (let x = 110; x < 210; x++) {
      const d = ((x - lx) / 46) ** 2 + ((y - 48) / 38) ** 2;
      if (d > 1) continue;
      const th = (BAYER4[y & 3][x & 3] + 0.5) / 16;
      if (th > 0.55 + d * 0.45) px(ctx, x, y, d < 0.3 ? 'U' : 'v');
    }
    rect(ctx, lx - 2, 70, 5, 80, 'k');
    rect(ctx, lx - 1, 70, 1, 80, 'n');
    rect(ctx, lx - 8, 146, 17, 6, 'k');
    rect(ctx, lx - 10, 56, 21, 4, 'k');
    rect(ctx, lx - 8, 40, 17, 16, 'k');
    rect(ctx, lx - 6, 42, 13, 13, 'y');
    rect(ctx, lx - 4, 44, 9, 9, 'Y');
    rect(ctx, lx - 2, 46, 5, 5, 'w');
    rect(ctx, lx - 6, 36, 13, 4, 'k');
    rect(ctx, lx - 1, 31, 3, 5, 'k');
  },

  forest(ctx, rng) {
    gradient(ctx, 0, 130, ['k', 'K', 'K', 'b', 'n']);
    stars(ctx, rng, 90, 80);
    // 月亮
    disc(ctx, 252, 32, 15, 'l');
    disc(ctx, 252, 32, 13, 'w');
    disc(ctx, 247, 28, 3, 'l'); disc(ctx, 258, 37, 2, 'l'); disc(ctx, 255, 25, 1, 'l');
    forestLine(ctx, rng, 112, 26, 46, 'K', null, 9);
    forestLine(ctx, rng, 132, 30, 52, 'D', 'd', 8);
    forestLine(ctx, rng, 150, 34, 60, 'k', 'D', 11);
    // 地面
    rect(ctx, 0, 150, BG_W, 30, 'k');
    for (let x = 0; x < BG_W; x += 2) { if (rng.chance(0.5)) px(ctx, x, 150, 'D'); if (rng.chance(0.15)) px(ctx, x, 149, 'd'); }
    for (let i = 0; i < 18; i++) { const x = rng.int(BG_W); const y = rng.range(152, 178); px(ctx, x, y, 'D'); px(ctx, x + 1, y, 'D'); }
  },

  castle(ctx, rng) {
    gradient(ctx, 0, 180, ['k', 'v', 'v', 'K', 'k']);
    // 後牆磚塊
    for (let y = 8; y < 150; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < BG_W; x += 16) { rect(ctx, x, y, 15, 7, 'K'); px(ctx, x, y, 'n'); }
    // 大窗（月光）
    for (const cx of [80, 240]) {
      rect(ctx, cx - 20, 22, 41, 70, 'k');
      disc(ctx, cx, 42, 20, 'k');
      rect(ctx, cx - 17, 26, 35, 66, 'b');
      disc(ctx, cx, 42, 17, 'b');
      for (let y = 26; y < 92; y++) for (let x = cx - 17; x <= cx + 17; x++) if (((x + y) & 3) === 0 && y > 50) px(ctx, x, y, 'K');
      rect(ctx, cx - 1, 25, 3, 67, 'k'); rect(ctx, cx - 17, 56, 35, 2, 'k');
      disc(ctx, cx + 8, 36, 5, 'l'); disc(ctx, cx + 8, 36, 4, 'w');
    }
    // 柱子
    for (const x of [16, 148, 300]) {
      rect(ctx, x - 9, 0, 18, 150, 'n');
      rect(ctx, x - 9, 0, 4, 150, 'g');
      rect(ctx, x + 6, 0, 3, 150, 'K');
      rect(ctx, x - 12, 140, 24, 10, 'g');
      rect(ctx, x - 12, 12, 24, 6, 'g');
    }
    // 旗幟
    for (const x of [48, 112, 208, 272]) {
      rect(ctx, x - 7, 10, 15, 48, 'R');
      rect(ctx, x - 7, 10, 3, 48, 'r');
      for (let i = 0; i < 8; i++) rect(ctx, x - 7 + i, 58 + Math.min(i, 7 - i), 15 - i * 2, 1, 'R');
      rect(ctx, x - 2, 24, 5, 5, 'y');
      rect(ctx, x - 9, 8, 19, 3, 'u');
    }
    // 地板
    rect(ctx, 0, 150, BG_W, 30, 'k');
    for (let y = 152; y < BG_H; y += 6) for (let x = (y % 12) ? 0 : 10; x < BG_W; x += 20) { rect(ctx, x, y, 19, 5, 'K'); rect(ctx, x, y, 19, 1, 'n'); }
    // 紅地毯
    for (let y = 150; y < BG_H; y++) { const w = 40 + (y - 150) * 2; rect(ctx, 160 - w / 2, y, w, 1, (y % 4) ? 'R' : 'v'); }
  },

  stars(ctx, rng) {
    gradient(ctx, 0, 180, ['k', 'K', 'm', 'K', 'k']);
    // 星雲
    for (let i = 0; i < 700; i++) {
      const a = rng.next() * Math.PI * 2; const r = Math.pow(rng.next(), 0.6) * 70;
      const x = 200 + Math.cos(a) * r * 1.6; const y = 70 + Math.sin(a) * r * 0.6;
      px(ctx, x, y, r < 25 ? 'M' : r < 45 ? 'm' : 'b');
    }
    stars(ctx, rng, 260, 180, ['l', 'G', 'w', 'c', 'Y']);
    // 星座連線
    const pts = [[40, 30], [62, 22], [80, 40], [70, 60], [100, 52]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = pts[i]; const [c, d] = pts[i + 1];
      for (let t = 0; t <= 1; t += 0.04) px(ctx, a + (c - a) * t, b + (d - b) * t, 'g');
    }
    for (const [x, y] of pts) { px(ctx, x, y, 'w'); px(ctx, x - 1, y, 'c'); px(ctx, x + 1, y, 'c'); px(ctx, x, y - 1, 'c'); px(ctx, x, y + 1, 'c'); }
    // 浮空平台
    const isle = (cx, cy, w, h) => {
      for (let y = 0; y < h; y++) { const ww = Math.round(w * (1 - y / h) ** 0.7); rect(ctx, cx - ww, cy + y, ww * 2, 1, y < 2 ? 'g' : y < 5 ? 'n' : 'K'); }
      rect(ctx, cx - w, cy - 1, w * 2, 1, 'G');
    };
    isle(160, 150, 150, 30);
    isle(40, 96, 22, 12);
    isle(286, 108, 18, 10);
    for (let x = 14; x < 306; x += 3) if (rng.chance(0.3)) px(ctx, x, 149, 'c');
  },

  void(ctx, rng) {
    gradient(ctx, 0, 180, ['k', 'k', 'K', 'k', 'k']);
    // 漩渦
    for (let i = 0; i < 1600; i++) {
      const t = rng.next() * 18; const r = t * 5.5;
      const x = 160 + Math.cos(t) * r * 1.5; const y = 82 + Math.sin(t) * r * 0.75;
      px(ctx, x, y, t < 5 ? 'c' : t < 10 ? 'b' : 'K');
    }
    stars(ctx, rng, 80, 180, ['n', 'g', 'c']);
    // 飄落的書頁
    for (let i = 0; i < 26; i++) {
      const x = rng.int(BG_W - 10); const y = rng.int(BG_H - 12);
      const w = rng.range(5, 9); const h = rng.range(6, 10);
      rect(ctx, x, y, w, h, rng.chance(0.5) ? 't' : 'T');
      for (let j = 2; j < h - 1; j += 2) rect(ctx, x + 1, y + j, w - 2, 1, 'u');
    }
    rect(ctx, 0, 156, BG_W, 24, 'k');
    for (let x = 0; x < BG_W; x += 3) px(ctx, x, 156, 'n');
  },

  shop(ctx, rng) {
    gradient(ctx, 0, 180, ['v', 'U', 'v', 'k']);
    // 帳篷布條紋
    for (let x = 0; x < BG_W; x += 20) rect(ctx, x, 0, 10, 140, 'v');
    for (let i = 0; i < 20; i++) rect(ctx, 0, i, BG_W, 1, i % 2 ? 'R' : 'x');
    for (let x = 0; x < BG_W; x += 16) for (let i = 0; i < 8; i++) rect(ctx, x + i, 20 + i, 16 - i * 2, 1, (x / 16) % 2 ? 'R' : 'y');
    // 貨架
    for (const y of [56, 96]) {
      rect(ctx, 10, y, 300, 4, 'u');
      rect(ctx, 10, y + 4, 300, 2, 'U');
      for (let x = 16; x < 300; x += rng.range(10, 18)) {
        const kind = rng.int(3);
        const col = rng.pick(['r', 'B', 'f', 'y', 'M', 'c']);
        if (kind === 0) { rect(ctx, x, y - 8, 6, 8, col); rect(ctx, x + 2, y - 11, 2, 3, 'l'); px(ctx, x + 1, y - 7, 'w'); }
        else if (kind === 1) { rect(ctx, x, y - 12, 4, 12, rng.pick(['R', 'b', 'F', 'm'])); rect(ctx, x + 4, y - 10, 4, 10, rng.pick(['U', 'x', 'd'])); }
        else { disc(ctx, x + 3, y - 4, 3, col); px(ctx, x + 2, y - 5, 'w'); }
      }
    }
    // 燈
    for (const x of [60, 260]) { rect(ctx, x, 20, 1, 12, 'k'); rect(ctx, x - 3, 32, 7, 8, 'y'); rect(ctx, x - 2, 33, 5, 6, 'Y'); }
    // 櫃檯
    rect(ctx, 0, 140, BG_W, 40, 'v');
    rect(ctx, 0, 140, BG_W, 3, 'u');
    for (let x = 0; x < BG_W; x += 24) rect(ctx, x, 143, 1, 37, 'U');
  },

  rest(ctx, rng) {
    DRAW.forest(ctx, rng);
    // 營火光暈（地面上的暖光）
    for (let y = 140; y < 172; y++) for (let x = 90; x < 230; x++) {
      const d = ((x - 160) / 70) ** 2 + ((y - 158) / 16) ** 2;
      if (d > 1) continue;
      const th = (BAYER4[y & 3][x & 3] + 0.5) / 16;
      if (d < 0.25 && th > 0.35) px(ctx, x, y, 'x');
      else if (d < 0.6 && th > 0.6) px(ctx, x, y, 'U');
      else if (th > 0.88) px(ctx, x, y, 'v');
    }
  },


  title(ctx, rng) {
    gradient(ctx, 0, 140, ['k', 'k', 'K', 'm', 'R']);
    stars(ctx, rng, 160, 110);
    ridge(ctx, rng, 120, 8, 'K', 2);
    tower(ctx, 160, 2, 128, 16, 'k', ['m', 'M']);
    ridge(ctx, rng, 136, 5, 'k', 2);
    forestLine(ctx, rng, 160, 18, 34, 'k', 'K', 10);
    rect(ctx, 0, 160, BG_W, 20, 'k');
  },
};

const cache = new Map();
export function bgCanvas(name, seed = 1) {
  const key = name + ':' + seed;
  if (cache.has(key)) return cache.get(key);
  const c = canvas();
  const ctx = c.getContext('2d');
  (DRAW[name] || DRAW.forest)(ctx, new RNG('bg|' + name + '|' + seed));
  cache.set(key, c);
  return c;
}
export function bgURL(name, seed = 1) {
  const key = 'u:' + name + ':' + seed;
  if (cache.has(key)) return cache.get(key);
  const u = bgCanvas(name, seed).toDataURL();
  cache.set(key, u);
  return u;
}
export const BG_NAMES = Object.keys(DRAW);
