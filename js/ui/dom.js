// DOM 小工具、舞台縮放、提示框、模態視窗
export const W = 640;
export const H = 360;
export let scale = 1;
let offX = 0;
let offY = 0;

export const stage = () => document.getElementById('stage');
export const screenEl = () => document.getElementById('screen');
export const overlay = () => document.getElementById('overlay');
export const tipsLayer = () => document.getElementById('tips');

// h('div.a.b', {attrs}, ...children)
export function h(sel, attrs, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return el;
}
export function img(src, w, hh, cls) {
  const i = new Image();
  i.src = src;
  i.draggable = false;
  if (w) i.width = w;
  if (hh) i.height = hh;
  if (cls) i.className = cls;
  return i;
}
export function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); return el; }
export const pos = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; return el; };

// ---------- 縮放 ----------
export function fitStage() {
  const st = stage();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  scale = Math.min(vw / W, vh / H);
  if (scale > 1) {
    // 盡量用整數倍，畫素更銳利
    const fl = Math.floor(scale);
    if (scale - fl < 0.15 && fl >= 1) scale = fl;
  }
  offX = Math.round((vw - W * scale) / 2);
  offY = Math.round((vh - H * scale) / 2);
  st.style.transform = `translate(${offX}px, ${offY}px) scale(${scale})`;
}
export function toStage(cx, cy) { return { x: (cx - offX) / scale, y: (cy - offY) / scale }; }
export function rectOf(el) {
  const r = el.getBoundingClientRect();
  const a = toStage(r.left, r.top);
  return { x: a.x, y: a.y, w: r.width / scale, h: r.height / scale, cx: a.x + r.width / scale / 2, cy: a.y + r.height / scale / 2 };
}

// ---------- 提示框 ----------
let tipOwner = null;
export function showTips(anchor, items, side = 'auto') {
  hideTips();
  if (!items || !items.length) return;
  const layer = tipsLayer();
  const box = h('div.tipstack');
  for (const it of items) {
    if (!it) continue;
    const t = h('div.tip');
    if (it.title) t.appendChild(h('b', { html: it.title }));
    if (it.text) t.appendChild(h('span', { html: String(it.text).replace(/\n/g, '<br>') }));
    box.appendChild(t);
  }
  layer.appendChild(box);
  const r = anchor.nodeType ? rectOf(anchor) : anchor;
  const bw = box.offsetWidth;
  const bh = box.offsetHeight;
  let x;
  let y;
  if (side === 'above') { x = r.cx - bw / 2; y = r.y - bh - 4; }
  else if (side === 'below') { x = r.cx - bw / 2; y = r.y + r.h + 4; }
  else if (side === 'left' || (side === 'auto' && r.cx > W / 2)) { x = r.x - bw - 4; y = r.y; }
  else { x = r.x + r.w + 4; y = r.y; }
  x = Math.max(2, Math.min(W - bw - 2, x));
  y = Math.max(2, Math.min(H - bh - 2, y));
  box.style.left = x + 'px';
  box.style.top = y + 'px';
  tipOwner = anchor;
}
export function hideTips() { clear(tipsLayer()); tipOwner = null; }

// 掛上提示：滑鼠移入顯示；觸控長按顯示
export const TipCtl = { block: false };
export function tip(el, getItems, side) {
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !TipCtl.block) showTips(el, typeof getItems === 'function' ? getItems() : getItems, side); });
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && tipOwner === el) hideTips(); });
  let timer = null;
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    clearTimeout(timer);
    timer = setTimeout(() => { if (TipCtl.block) return; showTips(el, typeof getItems === 'function' ? getItems() : getItems, side); el.dataset.tipShown = '1'; }, 380);
  });
  const end = () => { clearTimeout(timer); if (el.dataset.tipShown) { setTimeout(() => { if (tipOwner === el) hideTips(); }, 1600); delete el.dataset.tipShown; } };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  return el;
}

// ---------- 提示訊息 ----------
export function toast(text, cls = '') {
  const t = h('div.toast.panel' + (cls ? '.' + cls : ''), { html: text });
  overlay().appendChild(t);
  setTimeout(() => t.remove(), 2300);
}

// ---------- 模態視窗 ----------
export function modal(content, opts = {}) {
  const m = h('div.modal');
  const box = h('div.box.panel', content);
  if (opts.width) box.style.width = opts.width + 'px';
  m.appendChild(box);
  let closed = false;
  const close = (v) => {
    if (closed) return;
    closed = true;
    m.remove();
    hideTips();
    if (opts.onClose) opts.onClose(v);
  };
  if (opts.closable !== false) {
    m.addEventListener('pointerdown', (e) => { if (e.target === m) close(); });
  }
  overlay().appendChild(m);
  return { el: m, box, close };
}

export function confirmBox(text, okText = '確定', cancelText = '取消') {
  return new Promise((res) => {
    const m = modal([
      h('div', { style: { maxWidth: '300px', lineHeight: '16px', whiteSpace: 'pre-wrap', textAlign: 'center', padding: '4px' }, html: text }),
      h('div.row', { style: { justifyContent: 'center', gap: '8px', marginTop: '6px' } },
        h('button.btn.primary', { onclick: () => { m.close(true); } }, okText),
        cancelText ? h('button.btn', { onclick: () => { m.close(false); } }, cancelText) : null),
    ], { onClose: (v) => res(!!v) });
  });
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function nextFrame() { return new Promise((r) => requestAnimationFrame(() => r())); }
