// 共用介面元件：狀態列、牌組檢視、選牌、對話、設定、狀態圖示
import { CARDS, canUpgrade } from '../data/cards.js';
import { RELICS } from '../data/relics.js';
import { POTIONS } from '../data/potions.js';
import { STATUS } from '../data/statuses.js';
import { HEROES } from '../data/heroes.js';
import { SPEAKERS } from '../data/story.js';
import { iconURL } from '../gfx/icons.js';
import { spriteURL, spriteSize } from '../gfx/sprites.js';
import { h, img, tip, modal, overlay, clear, hideTips, sleep } from './dom.js';
import { cardEl } from './cardview.js';
import { Audio, sfx } from '../audio/audio.js';
import { Speed } from '../engine/util.js';
import { FX, Settings } from './fx.js';

export const STATUS_BG = {
  red: '#a22633', blue: '#124e89', grey: '#5a6988', pink: '#b55088', brown: '#733e39', orange: '#be4a2f', crimson: '#7a1c2a',
  yellow: '#a8781c', green: '#3e8948', cyan: '#0a7fb8', purple: '#68386c', power: '#265c42',
};

export function relicTips(id, inst) {
  const d = RELICS[id];
  if (!d) return [];
  const rar = { starter: '起始', common: '普通', uncommon: '罕見', rare: '稀有', boss: '首領', shop: '商店', event: '事件' }[d.rarity] || '';
  const out = [{ title: `${d.name} <span class="muted">${rar}</span>`, text: d.desc + (inst && d.counter ? `<br><span class="gold-t">計數：${inst.counter || 0}</span>` : '') }];
  if (d.flavor) out.push({ text: `<span class="muted">${d.flavor}</span>` });
  return out;
}
export function relicIcon(id, inst, size = 18) {
  const d = RELICS[id];
  const el = h('div.relic', { style: { width: size + 'px', height: size + 'px' } }, img(iconURL(d ? d.icon : 'question:white'), size, size));
  if (inst && d && d.counter && inst.counter) el.appendChild(h('span.cnt', String(inst.counter)));
  if (inst && inst.used) el.classList.add('used');
  el.dataset.relic = id;
  tip(el, () => relicTips(id, inst), 'below');
  return el;
}
export function potionTips(id) {
  const d = POTIONS[id];
  if (!d) return [{ title: '空的藥水欄' }];
  return [{ title: d.name, text: d.desc + (d.use ? '' : '<br><span class="muted">（被動觸發）</span>') }];
}
export function potionIcon(id) { return iconURL(id ? `potion:${POTIONS[id].color}` : 'potion:grey'); }

export function statusChip(id, n, owner) {
  const d = STATUS[id];
  if (!d) return null;
  const el = h('div.st', { style: { background: STATUS_BG[d.color] || '#3a4466' } }, d.glyph);
  const showN = !(d.isPower && n === 1) && id !== 'stun' && id !== 'steady' && id !== 'asleep';
  if (showN) el.appendChild(h('span.n', String(n)));
  tip(el, () => [{ title: d.name + (d.type === 'debuff' ? ' <span class="red-t">負面</span>' : ''), text: d.desc(n, owner) }], 'below');
  return el;
}

// ---------- 上方狀態列 ----------
export function hud(app, opts = {}) {
  const run = app.run;
  const bar = h('div.hud');
  const hero = HEROES[run.hero];
  const hpSpan = h('span.red-t');
  const goldSpan = h('span.gold-t');
  const floorSpan = h('span.muted');
  bar.appendChild(h('span.name', `${hero.name}`));
  bar.appendChild(h('div.stat', img(iconURL('heart:red'), 16, 16), hpSpan));
  bar.appendChild(h('div.stat', img(iconURL('coin:yellow'), 16, 16), goldSpan));
  const pots = h('div.potions');
  bar.appendChild(pots);
  const relics = h('div.relics');
  bar.appendChild(relics);
  bar.appendChild(floorSpan);
  const deckBtn = h('button.btn.icon.small', { title: '牌組', onclick: () => { sfx('click'); showDeck(run.deck, '牌組'); } }, img(iconURL('book:blue'), 16, 16));
  const deckN = h('span');
  bar.appendChild(h('div.row', deckBtn, deckN));
  bar.appendChild(h('button.btn.icon.small', { title: '設定', onclick: () => { sfx('click'); settingsModal(app); } }, img(iconURL('gear:grey'), 16, 16)));
  const update = () => {
    hpSpan.textContent = `${Math.max(0, opts.hp ? opts.hp() : run.hp)}/${opts.maxHp ? opts.maxHp() : run.maxHp}`;
    goldSpan.textContent = run.gold;
    floorSpan.textContent = run.act === 4 ? '終幕' : `第${run.act}幕 ${Math.max(0, run.floor + 1)}層`;
    deckN.textContent = run.deck.length;
    clear(pots);
    run.potions.forEach((p, i) => {
      const s = h('div.slot', img(potionIcon(p), 16, 16));
      if (!p) s.style.opacity = '0.4';
      tip(s, () => potionTips(p), 'below');
      s.addEventListener('click', () => { if (p && opts.onPotion) opts.onPotion(i, s); else if (p) potionMenu(app, i, s, update); });
      pots.appendChild(s);
    });
    clear(relics);
    for (const r of run.relics) relics.appendChild(relicIcon(r.id, r));
  };
  update();
  bar.update = update;
  return bar;
}

// 非戰鬥時使用藥水（只能用生命藥水）或丟棄
function potionMenu(app, i, anchor, update) {
  const id = app.run.potions[i];
  const d = POTIONS[id];
  const m = modal([
    h('div.title', d.name),
    h('div', { style: { textAlign: 'center', maxWidth: '220px' } }, d.desc),
    h('div.row', { style: { justifyContent: 'center', gap: '6px' } },
      d.useOutside ? h('button.btn.green', { onclick: () => { d.useOutside(app.run, (n) => { app.run.hp = Math.min(app.run.maxHp, app.run.hp + n); }); app.run.potions[i] = null; sfx('potion'); m.close(); update(); app.save(); } }, '飲用') : null,
      h('button.btn', { onclick: () => { app.run.potions[i] = null; m.close(); update(); app.save(); } }, '丟棄'),
      h('button.btn', { onclick: () => m.close() }, '取消')),
  ]);
}

// ---------- 牌組檢視 ----------
const TYPE_ORDER = { attack: 0, skill: 1, power: 2, status: 3, curse: 4 };
export function sortCards(list) {
  return list.slice().sort((a, b) => {
    const A = CARDS[a.id]; const B = CARDS[b.id];
    return (TYPE_ORDER[A.type] - TYPE_ORDER[B.type]) || A.name.localeCompare(B.name, 'zh-Hant') || (a.up - b.up);
  });
}
export function showDeck(cards, title = '牌組', opts = {}) {
  const grid = h('div.cardgrid.scroll', { style: { maxHeight: '290px', width: '590px' } });
  const list = opts.keepOrder ? cards : sortCards(cards);
  for (const c of list) grid.appendChild(h('div.cardwrap', cardEl(c, { g: opts.g })));
  if (!list.length) grid.appendChild(h('div.muted', { style: { padding: '30px' } }, '（空的）'));
  const m = modal([h('div.title', `${title}（${cards.length}）`), grid, h('div.row', { style: { justifyContent: 'center' } }, h('button.btn', { onclick: () => m.close() }, '關閉'))]);
  return m;
}

// 從牌組選牌（升級／移除／變換…），回傳 Promise<card|null>
export function pickCards(cards, opts = {}) {
  return new Promise((resolve) => {
    let chosen = [];
    const count = opts.count || 1;
    const grid = h('div.cardgrid.scroll', { style: { maxHeight: '270px', width: '590px' } });
    const confirm = h('button.btn.primary', { disabled: true }, opts.okText || '確定');
    const list = opts.keepOrder ? cards : sortCards(cards);
    for (const c of list) {
      const w = h('div.cardwrap');
      const el = cardEl(c, { tipSide: 'auto' });
      w.appendChild(el);
      el.addEventListener('click', () => {
        sfx('click');
        if (chosen.includes(c)) { chosen = chosen.filter((x) => x !== c); el.classList.remove('sel'); }
        else {
          if (chosen.length >= count) { const old = chosen.shift(); grid.querySelectorAll('.card.sel').forEach((x) => { if (x._card === old) x.classList.remove('sel'); }); }
          chosen.push(c); el.classList.add('sel');
        }
        confirm.disabled = chosen.length !== count;
        if (opts.preview && chosen.length === 1) showPreview(chosen[0]);
      });
      grid.appendChild(w);
    }
    const prev = h('div.row', { style: { justifyContent: 'center', minHeight: '0' } });
    const showPreview = (c) => {
      clear(prev);
      if (opts.preview === 'upgrade') {
        prev.appendChild(h('div.row', { style: { gap: '10px', alignItems: 'center' } },
          h('div.cardwrap', cardEl(c, { tips: false })), h('span.h2.gold-t', '→'), h('div.cardwrap', cardEl({ ...c, up: true }, { tips: false }))));
        pm.box.insertBefore(prev, grid);
        grid.style.maxHeight = '140px';
      }
    };
    const cancel = opts.cancellable !== false ? h('button.btn', { onclick: () => { pm.close(null); } }, opts.cancelText || '取消') : null;
    confirm.addEventListener('click', () => pm.close(chosen));
    const pm = modal([h('div.title', opts.title || '選擇卡牌'), grid, h('div.row', { style: { justifyContent: 'center', gap: '8px' } }, confirm, cancel)], {
      closable: false,
      onClose: (v) => resolve(v ? (count === 1 ? v[0] : v) : null),
    });
  });
}

// 從列表中選一張（獎勵、事件），可跳過
export function chooseOne(cards, opts = {}) {
  return new Promise((resolve) => {
    const row = h('div.cardgrid', { style: { width: Math.min(590, cards.length * 106 + 20) + 'px', padding: '14px 10px 16px' } });
    for (const c of cards) {
      const w = h('div.cardwrap');
      const el = cardEl(c, { tipSide: 'auto' });
      el.addEventListener('click', () => { sfx('card'); m.close(c); });
      w.appendChild(el);
      if (c._label) w.appendChild(h('div.price', c._label));
      row.appendChild(w);
    }
    const m = modal([h('div.title', opts.title || '選擇一張卡牌'), row,
      h('div.row', { style: { justifyContent: 'center', gap: '8px' } },
        opts.skip !== false ? h('button.btn', { onclick: () => m.close(null) }, opts.skipText || '跳過') : null)], {
      closable: false, onClose: (v) => resolve(v || null),
    });
  });
}

// ---------- 對話 ----------
export function playDialog(lines, opts = {}) {
  return new Promise((resolve) => {
    const ov = overlay();
    const box = h('div.dialog.panel');
    const portrait = h('div.portrait');
    const who = h('div.who');
    const say = h('div.say');
    const more = h('div.more', '▼');
    const skip = h('button.btn.small.skip', { onclick: (e) => { e.stopPropagation(); finish(); } }, '略過');
    box.append(portrait, h('div.grow', who, say), more, skip);
    if (opts.dim !== false) ov.appendChild(h('div.dim.dlgdim', { style: { zIndex: 69 } }));
    ov.appendChild(box);
    let i = -1;
    let typing = null;
    let full = '';
    const lineFilter = (l) => !l[2] || l[2](opts.meta || {});
    const L = lines.filter(lineFilter);
    const show = () => {
      i++;
      if (i >= L.length) { finish(); return; }
      const [sp, text] = L[i];
      const S = SPEAKERS[sp] || { name: sp };
      clear(portrait);
      if (S.sprite) {
        const id = S.sprite;
        const sz = spriteSize(id);
        const scale = Math.max(1, Math.floor(68 / Math.max(sz.w, sz.h) * 1.4));
        const im = img(spriteURL(id), sz.w * scale, sz.h * scale);
        im.style.width = sz.w * scale + 'px';
        im.style.height = sz.h * scale + 'px';
        im.style.marginBottom = '-4px';
        portrait.appendChild(im);
        portrait.style.display = '';
      } else portrait.style.display = 'none';
      who.textContent = S.name || '';
      full = text;
      say.textContent = '';
      let k = 0;
      clearInterval(typing);
      typing = setInterval(() => {
        k++;
        say.textContent = full.slice(0, k);
        if (k % 2 === 0) sfx('type');
        if (k >= full.length) { clearInterval(typing); typing = null; }
      }, 28 / Math.max(1, Speed.mult * 0.8));
    };
    const finish = () => {
      clearInterval(typing);
      box.remove();
      ov.querySelectorAll('.dlgdim').forEach((x) => x.remove());
      document.removeEventListener('keydown', onKey);
      resolve();
    };
    const advance = () => {
      if (typing) { clearInterval(typing); typing = null; say.textContent = full; return; }
      show();
    };
    const onKey = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); } if (e.key === 'Escape') finish(); };
    box.addEventListener('click', advance);
    document.addEventListener('keydown', onKey);
    show();
  });
}

// ---------- 設定 ----------
export function settingsModal(app) {
  const s = app.settings;
  const slider = (key, label) => {
    const inp = h('input.slider', { type: 'range', min: 0, max: 100, value: Math.round(s[key] * 100) });
    inp.addEventListener('input', () => { s[key] = inp.value / 100; Audio.setVolume(s.music, s.sfx); app.saveSettings(); });
    inp.addEventListener('change', () => sfx('click'));
    return h('div.row', { style: { justifyContent: 'space-between', gap: '12px' } }, h('span', label), inp);
  };
  const speeds = [1, 1.5, 2, 3];
  const speedRow = h('div.row', h('span', { style: { width: '72px' } }, '遊戲速度'), ...speeds.map((v) => {
    const b = h('button.btn.small' + (s.speed === v ? '.primary' : ''), { onclick: () => { s.speed = v; Speed.mult = v; app.saveSettings(); m.close(); settingsModal(app); } }, `${v}×`);
    return b;
  }));
  const shakeBtn = h('button.btn.small', { onclick: () => { s.shake = !s.shake; Settings.shake = s.shake; app.saveSettings(); shakeBtn.textContent = s.shake ? '開' : '關'; } }, s.shake ? '開' : '關');
  const body = [
    h('div.title', '設定'),
    slider('music', '音樂音量'),
    slider('sfx', '音效音量'),
    speedRow,
    h('div.row', h('span', { style: { width: '72px' } }, '畫面震動'), shakeBtn),
    h('div.muted', { style: { lineHeight: '14px', maxWidth: '280px' } }, '快捷鍵：1～0 選牌、E 結束回合、Esc 取消、D 查看牌組'),
  ];
  if (app.run && app.inRun && app.inRun()) {
    body.push(h('div.row', { style: { justifyContent: 'center', gap: '6px', marginTop: '4px' } },
      h('button.btn', { onclick: () => { m.close(); app.toHub(); } }, '儲存並回到城鎮'),
      h('button.btn.primary', { onclick: async () => { m.close(); app.abandonRun(); } }, '放棄冒險')));
  } else {
    body.push(h('div.row', { style: { justifyContent: 'center', gap: '6px', marginTop: '4px' } },
      h('button.btn', { onclick: () => { m.close(); app.exportModal(); } }, '匯出／匯入存檔'),
      h('button.btn.primary', { onclick: () => { m.close(); app.resetModal(); } }, '清除所有進度')));
  }
  body.push(h('div.row', { style: { justifyContent: 'center' } }, h('button.btn', { onclick: () => m.close() }, '關閉')));
  const m = modal(body, { width: 320 });
  return m;
}

// 戰鬥中用的小型角色圖
export function spriteImg(id, scale, hero) {
  const sz = spriteSize(id, hero);
  const im = img(spriteURL(id, hero), sz.w * scale, sz.h * scale);
  im.style.width = sz.w * scale + 'px';
  im.style.height = sz.h * scale + 'px';
  return im;
}

let transitioning = false;
// 淡出淡入切換畫面；切換期間擋住點擊，避免連點造成重複進入
export async function fadeTransition(fn, opts = {}) {
  if (transitioning && !opts.force) return;
  transitioning = true;
  const f = h('div.fade-black', { style: { pointerEvents: 'auto' } });
  overlay().appendChild(f);
  try {
    await sleep(260);
    await fn();
  } catch (e) {
    console.error(e);
  } finally {
    transitioning = false;
    if (!f.parentNode) overlay().appendChild(f);
    f.style.animation = 'none';
    f.style.pointerEvents = 'none';
    f.style.transition = 'opacity .3s';
    f.getBoundingClientRect();
    f.style.opacity = '0';
    setTimeout(() => f.remove(), 320);
  }
}
export { hideTips, FX };
