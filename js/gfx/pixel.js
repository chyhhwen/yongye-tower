// 像素繪圖器：用簡單的幾何造型＋自動光影＋自動描邊來畫像素圖
import { RAMPS, rgb } from './palette.js';

const L = (() => { const v = [-0.5, -0.68, 0.55]; const m = Math.hypot(...v); return v.map((x) => x / m); })();
const BAYER = [[0, 0.5], [0.75, 0.25]];

function ramp(r) {
  if (Array.isArray(r)) return r;
  if (typeof r === 'string' && RAMPS[r]) return RAMPS[r];
  return [r, r, r, r];
}

export class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.a = new Array(w * h).fill(null);
  }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, ch) {
    x = Math.floor(x); y = Math.floor(y);
    if (!this.inb(x, y)) return;
    this.a[y * this.w + x] = ch === '.' ? null : ch;
  }
  get(x, y) { return this.inb(x, y) ? this.a[y * this.w + x] : null; }
  px(x, y, ch) { this.set(x, y, ch); return this; }
  pxs(list, ch) { for (const [x, y] of list) this.set(x, y, ch); return this; }

  // 依法向量給色
  level(I, x, y, o) {
    const d = o.dither ? (BAYER[y & 1][x & 1] - 0.375) * 0.22 : 0;
    const t = o.thr || [-0.12, 0.28, 0.74];
    const v = I + d + (o.bright || 0);
    if (v < t[0]) return 0;
    if (v < t[1]) return 1;
    if (v < t[2]) return 2;
    return 3;
  }

  // 有立體感的橢圓
  ell(cx, cy, rx, ry, r, o = {}) {
    const R = ramp(r);
    const x0 = Math.floor(cx - rx - 1); const x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1); const y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        const q = nx * nx + ny * ny;
        if (q > 1) continue;
        if (o.clip && !o.clip(x, y)) continue;
        if (o.flat !== undefined) { this.set(x, y, R[o.flat]); continue; }
        const nz = Math.sqrt(Math.max(0, 1 - q));
        const I = nx * L[0] + ny * L[1] + nz * L[2];
        this.set(x, y, R[this.level(I, x, y, o)]);
      }
    }
    return this;
  }

  // 矩形：shade = 'cyl'（左右圓弧）| 'box'（上亮下暗）| 'flat'
  rect(x, y, w, h, r, o = {}) {
    const R = ramp(r);
    const shade = o.shade || 'box';
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const X = x + i; const Y = y + j;
        if (o.clip && !o.clip(X, Y)) continue;
        let c;
        if (shade === 'flat') c = R[o.flat ?? 2];
        else if (shade === 'cyl') {
          const nx = w > 1 ? (i + 0.5) / w * 2 - 1 : 0;
          const ny = (o.tilt || 0.15) * (h > 1 ? (j / (h - 1)) * 2 - 1 : 0);
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx));
          c = R[this.level(nx * L[0] + ny * 0.8 + nz * L[2] - 0.05, X, Y, o)];
        } else {
          let lv = 2;
          if (j === 0 && h > 2) lv = 3;
          else if (j >= h - 1 && h > 2) lv = 1;
          if (i === w - 1 && w > 2 && j > 0) lv = Math.min(lv, 1);
          if (i === 0 && w > 2 && j > 0 && j < h - 1 && o.leftLight) lv = 3;
          c = R[lv];
        }
        this.set(X, Y, c);
      }
    }
    return this;
  }

  // 多邊形（像素中心取樣）＋邊緣光影
  poly(pts, r, o = {}) {
    const R = ramp(r);
    let minx = Infinity; let maxx = -Infinity; let miny = Infinity; let maxy = -Infinity;
    for (const [x, y] of pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
    const inside = (px, py) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i]; const [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const m = new Set();
    for (let y = Math.floor(miny); y <= Math.ceil(maxy); y++) {
      for (let x = Math.floor(minx); x <= Math.ceil(maxx); x++) {
        if (inside(x + 0.5, y + 0.5) && (!o.clip || o.clip(x, y))) m.add(y * 4096 + x);
      }
    }
    this.fillMask(m, R, o);
    return this;
  }

  fillMask(m, R, o = {}) {
    const has = (x, y) => m.has(y * 4096 + x);
    for (const k of m) {
      const y = Math.floor(k / 4096); const x = k - y * 4096;
      let lv = o.flat ?? 2;
      if (o.flat === undefined) {
        if (!has(x, y - 1) || (o.leftLight && !has(x - 1, y))) lv = 3;
        if (!has(x, y + 1) || !has(x + 1, y)) lv = 1;
        if (o.deep && !has(x, y + 2) && has(x, y + 1)) lv = Math.min(lv, 1);
      }
      this.set(x, y, R[lv]);
    }
  }

  // 粗線
  line(x0, y0, x1, y1, ch, th = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) this.set(Math.round(x) + a - Math.floor(th / 2), Math.round(y) + b - Math.floor(th / 2), ch);
    }
    return this;
  }

  // 依字串圖章繪製（'.' 或空白為略過）
  rows(x, y, rows, map) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        let ch = row[i];
        if (ch === '.' || ch === ' ') continue;
        if (map && map[ch]) ch = map[ch];
        this.set(x + i, y + j, ch);
      }
    });
    return this;
  }

  // 左半鏡射到右半
  mirror(cx = this.w / 2) {
    const half = Math.floor(cx);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < half; x++) {
        const mx = Math.round(2 * cx - 1 - x);
        if (mx >= 0 && mx < this.w) this.a[y * this.w + mx] = this.a[y * this.w + x];
      }
    }
    return this;
  }

  flipX() {
    for (let y = 0; y < this.h; y++) {
      const row = this.a.slice(y * this.w, y * this.w + this.w).reverse();
      for (let x = 0; x < this.w; x++) this.a[y * this.w + x] = row[x];
    }
    return this;
  }

  // 清除（挖空）
  clear(x, y) { if (this.inb(x, y)) this.a[y * this.w + x] = null; return this; }
  erase(fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (fn(x, y)) this.a[y * this.w + x] = null;
    return this;
  }

  // 重新著色
  recolor(map) {
    for (let i = 0; i < this.a.length; i++) if (this.a[i] && map[this.a[i]] !== undefined) this.a[i] = map[this.a[i]];
    return this;
  }

  // 自動描邊
  outline(ch = 'k', diag = false) {
    const add = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.a[y * this.w + x]) continue;
        const n = this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)
          || (diag && (this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1) || this.get(x + 1, y + 1)));
        if (n) add.push([x, y]);
      }
    }
    for (const [x, y] of add) this.a[y * this.w + x] = ch;
    return this;
  }

  // 疊上另一張
  stamp(other, ox, oy) {
    for (let y = 0; y < other.h; y++) for (let x = 0; x < other.w; x++) {
      const c = other.a[y * other.w + x];
      if (c) this.set(ox + x, oy + y, c);
    }
    return this;
  }

  toCanvas(scale = 1) {
    const c = document.createElement('canvas');
    c.width = this.w * scale;
    c.height = this.h * scale;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(this.w, this.h);
    for (let i = 0; i < this.a.length; i++) {
      const ch = this.a[i];
      if (!ch) continue;
      const v = rgb(ch);
      if (!v) continue;
      img.data[i * 4] = v[0]; img.data[i * 4 + 1] = v[1]; img.data[i * 4 + 2] = v[2]; img.data[i * 4 + 3] = 255;
    }
    if (scale === 1) { ctx.putImageData(img, 0, 0); return c; }
    const tmp = document.createElement('canvas');
    tmp.width = this.w; tmp.height = this.h;
    tmp.getContext('2d').putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tmp, 0, 0, c.width, c.height);
    return c;
  }
}

// 以 1px 外框擴大畫布再描邊
export function finish(p, o = {}) {
  const q = new Pix(p.w + 2, p.h + 2);
  q.stamp(p, 1, 1);
  if (o.outline !== false) q.outline(o.outlineColor || 'k');
  return q;
}
