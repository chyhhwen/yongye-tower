// 特效：粒子、震動、傷害數字、大字
import { PAL } from '../gfx/palette.js';
import { h, overlay, screenEl } from './dom.js';
import { Speed } from '../engine/util.js';

const C = (c) => PAL[c] || c;
const rand = (a, b) => a + Math.random() * (b - a);

export const Settings = { shake: true, reduced: false };

class FXLayer {
  constructor() {
    this.ps = [];
    this.ambient = null;
    this.ambientPs = [];
    this.raf = 0;
    this.shakeAmt = 0;
    this.last = 0;
  }
  attach(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.tick(t));
  }
  add(p) {
    p.age = 0;
    p.life = p.life || 0.6;
    p.size = p.size || 2;
    p.vx = p.vx || 0; p.vy = p.vy || 0;
    p.g = p.g || 0; p.drag = p.drag ?? 0.92;
    this.ps.push(p);
    if (this.ps.length > 900) this.ps.splice(0, this.ps.length - 900);
    return p;
  }
  burst(x, y, n, o = {}) {
    const cols = o.colors || ['w'];
    for (let i = 0; i < n; i++) {
      const a = o.angle !== undefined ? o.angle + rand(-(o.spread ?? Math.PI), o.spread ?? Math.PI) : rand(0, Math.PI * 2);
      const s = rand(o.speedMin ?? 40, o.speed ?? 160);
      this.add({
        x: x + rand(-(o.jx || 0), o.jx || 0), y: y + rand(-(o.jy || 0), o.jy || 0),
        vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(o.lifeMin ?? 0.3, o.life ?? 0.7),
        color: C(cols[Math.floor(Math.random() * cols.length)]), size: o.size ? (Array.isArray(o.size) ? Math.round(rand(o.size[0], o.size[1])) : o.size) : 2,
        g: o.g ?? 0, drag: o.drag ?? 0.9, shape: o.shape, fade: o.fade,
      });
    }
  }
  ring(x, y, color, r = 30, life = 0.35, width = 2) { this.add({ x, y, shape: 'ring', color: C(color), r0: 4, r1: r, life, width, drag: 1 }); }
  slash(x, y, ang = -0.7, len = 46, color = 'w', life = 0.22) { this.add({ x, y, shape: 'slash', ang, len, color: C(color), life, drag: 1 }); }
  flash(color = 'w', life = 0.12, alpha = 0.6) { this.add({ x: 0, y: 0, shape: 'flash', color: C(color), life, alpha, drag: 1 }); }
  beam(x0, y0, x1, y1, color, life = 0.25, width = 4) { this.add({ x: x0, y: y0, x1, y1, shape: 'beam', color: C(color), life, width, drag: 1 }); }
  bolt(x0, y0, x1, y1, color = 'Y', life = 0.25) {
    const pts = [[x0, y0]];
    const n = 7;
    for (let i = 1; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n + rand(-8, 8), y0 + ((y1 - y0) * i) / n + rand(-8, 8)]);
    pts.push([x1, y1]);
    this.add({ x: x0, y: y0, pts, shape: 'zig', color: C(color), life, drag: 1 });
  }
  // 精靈圖化為像素粒子
  dissolve(canvas, rect, scale, colorsOverride) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width: w, height: hh } = canvas;
    const data = ctx.getImageData(0, 0, w, hh).data;
    const step = Math.max(1, Math.round(Math.sqrt((w * hh) / 520)));
    for (let y = 0; y < hh; y += step) {
      for (let x = 0; x < w; x += step) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 128) continue;
        const col = colorsOverride ? colorsOverride[Math.floor(Math.random() * colorsOverride.length)] : `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
        this.add({
          x: rect.x + x * scale, y: rect.y + y * scale, vx: rand(-30, 50), vy: rand(-70, -10) - (hh - y) * 0.6,
          life: rand(0.5, 1.2) + (y / hh) * 0.4, color: C(col), size: Math.max(2, Math.round(scale * step)), g: -20, drag: 0.96, delay: (hh - y) / hh * 0.25,
        });
      }
    }
  }
  setAmbient(kind) { this.ambient = kind; this.ambientPs = []; }
  spawnAmbient(dt) {
    const k = this.ambient;
    if (!k || Settings.reduced) return;
    const rate = { forest: 3, rest: 9, castle: 2.5, stars: 5, void: 4, town: 3, title: 3, shop: 1.5 }[k] || 0;
    if (Math.random() > rate * dt) return;
    if (this.ambientPs.length > 60) return;
    let p;
    if (k === 'forest' || k === 'town' || k === 'title') p = { x: rand(0, 640), y: rand(120, 300), vx: rand(-6, 6), vy: rand(-8, -2), life: rand(3, 6), color: C(Math.random() < 0.7 ? 'Y' : 'f'), size: 2, blink: true };
    else if (k === 'rest') p = { x: 320 + rand(-24, 24), y: 290, vx: rand(-10, 10), vy: rand(-40, -20), life: rand(1, 2.2), color: C(Math.random() < 0.5 ? 'o' : 'y'), size: 2 };
    else if (k === 'castle') p = { x: rand(0, 640), y: rand(0, 300), vx: rand(2, 8), vy: rand(2, 6), life: rand(4, 7), color: C('G'), size: 1, alpha: 0.6 };
    else if (k === 'stars') p = { x: rand(0, 640), y: rand(0, 300), vx: 0, vy: 0, life: rand(0.6, 1.4), color: C(Math.random() < 0.5 ? 'w' : 'c'), size: 2, twinkle: true };
    else if (k === 'void') p = { x: rand(0, 640), y: -8, vx: rand(-10, 10), vy: rand(8, 20), life: rand(6, 10), color: C(Math.random() < 0.5 ? 't' : 'T'), size: 4, sway: rand(0, 6) };
    else if (k === 'shop') p = { x: rand(0, 640), y: rand(40, 250), vx: rand(-3, 3), vy: rand(-4, -1), life: rand(2, 4), color: C('Y'), size: 1, alpha: 0.7 };
    if (p) { p.age = 0; p.drag = 1; p.g = 0; this.ambientPs.push(p); }
  }
  shake(amt = 4) { if (Settings.shake) this.shakeAmt = Math.max(this.shakeAmt, amt); }
  tick(t) {
    const dt = Math.min(0.05, (t - (this.last || t)) / 1000);
    this.last = t;
    this.raf = requestAnimationFrame((tt) => this.tick(tt));
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 640, 360);
    this.spawnAmbient(dt);
    // 環境粒子
    for (let i = this.ambientPs.length - 1; i >= 0; i--) {
      const p = this.ambientPs[i];
      p.age += dt;
      if (p.age >= p.life) { this.ambientPs.splice(i, 1); continue; }
      p.x += (p.vx + (p.sway ? Math.sin(p.age * 2 + p.sway) * 12 : 0)) * dt;
      p.y += p.vy * dt;
      const k = p.age / p.life;
      let a = Math.min(1, k * 4, (1 - k) * 3) * (p.alpha || 1);
      if (p.blink) a *= 0.5 + 0.5 * Math.sin(p.age * 5);
      if (p.twinkle) a = Math.sin(k * Math.PI);
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = p.color;
      if (p.size >= 4) { ctx.fillRect(Math.round(p.x), Math.round(p.y), 4, 5); ctx.fillStyle = C('u'); ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y) + 2, 2, 1); }
      else ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      if (p.twinkle && a > 0.6) { ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y), 6, 2); ctx.fillRect(Math.round(p.x), Math.round(p.y) - 2, 2, 6); }
    }
    ctx.globalAlpha = 1;
    // 特效粒子
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const p = this.ps[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.age += dt;
      if (p.age >= p.life) { this.ps.splice(i, 1); continue; }
      const k = p.age / p.life;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.shape === 'ring') {
        ctx.globalAlpha = 1 - k;
        ctx.lineWidth = p.width;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * Math.sqrt(k), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'slash') {
        ctx.globalAlpha = 1 - k;
        const L = p.len * (0.6 + k * 0.6);
        const dx = Math.cos(p.ang) * L / 2; const dy = Math.sin(p.ang) * L / 2;
        ctx.lineWidth = Math.max(1, 5 * (1 - k));
        ctx.beginPath(); ctx.moveTo(p.x - dx, p.y - dy); ctx.lineTo(p.x + dx, p.y + dy); ctx.stroke();
      } else if (p.shape === 'flash') {
        ctx.globalAlpha = p.alpha * (1 - k);
        ctx.fillRect(0, 0, 640, 360);
      } else if (p.shape === 'beam') {
        ctx.globalAlpha = 1 - k;
        ctx.lineWidth = p.width * (1 - k * 0.6);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x1, p.y1); ctx.stroke();
      } else if (p.shape === 'zig') {
        ctx.globalAlpha = k < 0.5 ? 1 : (1 - k) * 2;
        ctx.lineWidth = 2;
        ctx.beginPath();
        p.pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      } else {
        ctx.globalAlpha = p.fade === false ? 1 : Math.min(1, (1 - k) * 1.6);
        const s = p.shrink ? Math.max(1, Math.round(p.size * (1 - k))) : p.size;
        ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
      }
    }
    ctx.globalAlpha = 1;
    // 畫面震動
    const sc = screenEl();
    if (this.shakeAmt > 0.3) {
      const a = this.shakeAmt;
      sc.style.transform = `translate(${Math.round(rand(-a, a))}px, ${Math.round(rand(-a, a))}px)`;
      this.shakeAmt *= Math.pow(0.0008, dt);
    } else if (this.shakeAmt) {
      this.shakeAmt = 0;
      sc.style.transform = '';
    }
  }
  clear() { this.ps = []; }
}

export const FX = new FXLayer();

// 浮動數字
export function floatNum(x, y, text, color = 'w', size = '') {
  const el = h('div.dmgnum' + (size ? '.' + size : ''), { style: { left: x + 'px', top: y + 'px', color: C(color) } }, text);
  overlay().appendChild(el);
  setTimeout(() => el.remove(), 950 / Speed.mult + 50);
  return el;
}
export function bigText(text, y = 110, color = 'Y', x = 320) {
  const el = h('div.bigtext', { style: { top: y + 'px', left: x + 'px', color: C(color) } }, text);
  overlay().appendChild(el);
  setTimeout(() => el.remove(), 1150);
  return el;
}
