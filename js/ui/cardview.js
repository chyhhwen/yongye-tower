// 卡牌外觀與文字
import { CARDS, cv, baseCost, cardKw, cardText, TYPE_NAMES, RARITY_NAMES, CLASS_NAMES } from '../data/cards.js';
import { keywordInfo } from '../data/keywords.js';
import { iconURL } from '../gfx/icons.js';
import { h, img, tip } from './dom.js';

const PREFIX_KW = ['固有', '保留', '虛無', '不能打出'];

function numSpan(v, base) {
  if (v === undefined || v === null) return '?';
  if (base !== undefined && v > base) return `<span class="num-up">${v}</span>`;
  if (base !== undefined && v < base) return `<span class="num-down">${v}</span>`;
  return String(v);
}

// 產生卡牌敘述 HTML；g 為戰鬥（可省略），target 為預覽目標
export function cardHTML(card, g = null, target = null) {
  const d = CARDS[card.id];
  let text = cardText(card) || '';
  text = text.replace(/\{(\w+)\}/g, (_, k) => {
    const raw = cv(card, k);
    const baseDef = d.v[k];
    if (g && k === 'dmg') {
      const v = g.previewDamage(card, target);
      const base = (raw || 0) + (d.extraDmg ? d.extraDmg(g, card) : 0);
      return numSpan(v, base);
    }
    if (g && k === 'block') {
      const v = g.calcBlock(raw || 0);
      return numSpan(v, raw);
    }
    if (card.up && baseDef !== undefined && raw !== baseDef) return `<span class="num-up">${raw}</span>`;
    if (card.bonus && card.bonus[k]) return `<span class="num-up">${raw}</span>`;
    return raw === undefined ? '?' : String(raw);
  });
  text = text.replace(/\*([^*]+)\*/g, '<span class="kw">$1</span>');
  const kw = cardKw(card);
  const pre = kw.filter((k) => PREFIX_KW.includes(k));
  let html = '';
  if (pre.length) html += pre.map((k) => `<span class="kw">${k}</span>`).join('、') + '。<br>';
  html += text;
  if (kw.includes('消耗')) html += (text ? '<br>' : '') + '<span class="kw">消耗</span>。';
  if (g && d.dyn) html += `<span class="gold-t">${d.dyn(g, card)}</span>`;
  return html;
}

// 卡牌中提到的關鍵字說明
export function cardTips(card) {
  const d = CARDS[card.id];
  const words = new Set();
  const t = cardText(card) || '';
  for (const m of t.matchAll(/\*([^*]+)\*/g)) words.add(m[1]);
  for (const k of cardKw(card)) words.add(k);
  if (d.elem) words.add('元素反應');
  if (d.type === 'power') words.add('能力');
  if (d.cls === 'soul') words.add('魂魄');
  const out = [];
  for (const w of words) { const i = keywordInfo(w); if (i) out.push(i); }
  if (d.flavor) out.push({ title: '', text: `<span class="muted">${d.flavor}</span>` });
  return out;
}

export function costLabel(card, g) {
  const d = CARDS[card.id];
  if (d.cost === -1 || cardKw(card).includes('不能打出')) return null;
  const base = baseCost(card);
  if (base === 'X') return { text: 'X', cls: '' };
  if (!g) return { text: String(base), cls: card.up && d.upCost !== undefined && d.upCost < d.cost ? 'cheap' : '' };
  const c = g.costOf(card);
  return { text: String(c), cls: c < base ? 'cheap' : c > base ? 'dear' : '' };
}

export function cardEl(card, opts = {}) {
  const d = CARDS[card.id];
  const g = opts.g || null;
  const el = h(`div.card.cls-${d.cls}.r-${d.rarity}`);
  if (card.up) el.classList.add('up');
  el.appendChild(h('div.frame'));
  const cl = costLabel(card, g);
  if (cl) el.appendChild(h('div.cost' + (cl.cls ? '.' + cl.cls : ''), cl.text));
  const name = d.name + (card.up ? '+' : '');
  el.appendChild(h('div.cname', { style: name.length > 5 ? { letterSpacing: '-1px' } : null }, name));
  const art = h('div.art');
  if (d.art) art.appendChild(img(iconURL(d.art), 32, 32));
  el.appendChild(art);
  el.appendChild(h('div.ctype', `${CLASS_NAMES[d.cls] && d.cls !== 'knight' && d.cls !== 'mage' && d.cls !== 'rogue' ? CLASS_NAMES[d.cls] + '・' : ''}${TYPE_NAMES[d.type] || ''}`));
  if (d.rarity !== 'starter' && d.rarity !== 'special') el.appendChild(h('div.rare-pip', { title: RARITY_NAMES[d.rarity] }));
  const html = cardHTML(card, g, opts.target || null);
  const plain = html.replace(/<[^>]+>/g, '');
  el.appendChild(h('div.ctext' + (plain.length > 30 ? '.small' : ''), h('span', { html })));
  el._card = card;
  if (opts.tips !== false) tip(el, () => cardTips(card), opts.tipSide || 'auto');
  return el;
}

// 更新卡牌上會隨戰鬥變化的數字
export function refreshCardEl(el, g, target) {
  const card = el._card;
  if (!card) return;
  const t = el.querySelector('.ctext');
  if (t) t.innerHTML = '<span>' + cardHTML(card, g, target) + '</span>';
  const c = el.querySelector('.cost');
  const cl = costLabel(card, g);
  if (c && cl) { c.textContent = cl.text; c.className = 'cost' + (cl.cls ? ' ' + cl.cls : ''); }
}

export function cardWrap(card, opts = {}) {
  const w = h('div.cardwrap');
  const c = cardEl(card, opts);
  w.appendChild(c);
  return w;
}
