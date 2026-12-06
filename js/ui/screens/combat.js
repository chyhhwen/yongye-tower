// 戰鬥畫面
import { CARDS, cv } from '../../data/cards.js';
import { STATUS } from '../../data/statuses.js';
import { POTIONS } from '../../data/potions.js';
import { INTENT_NAMES, ACTS } from '../../data/enemies.js';
import { HEROES } from '../../data/heroes.js';
import { RELICS } from '../../data/relics.js';
import { REACTION_NAMES } from '../../game/combat.js';
import { iconURL, INTENT_ICON } from '../../gfx/icons.js';
import { spriteCanvas, spriteGlow } from '../../gfx/sprites.js';
import { bgURL } from '../../gfx/bg.js';
import { h, img, tip, clear, rectOf, toStage, overlay, hideTips, showTips, modal, TipCtl } from '../dom.js';
import { cardEl, refreshCardEl, cardTips } from '../cardview.js';
import { hud, statusChip, showDeck, spriteImg, potionTips, STATUS_BG } from '../widgets.js';
import { FX, floatNum, bigText } from '../fx.js';
import { sfx } from '../../audio/audio.js';
import { delay } from '../../engine/util.js';

const FEET = 196;
const HAND_X = 70;
const HAND_Y = 226;
const HAND_W = 492;
const ELEM_ICON = { fire: 'flame:orange', ice: 'snow:cyan', bolt: 'bolt:yellow' };
const ELEM_COL = { fire: ['o', 'y', 'Y', 'R'], ice: ['c', 'w', 'B', 'l'], bolt: ['Y', 'y', 'w', 'c'] };
const REACT_COL = { melt: 'o', super: 'c', overload: 'M' };

export class CombatView {
  constructor(app, root, opts) {
    this.app = app;
    this.run = app.run;
    this.root = root;
    this.opts = opts;
    this.unitEls = new Map();
    this.cardEls = new Map();
    this.sel = null;
    this.hoverCard = null;
    this.drag = null;
    this.locked = false;
    this.g = null;
  }

  // ---------- 建立畫面 ----------
  build(g) {
    this.g = g;
    const root = this.root;
    clear(root);
    const act = ACTS[this.run.act];
    root.appendChild(img(bgURL(act.bg), 640, 360, 'bg'));
    FX.setAmbient(act.bg === 'stars' ? 'stars' : act.bg === 'castle' ? 'castle' : act.bg === 'void' ? 'void' : 'forest');
    this.field = h('div.battle');
    root.appendChild(this.field);
    this.hud = hud(this.app, { hp: () => g.player.hp, maxHp: () => g.player.maxHp, onPotion: (i, el) => this.potionClick(i, el) });
    root.appendChild(this.hud);
    // 牌堆與能量
    const heroColor = { knight: 'orange', mage: 'blue', rogue: 'green' }[this.run.hero];
    this.energyEl = h('div.energy', img(iconURL('orb:' + heroColor), 48, 48, 'orb'), h('span.v', '3'), h('span.mx', '/3'));
    tip(this.energyEl, [{ title: '能量', text: '打出卡牌需要消耗能量。每回合開始時回滿。' }], 'above');
    this.drawPile = h('div.pile.drawp', { style: { left: '10px' } }, h('div.back'), h('span.n', '0'));
    this.discPile = h('div.pile.discard', { style: { right: '10px' } }, h('div.back'), h('span.n', '0'));
    this.exhPile = h('div.pile.exhaustp', { style: { right: '48px', transform: 'scale(.7)', transformOrigin: '50% 100%' } }, h('div.back'), h('span.n', '0'));
    this.drawPile.addEventListener('click', () => { sfx('click'); showDeck(g.drawPile, '抽牌堆（順序已隱藏）', { g }); });
    this.discPile.addEventListener('click', () => { sfx('click'); showDeck(g.discardPile, '棄牌堆', { g, keepOrder: true }); });
    this.exhPile.addEventListener('click', () => { sfx('click'); showDeck(g.exhaustPile, '消耗堆', { g, keepOrder: true }); });
    tip(this.drawPile, [{ title: '抽牌堆', text: '點擊查看。抽完時會將棄牌堆洗回。' }], 'above');
    tip(this.discPile, [{ title: '棄牌堆', text: '點擊查看。' }], 'above');
    tip(this.exhPile, [{ title: '消耗堆', text: '本場戰鬥中被移除的卡牌。' }], 'above');
    this.endBtn = h('button.btn.primary.endturn', { onclick: () => this.endTurn() }, '結束回合');
    this.comboEl = h('div.combo');
    this.hand = h('div.hand');
    root.append(this.energyEl, this.drawPile, this.discPile, this.exhPile, this.endBtn, this.comboEl, this.hand);
    this.arrowCv = h('canvas.arrow', { width: 640, height: 360 });
    root.appendChild(this.arrowCv);
    this.bindInput();
    this.layoutUnits(true);
    this.update();
  }

  // ---------- 單位 ----------
  unitScale(u) {
    if (u.isPlayer) return 3;
    if (u.kind === 'boss') return 2;
    if (u.kind === 'elite') return 2.5;
    return u.minion ? 2.5 : 3;
  }
  makeUnitEl(u) {
    const sid = u.isPlayer ? HEROES[this.run.hero].sprite : u.def.sprite;
    const sc = this.unitScale(u);
    const im = spriteImg(sid, sc, this.run.hero);
    const spr = h('div.spr', im);
    spr.classList.add(['wisp', 'bat', 'starling', 'voideye', 'phantom', 'tome', 'endlessnight'].includes(sid) ? 'fly' : 'idle');
    spr.style.animationDelay = `${-Math.random() * 2}s`;
    const el = h('div.unit');
    const w = parseFloat(im.style.width);
    const hh = parseFloat(im.style.height);
    const shadow = h('div.shadow', { style: { width: Math.round(w * 0.7) + 'px' } });
    spr.appendChild(shadow);
    const glow = spriteGlow(sid);
    if (glow) im.style.filter = `drop-shadow(0 0 4px ${glow})`;
    el.appendChild(spr);
    const hp = h('div.hpbar', h('div.lag'), h('div.fill'), h('div.txt'));
    const block = h('div.blockbadge.hidden', { style: { backgroundImage: `url(${iconURL('shield:blue')})` } });
    hp.appendChild(block);
    const bars = h('div.bars', { style: { width: Math.max(70, Math.min(110, w * 0.8)) + 'px' } }, hp);
    let poise = null;
    if (!u.isPlayer) { poise = h('div.poise'); bars.appendChild(poise); }
    const sts = h('div.sts');
    bars.appendChild(sts);
    el.appendChild(bars);
    let intent = null;
    let mark = null;
    if (!u.isPlayer) {
      intent = h('div.intent', { style: { top: '-24px' } });
      el.appendChild(intent);
      tip(intent, () => this.intentTips(u), 'below');
      mark = h('div.mark');
      spr.appendChild(mark);
      tip(poise, () => [{ title: `架勢 ${u.poise}/${u.poiseMax}`, text: '你的攻擊每次命中削減 1 點（震擊可削更多）。歸零時<span class="kw">破防</span>：暈眩並獲得破綻。<br>架勢會在你的回合開始時回滿。' }], 'below');
      el.appendChild(h('div.uname' + (u.kind === 'elite' ? '.elite' : u.kind === 'boss' ? '.boss' : ''), u.name));
    }
    const rec = { el, spr, im, hp, block, poise, sts, intent, mark, w, hh, sc, sid };
    this.unitEls.set(u, rec);
    this.field.appendChild(el);
    el.addEventListener('pointerenter', () => this.onUnitHover(u, true));
    el.addEventListener('pointerleave', () => this.onUnitHover(u, false));
    el.addEventListener('click', (e) => this.onUnitClick(u, e));
    return rec;
  }
  layoutUnits(instant = false) {
    const g = this.g;
    const p = g.player;
    if (!this.unitEls.has(p)) this.makeUnitEl(p);
    const pr = this.unitEls.get(p);
    this.place(pr, 132, instant);
    const L = g.enemies.filter((e) => e.alive || this.unitEls.has(e) && this.unitEls.get(e).dying);
    for (const e of g.enemies) if (e.alive && !this.unitEls.has(e)) this.makeUnitEl(e);
    const live = g.enemies.filter((e) => e.alive);
    const widths = live.map((e) => Math.max(70, this.unitEls.get(e).w));
    const gap = 12;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (live.length - 1);
    const x0 = 268;
    const x1 = 628;
    let x = x0 + Math.max(0, (x1 - x0 - total) / 2);
    const squeeze = total > x1 - x0 ? (x1 - x0) / total : 1;
    live.forEach((e, i) => {
      const w = widths[i] * squeeze;
      this.place(this.unitEls.get(e), x + w / 2, instant);
      x += w + gap * squeeze;
    });
    void L;
  }
  place(rec, cx, instant) {
    rec.cx = cx;
    rec.el.style.transition = instant ? 'none' : 'left .35s ease-out';
    rec.el.style.left = Math.round(cx) + 'px';
    rec.el.style.top = Math.round(FEET - rec.hh) + 'px';
  }
  unitCenter(u) {
    const r = this.unitEls.get(u);
    if (!r) return { x: 320, y: 150 };
    return { x: r.cx, y: FEET - r.hh / 2 };
  }
  unitTop(u) {
    const r = this.unitEls.get(u);
    return r ? { x: r.cx, y: FEET - r.hh } : { x: 320, y: 80 };
  }

  intentTips(e) {
    const i = this.g.intentInfo(e);
    if (!i) return [];
    let text = INTENT_NAMES[i.type] || '';
    if (i.dmg !== undefined) text = `將造成 <span class="red-t">${i.dmg}</span> 點傷害${i.hits > 1 ? ` ×${i.hits} 次` : ''}。` + (i.type !== 'attack' ? `（${INTENT_NAMES[i.type]}）` : '');
    if (i.type === 'charge') text = '正在蓄力，下回合將發動強大的攻擊！<br><span class="kw">使其破防</span>可以打斷蓄力。';
    if (i.type === 'stun') text = '破防暈眩中，跳過下一次行動。';
    if (i.type === 'sleep') text = '正在睡覺。受到傷害就會醒來。';
    return [{ title: i.name, text }];
  }

  renderUnit(u) {
    const r = this.unitEls.get(u);
    if (!r || r.dying) return;
    const pct = Math.max(0, u.hp / u.maxHp) * 100;
    r.hp.querySelector('.fill').style.width = pct + '%';
    const lag = r.hp.querySelector('.lag');
    if (parseFloat(lag.style.width || 100) < pct) lag.style.transition = 'none';
    else lag.style.transition = '';
    lag.style.width = pct + '%';
    r.hp.querySelector('.txt').textContent = `${Math.max(0, u.hp)}/${u.maxHp}`;
    r.hp.classList.toggle('block', u.block > 0);
    r.block.classList.toggle('hidden', !(u.block > 0));
    r.block.textContent = u.block > 0 ? u.block : '';
    // 狀態
    const key = JSON.stringify(u.st);
    if (r.stKey !== key) {
      const old = r.stVals || {};
      clear(r.sts);
      for (const [id, n] of Object.entries(u.st)) {
        if (!n || !STATUS[id]) continue;
        const c = statusChip(id, n, u);
        if (old[id] !== n) c.classList.add('pop');
        r.sts.appendChild(c);
      }
      r.stKey = key;
      r.stVals = { ...u.st };
    }
    if (!u.isPlayer) {
      // 架勢
      const pk = `${u.poise}/${u.poiseMax}/${u.get('steady')}/${u.get('stun')}`;
      if (r.pKey !== pk) {
        clear(r.poise);
        for (let i = 0; i < u.poiseMax; i++) r.poise.appendChild(h('i' + (i >= u.poise ? '.off' : '')));
        r.poise.classList.toggle('steady', u.get('steady') > 0);
        r.poise.classList.toggle('broken', u.get('stun') > 0);
        r.pKey = pk;
      }
      // 意圖
      const info = this.g.phase === 'enemy' && this.g.activeUnit !== u && u.history.length && u.chosen.length === u.history.length ? null : this.g.intentInfo(u);
      const ik = info ? `${info.type}|${info.dmg}|${info.hits}|${info.dodge}` : '';
      if (r.iKey !== ik) {
        clear(r.intent);
        if (info) {
          r.intent.appendChild(img(iconURL(INTENT_ICON[info.type] || INTENT_ICON.unknown), 18, 18));
          if (info.dmg !== undefined) r.intent.appendChild(h('span.v.outline-t', info.hits > 1 ? `${info.dmg}×${info.hits}` : `${info.dmg}`));
          r.intent.classList.toggle('charge', info.type === 'charge');
        }
        r.iKey = ik;
      }
      // 元素印記
      const mk = u.mark || '';
      if (r.mKey !== mk) {
        clear(r.mark);
        if (u.mark) r.mark.appendChild(img(iconURL(ELEM_ICON[u.mark]), 14, 14));
        r.mKey = mk;
      }
    }
  }

  // ---------- 手牌 ----------
  layoutHand() {
    const g = this.g;
    const cards = g.hand;
    for (const [c, el] of this.cardEls) if (!cards.includes(c) && !el._leaving) { el.remove(); this.cardEls.delete(c); }
    const n = cards.length;
    const cw = 96;
    const step = n > 1 ? Math.min(100, (HAND_W - cw) / (n - 1)) : 0;
    const totalW = step * (n - 1) + cw;
    const x0 = (HAND_W - totalW) / 2;
    const mid = (n - 1) / 2;
    const hi = this.hoverCard ? cards.indexOf(this.hoverCard) : -1;
    cards.forEach((c, i) => {
      let el = this.cardEls.get(c);
      if (!el) {
        el = cardEl(c, { g, tips: false });
        this.cardEls.set(c, el);
        this.hand.appendChild(el);
        this.bindCard(el, c);
        if (this.pendingDrawFrom) {
          el.style.transition = 'none';
          el.style.left = this.pendingDrawFrom.x + 'px';
          el.style.top = this.pendingDrawFrom.y + 'px';
          el.style.transform = 'scale(.25) rotate(-20deg)';
          el.style.opacity = '0';
          el.getBoundingClientRect();
          el.style.transition = '';
          el.style.opacity = '1';
        }
      }
      let x = x0 + i * step;
      let y = 2 + Math.pow(Math.abs(i - mid), 2) * 0.9;
      let rot = (i - mid) * 1.8;
      let sc = 1;
      if (hi >= 0 && this.drag?.card !== c) {
        if (i === hi) { y = -26; rot = 0; sc = 1.2; }
        else x += (i < hi ? -1 : 1) * Math.max(0, 26 - Math.abs(i - hi) * 6);
      }
      if (this.sel === c) { y = -20; rot = 0; sc = 1.1; }
      if (this.drag && this.drag.card === c && this.drag.active) return;
      el.style.left = Math.round(x) + 'px';
      el.style.top = Math.round(y) + 'px';
      el.style.transform = `rotate(${rot}deg) scale(${sc})`;
      el.style.zIndex = (i === hi || this.sel === c) ? 50 : 10 + i;
      el.classList.toggle('hover', i === hi);
      el.classList.toggle('playable', g.canPlay(c) && !this.locked);
      el.classList.toggle('unplayable', !g.canPlay(c));
      el.classList.toggle('sel', this.sel === c);
    });
  }

  refreshCards(target = null) {
    for (const [c, el] of this.cardEls) refreshCardEl(el, this.g, (this.sel === c || this.drag?.card === c) ? target : null);
  }

  // ---------- 更新 ----------
  update() {
    const g = this.g;
    if (!g) return;
    this.hud.update();
    for (const u of [g.player, ...g.enemies]) {
      if (!u.isPlayer && u.alive && !this.unitEls.has(u)) { this.makeUnitEl(u); this.layoutUnits(); }
      this.renderUnit(u);
    }
    this.energyEl.querySelector('.v').textContent = g.energy;
    this.energyEl.querySelector('.mx').textContent = '/' + g.maxEnergy;
    this.energyEl.classList.toggle('empty', g.energy === 0);
    this.drawPile.querySelector('.n').textContent = g.drawPile.length;
    this.discPile.querySelector('.n').textContent = g.discardPile.length;
    this.exhPile.querySelector('.n').textContent = g.exhaustPile.length;
    this.exhPile.classList.toggle('hidden', g.exhaustPile.length === 0);
    const myTurn = g.phase === 'player' && !g.over;
    this.endBtn.classList.toggle('off', !myTurn || this.locked);
    this.endBtn.textContent = myTurn ? '結束回合' : '敵人回合';
    this.endBtn.classList.toggle('pulse', myTurn && !this.locked && !g.hand.some((c) => g.canPlay(c)));
    this.comboEl.textContent = this.run.hero === 'rogue' && g.combo > 0 && myTurn ? `連擊 ${g.combo}` : '';
    this.layoutHand();
    this.refreshCards(this.hoverTarget);
  }

  // ---------- 輸入 ----------
  bindInput() {
    this.onKey = (e) => {
      if (document.querySelector('.modal') || document.querySelector('.dialog')) return;
      const g = this.g;
      if (e.key === 'e' || e.key === 'E') { this.endTurn(); return; }
      if (e.key === 'Escape') { this.cancelSel(); return; }
      if (e.key === 'd' || e.key === 'D') { showDeck(this.run.deck, '牌組'); return; }
      const k = '1234567890'.indexOf(e.key);
      if (k >= 0 && g.hand[k]) { this.clickCard(g.hand[k]); return; }
      if ((e.key === 'Enter' || e.key === ' ') && this.sel) {
        e.preventDefault();
        const d = CARDS[this.sel.id];
        if (d.target === 'enemy') { const t = g.living()[0]; if (t) this.play(this.sel, t); } else this.play(this.sel, null);
      }
    };
    document.addEventListener('keydown', this.onKey);
    this.root.addEventListener('pointermove', (e) => this.onMove(e));
    this.root.addEventListener('pointerup', (e) => this.onUp(e));
    this.root.addEventListener('click', (e) => {
      if (!this.sel) return;
      if (e.target.closest('.card') || e.target.closest('.unit') || e.target.closest('.hud') || e.target.closest('button') || e.target.closest('.pile')) return;
      const p = toStage(e.clientX, e.clientY);
      const d = CARDS[this.sel.id];
      if (d.target !== 'enemy' && p.y < HAND_Y - 10) this.play(this.sel, null);
      else this.cancelSel();
    });
  }
  unbind() { document.removeEventListener('keydown', this.onKey); }

  bindCard(el, c) {
    el.addEventListener('pointerenter', (e) => {
      if (this.drag) return;
      this.hoverCard = c;
      this.layoutHand();
      if (e.pointerType === 'mouse') { sfx('hover'); this.showCardTips(el, c); }
    });
    el.addEventListener('pointerleave', () => {
      if (this.hoverCard === c) { this.hoverCard = null; this.layoutHand(); }
      hideTips();
    });
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      const p = toStage(e.clientX, e.clientY);
      this.drag = { card: c, el, sx: p.x, sy: p.y, active: false, pid: e.pointerId, pointerType: e.pointerType };
      if (e.pointerType !== 'mouse') {
        this.touchTip = setTimeout(() => this.showCardTips(el, c), 420);
      }
    });
  }
  showCardTips(el, c) {
    const t = cardTips(c);
    if (t.length) showTips(el, t, rectOf(el).cx > 320 ? 'left' : 'right');
  }
  onMove(e) {
    const p = toStage(e.clientX, e.clientY);
    const d = this.drag;
    if (d) {
      if (!d.active && Math.hypot(p.x - d.sx, p.y - d.sy) > 8) {
        if (this.locked || !this.g.canPlay(d.card)) { if (!this.g.canPlay(d.card) && !this.locked) this.whyNot(d.card); this.drag = null; return; }
        d.active = true;
        TipCtl.block = true;
        clearTimeout(this.touchTip);
        hideTips();
        this.sel = null;
        this.hoverCard = null;
        d.el.style.transition = 'transform .1s';
        d.el.style.zIndex = 60;
        this.layoutHand();
      }
      if (d.active) {
        const def = CARDS[d.card.id];
        const targeted = def.target === 'enemy';
        if (targeted && p.y < HAND_Y - 10) {
          // 卡牌停在手牌上方，畫出瞄準箭頭
          d.el.style.left = Math.round(HAND_W / 2 - 48) + 'px';
          d.el.style.top = '-44px';
          d.el.style.transform = 'scale(1.1)';
          const r = rectOf(d.el);
          this.drawArrow(r.cx, r.y + 4, p.x, p.y);
          this.setHoverTarget(this.enemyAt(p));
        } else {
          this.clearArrow();
          d.el.style.left = Math.round(p.x - HAND_X - 48) + 'px';
          d.el.style.top = Math.round(p.y - HAND_Y - 66) + 'px';
          d.el.style.transform = `scale(1.1) rotate(${Math.max(-12, Math.min(12, (p.x - d.sx) * 0.05))}deg)`;
          d.el.classList.toggle('sel', !targeted && p.y < HAND_Y - 10);
          this.setHoverTarget(null);
        }
      }
      return;
    }
    if (this.sel && CARDS[this.sel.id].target === 'enemy') {
      const el = this.cardEls.get(this.sel);
      if (el) { const r = rectOf(el); this.drawArrow(r.cx, r.y + 4, p.x, p.y); }
      this.setHoverTarget(this.enemyAt(p));
    }
  }
  onUp(e) {
    clearTimeout(this.touchTip);
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    TipCtl.block = !!this.sel;
    const p = toStage(e.clientX, e.clientY);
    if (!d.active) {
      this.clickCard(d.card);
      return;
    }
    this.clearArrow();
    const def = CARDS[d.card.id];
    if (def.target === 'enemy') {
      const t = this.enemyAt(p);
      this.setHoverTarget(null);
      if (t && p.y < HAND_Y - 10) { this.play(d.card, t); return; }
    } else if (p.y < HAND_Y - 10) { this.play(d.card, null); return; }
    d.el.style.transition = '';
    d.el.classList.remove('sel');
    this.layoutHand();
  }
  clickCard(c) {
    if (this.locked) return;
    if (this.sel === c) {
      if (CARDS[c.id].target !== 'enemy') { this.play(c, null); return; }
      this.cancelSel();
      return;
    }
    if (!this.g.canPlay(c)) { this.whyNot(c); return; }
    sfx('click');
    this.sel = c;
    TipCtl.block = CARDS[c.id].target === 'enemy';
    hideTips();
    this.setTargetable(CARDS[c.id].target === 'enemy');
    if (CARDS[c.id].target === 'enemy' && this.g.living().length === 1) this.setHoverTarget(this.g.living()[0]);
    this.layoutHand();
  }
  cancelSel() {
    this.sel = null;
    TipCtl.block = false;
    this.clearArrow();
    this.setTargetable(false);
    this.setHoverTarget(null);
    this.layoutHand();
  }
  whyNot(c) {
    const g = this.g;
    sfx('error');
    let msg = '現在無法打出';
    if (!g.isPlayable(c)) msg = '這張牌無法打出';
    else if (g.costOf(c) > g.energy) msg = '能量不足';
    else if (g.phase !== 'player') msg = '還不是你的回合';
    const r = this.unitTop(g.player);
    floatNum(r.x, r.y - 10, msg, 'l', 'small');
  }
  setTargetable(on) {
    for (const e of this.g.living()) { const r = this.unitEls.get(e); if (r) r.el.classList.toggle('targetable', on); }
  }
  setHoverTarget(t) {
    if (this.hoverTarget === t) return;
    for (const [u, r] of this.unitEls) r.el.classList.toggle('target-hover', u === t);
    this.hoverTarget = t;
    this.refreshCards(t);
  }
  enemyAt(p) {
    let best = null;
    for (const e of this.g.living()) {
      const r = this.unitEls.get(e);
      if (!r) continue;
      const half = Math.max(36, r.w / 2);
      if (Math.abs(p.x - r.cx) <= half && p.y >= FEET - r.hh - 30 && p.y <= FEET + 34) best = e;
    }
    return best;
  }
  onUnitHover(u, on) {
    if (!on || u.isPlayer) return;
    if (this.sel && CARDS[this.sel.id].target === 'enemy') this.setHoverTarget(u);
  }
  onUnitClick(u, e) {
    e.stopPropagation();
    if (this.sel && !u.isPlayer && u.alive) {
      const d = CARDS[this.sel.id];
      if (d.target === 'enemy') this.play(this.sel, u);
      else this.play(this.sel, null);
    }
    if (this.potionSel !== undefined && this.potionSel !== null && !u.isPlayer && u.alive) this.usePotion(this.potionSel, u);
  }
  drawArrow(x0, y0, x1, y1) {
    const ctx = this.arrowCv.getContext('2d');
    ctx.clearRect(0, 0, 640, 360);
    const n = 14;
    const cx = (x0 + x1) / 2;
    const cy = Math.min(y0, y1) - 60;
    ctx.fillStyle = this.hoverTarget ? '#fee761' : '#c0cbdc';
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      const s = i === n ? 8 : 3 + Math.round(t * 2);
      ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    }
  }
  clearArrow() { this.arrowCv.getContext('2d').clearRect(0, 0, 640, 360); }

  // ---------- 行動 ----------
  async play(card, target) {
    if (this.locked) return;
    const g = this.g;
    if (!g.canPlay(card)) { this.whyNot(card); this.cancelSel(); return; }
    this.sel = null;
    TipCtl.block = false;
    this.clearArrow();
    this.setTargetable(false);
    this.setHoverTarget(null);
    hideTips();
    this.locked = true;
    this.update();
    try {
      await g.playCard(card, target);
    } catch (err) {
      console.error(err);
    } finally {
      this.locked = false;
      if (!g.over) this.update();
    }
  }
  async endTurn() {
    const g = this.g;
    if (this.locked || g.phase !== 'player' || g.over) return;
    this.cancelSel();
    this.locked = true;
    this.update();
    try { await g.endTurn(); } catch (err) { console.error(err); } finally {
      this.locked = false;
      if (!g.over) this.update();
    }
  }
  potionClick(i, el) {
    const g = this.g;
    const id = this.run.potions[i];
    if (!id) return;
    const d = POTIONS[id];
    const m = modal([
      h('div.title', d.name),
      h('div', { style: { textAlign: 'center', maxWidth: '220px' } }, d.desc),
      h('div.row', { style: { justifyContent: 'center', gap: '6px' } },
        d.use ? h('button.btn.green' + (this.locked || g.phase !== 'player' ? '.off' : ''), { onclick: () => {
          m.close();
          if (d.target === 'enemy') {
            if (g.living().length === 1) this.usePotion(i, g.living()[0]);
            else { this.potionSel = i; this.setTargetable(true); floatNum(320, 120, '選擇目標', 'Y', 'small'); }
          } else this.usePotion(i, null);
        } }, '使用') : null,
        h('button.btn', { onclick: () => { this.run.potions[i] = null; m.close(); this.update(); } }, '丟棄'),
        h('button.btn', { onclick: () => m.close() }, '取消')),
    ]);
  }
  async usePotion(i, t) {
    this.potionSel = null;
    this.setTargetable(false);
    if (this.locked) return;
    this.locked = true;
    try { await this.g.usePotion(i, t); } catch (err) { console.error(err); } finally { this.locked = false; if (!this.g.over) this.update(); }
  }

  // ---------- 選牌（卡牌效果） ----------
  choose(g, opts) {
    return new Promise((resolve) => {
      const chosen = [];
      const grid = h('div.cardgrid.scroll', { style: { maxHeight: '260px', width: '560px' } });
      const ok = h('button.btn.primary', { disabled: true }, '確定');
      for (const c of opts.cards) {
        const w = h('div.cardwrap');
        const el = cardEl(c, { g });
        el.addEventListener('click', () => {
          sfx('click');
          const i = chosen.indexOf(c);
          if (i >= 0) { chosen.splice(i, 1); el.classList.remove('sel'); }
          else if (chosen.length < opts.count) { chosen.push(c); el.classList.add('sel'); }
          ok.disabled = chosen.length < (opts.min ?? opts.count);
        });
        w.appendChild(el);
        grid.appendChild(w);
      }
      ok.disabled = (opts.min ?? opts.count) > 0;
      ok.addEventListener('click', () => m.close(chosen));
      const m = modal([h('div.title', opts.prompt || `選擇 ${opts.count} 張牌`), grid, h('div.row', { style: { justifyContent: 'center' } }, ok)], { closable: false, onClose: (v) => resolve(v || []) });
    });
  }

  // ---------- 特效 ----------
  async fx(type, p) {
    const g = this.g;
    switch (type) {
      case 'playerTurn': {
        this.update();
        this.banner(`第 ${p.turn} 回合`, false);
        sfx('turn');
        await delay(450);
        break;
      }
      case 'enemyTurn': this.banner('敵人回合', true); sfx('enemyTurn'); await delay(500); break;
      case 'combatStart': this.update(); await delay(250); break;
      case 'cardPlay': await this.animPlay(p.card, p.target); break;
      case 'echo': { const c = this.unitTop(g.player); floatNum(c.x, c.y - 6, '再一次！', 'c', 'small'); sfx('energy'); await delay(200); break; }
      case 'powerGone': this.animOut(p.card, 'power'); break;
      case 'exhaust': this.animOut(p.card, 'exhaust'); await delay(60); break;
      case 'toDiscard': this.animOut(p.card, 'discard'); break;
      case 'discardHand': for (const c of p.cards) this.animOut(c, 'discard'); if (p.cards.length) await delay(220); break;
      case 'shuffle': sfx('shuffle'); this.animShuffle(); await delay(260); break;
      case 'draw': {
        this.pendingDrawFrom = { x: 10 - HAND_X, y: 330 - HAND_Y - 66 };
        for (let i = 0; i < p.cards.length; i++) { sfx('draw'); }
        this.update();
        this.pendingDrawFrom = null;
        await delay(Math.min(320, 90 + p.cards.length * 40));
        break;
      }
      case 'toHand': case 'addCards': {
        if (type === 'addCards' && p.where !== 'hand') {
          const tgt = p.where === 'draw' ? this.drawPile : this.discPile;
          for (const c of p.cards) this.flyGhost(c, { x: 320, y: 120 }, rectOf(tgt), 0.6);
          await delay(320);
        } else { this.pendingDrawFrom = { x: HAND_W / 2 - 48, y: -120 }; this.update(); this.pendingDrawFrom = null; await delay(200); }
        break;
      }
      case 'cardTrigger': { const el = this.cardEls.get(p.card); if (el) { el.style.filter = 'brightness(1.8)'; await delay(260); el.style.filter = ''; } break; }
      case 'lunge': await this.lunge(p.unit, p.target, p.all); break;
      case 'hit': await this.hit(p); break;
      case 'hitPause': await delay(70); break;
      case 'hpLoss': {
        const c = this.unitCenter(p.unit);
        const col = p.kind === 'burn' ? 'o' : p.kind === 'bleed' ? 'r' : 'l';
        floatNum(c.x + 14, c.y - 6, `-${p.amount}`, col);
        if (p.kind === 'burn') FX.burst(c.x, c.y, 10, { colors: ['o', 'y', 'R'], speed: 60, g: -80, life: 0.6 });
        if (p.kind === 'bleed') FX.burst(c.x, c.y, 8, { colors: ['r', 'R'], speed: 80, g: 200, life: 0.5 });
        this.flashUnit(p.unit);
        sfx('hit', { pitch: 1.5 });
        this.renderUnit(p.unit);
        await delay(140);
        break;
      }
      case 'execute': { const c = this.unitCenter(p.unit); bigText('處決！', c.y - 40, 'r', c.x); FX.flash('r', 0.2, 0.4); FX.shake(8); sfx('hitHeavy'); await delay(350); break; }
      case 'heal': {
        const c = this.unitCenter(p.unit);
        floatNum(c.x, c.y - 10, `+${p.amount}`, 'f');
        FX.burst(c.x, c.y + 20, 14, { colors: ['f', 'Y', 'w'], speed: 40, g: -90, life: 0.8, jx: 20 });
        sfx('heal');
        this.renderUnit(p.unit);
        this.hud.update();
        await delay(200);
        break;
      }
      case 'revive': {
        const c = this.unitCenter(p.unit);
        bigText(p.text || '復活！', c.y - 40, 'Y', c.x);
        FX.burst(c.x, c.y, 30, { colors: ['Y', 'w', 'y'], speed: 120, life: 0.9 });
        sfx('page');
        this.renderUnit(p.unit);
        await delay(500);
        break;
      }
      case 'death': await this.death(p.unit, p.flee); break;
      case 'poise': this.renderUnit(p.unit); break;
      case 'break': {
        const c = this.unitCenter(p.unit);
        this.renderUnit(p.unit);
        sfx('break');
        FX.flash('w', 0.15, 0.5);
        FX.shake(9);
        FX.burst(c.x, c.y, 40, { colors: ['Y', 'w', 'y', 'l'], speed: 260, size: [2, 4], life: 0.8, g: 260 });
        FX.ring(c.x, c.y, 'Y', 70, 0.4, 3);
        bigText('破防！', c.y - 50, 'Y', c.x);
        await delay(420);
        break;
      }
      case 'mark': { this.renderUnit(p.unit); const c = this.unitCenter(p.unit); FX.burst(c.x, c.y, 8, { colors: ELEM_COL[p.elem], speed: 70, life: 0.4 }); break; }
      case 'reaction': {
        const c = this.unitCenter(p.unit);
        const col = REACT_COL[p.type];
        sfx(p.type);
        bigText(REACTION_NAMES[p.type] + '！', c.y - 46, col, c.x);
        FX.flash(col, 0.15, 0.35);
        FX.shake(p.type === 'overload' ? 9 : 6);
        if (p.type === 'melt') { FX.burst(c.x, c.y, 50, { colors: ['o', 'y', 'Y', 'c', 'w'], speed: 240, size: [2, 4], life: 0.8 }); FX.ring(c.x, c.y, 'o', 60); }
        if (p.type === 'super') { FX.burst(c.x, c.y, 36, { colors: ['c', 'w', 'Y'], speed: 200, life: 0.6 }); for (let i = 0; i < 3; i++) FX.bolt(c.x + (Math.random() - 0.5) * 60, c.y - 70, c.x, c.y, 'c'); }
        if (p.type === 'overload') { for (const e of g.living()) { const cc = this.unitCenter(e); FX.burst(cc.x, cc.y, 24, { colors: ['M', 'Y', 'w', 'o'], speed: 220, life: 0.7 }); FX.ring(cc.x, cc.y, 'M', 50); } }
        await delay(420);
        break;
      }
      case 'ward': { const c = this.unitTop(p.unit); floatNum(c.x, c.y, '屏障抵消', 'c', 'small'); sfx('block'); await delay(200); break; }
      case 'status': {
        this.renderUnit(p.unit);
        const d = STATUS[p.id];
        if (!d) break;
        const c = this.unitTop(p.unit);
        if (!d.isPower) floatNum(c.x + (Math.random() - 0.5) * 30, c.y + 10, `${p.n > 0 ? '+' : ''}${p.n} ${d.name}`, d.type === 'debuff' ? 's' : 'Y', 'small');
        if (d.type === 'debuff') sfx('debuff'); else sfx('buff');
        if (p.id === 'ember' && p.n > 0) { const cc = this.unitCenter(p.unit); FX.burst(cc.x, cc.y, 8 + p.n * 2, { colors: ['o', 'y', 'Y'], speed: 50, g: -120, life: 0.7, jx: 16 }); }
        await delay(110);
        break;
      }
      case 'emberSpend': { const c = this.unitCenter(g.player); FX.burst(c.x + 20, c.y, 16 + p.n * 3, { colors: ['o', 'y', 'Y', 'w'], angle: 0, spread: 0.6, speed: 260, life: 0.5 }); sfx('fire'); await delay(120); break; }
      case 'block': {
        this.renderUnit(p.unit);
        const c = this.unitCenter(p.unit);
        floatNum(c.x - 20, c.y, `+${p.n}`, 'B', 'small');
        FX.burst(c.x - 18, c.y + 20, 8, { colors: ['B', 'c', 'w'], speed: 60, life: 0.4 });
        sfx('block');
        await delay(110);
        break;
      }
      case 'energy': { const r = rectOf(this.energyEl); floatNum(r.cx, r.y - 6, `+${p.n}`, 'Y'); FX.burst(r.cx, r.cy, 12, { colors: ['Y', 'w'], speed: 80, life: 0.5 }); sfx('energy'); this.update(); await delay(120); break; }
      case 'gold': { floatNum(150, 30, `+${p.n} 金幣`, 'Y', 'small'); sfx('gold'); this.hud.update(); await delay(120); break; }
      case 'potionGain': { floatNum(140, 30, '+藥水', 'f', 'small'); this.hud.update(); break; }
      case 'summon': {
        this.layoutUnits();
        this.update();
        const c = this.unitCenter(p.unit);
        FX.burst(c.x, c.y + 20, 26, { colors: ['g', 'G', 'K'], speed: 90, life: 0.6, size: [2, 4] });
        sfx('summon');
        await delay(260);
        break;
      }
      case 'speech': await this.speech(p.unit, p.text); break;
      case 'potion': {
        sfx('potion');
        const c = this.unitCenter(p.target || g.player);
        FX.burst(c.x, c.y, 20, { colors: [POTIONS[p.id].color === 'red' ? 'r' : 'c', 'w', 'Y'], speed: 100, life: 0.6 });
        this.hud.update();
        await delay(200);
        break;
      }
      case 'stunned': { const c = this.unitTop(p.unit); floatNum(c.x, c.y + 6, '暈眩中…', 'Y', 'small'); this.renderUnit(p.unit); await delay(380); break; }
      case 'enemyAct': {
        const r = this.unitEls.get(p.unit);
        if (r) { r.intent.style.filter = 'brightness(2)'; setTimeout(() => { r.intent.style.filter = ''; }, 200); }
        const c = this.unitTop(p.unit);
        floatNum(c.x, c.y - 4, p.move.name, p.move.intent === 'charge' ? 'Y' : 'l', 'small');
        if (p.move.intent === 'charge') { sfx('charge'); const cc = this.unitCenter(p.unit); FX.burst(cc.x, cc.y, 30, { colors: ['Y', 'y', 'w'], speed: 30, g: -100, life: 1, jx: 30, jy: 30 }); }
        await delay(p.move.dmg === undefined ? 350 : 160);
        break;
      }
      case 'dodge': { const c = this.unitTop(p.unit); floatNum(c.x, c.y + 6, '閃避！', 'c', 'small'); sfx('dodge'); const r = this.unitEls.get(p.unit); if (r) { r.spr.style.transform = 'translateX(-14px)'; setTimeout(() => { r.spr.style.transform = ''; }, 180); } await delay(180); break; }
      default: break;
    }
  }

  banner(text, enemy) {
    const b = h('div.turnbanner' + (enemy ? '.enemy' : ''), text);
    this.root.appendChild(b);
    setTimeout(() => b.remove(), 1000);
  }

  flashUnit(u, ms = 80) {
    const r = this.unitEls.get(u);
    if (!r) return;
    r.el.classList.add('flash');
    setTimeout(() => r.el.classList.remove('flash'), ms);
  }

  async lunge(u, target, all) {
    const r = this.unitEls.get(u);
    if (!r) return;
    const dir = u.isPlayer ? 1 : -1;
    r.spr.style.transition = 'transform .08s ease-out';
    r.spr.style.transform = `translateX(${dir * (all ? 30 : 22)}px)`;
    await delay(80);
    r.spr.style.transform = '';
    setTimeout(() => { r.spr.style.transition = ''; }, 120);
  }

  async hit(p) {
    const u = p.unit;
    const c = this.unitCenter(u);
    const info = p.info || {};
    const fxk = info.fx || info.elem;
    const amt = p.amount;
    this.renderUnit(u);
    if (p.hpLoss > 0 || p.blocked === 0) this.flashUnit(u);
    // 擊退
    const r = this.unitEls.get(u);
    if (r && p.hpLoss > 0) { r.spr.style.transform = `translateX(${u.isPlayer ? -6 : 6}px)`; setTimeout(() => { r.spr.style.transform = ''; }, 90); }
    // 粒子
    const cols = fxk === 'fire' ? ELEM_COL.fire : fxk === 'ice' ? ELEM_COL.ice : fxk === 'bolt' ? ELEM_COL.bolt : fxk === 'sun' ? ['Y', 'w', 'y'] : fxk === 'knife' ? ['l', 'w'] : fxk === 'thorns' ? ['f', 'F'] : u.isPlayer ? ['r', 's', 'w'] : ['w', 'Y', 'l'];
    if (info.attack) FX.slash(c.x + (Math.random() - 0.5) * 16, c.y + (Math.random() - 0.5) * 16, -0.8 + (Math.random() - 0.5) * 0.8, 40 + Math.min(40, amt), fxk === 'fire' ? 'o' : fxk === 'ice' ? 'c' : fxk === 'bolt' ? 'Y' : 'w');
    if (fxk === 'bolt') FX.bolt(c.x + 10, c.y - 70, c.x, c.y, 'Y');
    if (fxk === 'ice') FX.burst(c.x, c.y, 12, { colors: ['c', 'w', 'l'], speed: 150, life: 0.4, size: 3, g: 300 });
    if (fxk === 'fire') FX.burst(c.x, c.y, 14, { colors: ['o', 'y', 'R'], speed: 90, g: -160, life: 0.6 });
    FX.burst(c.x, c.y, Math.min(30, 6 + amt), { colors: cols, speed: 90 + amt * 4, life: 0.4 });
    // 數字
    if (p.blocked > 0) floatNum(c.x - 16, c.y - 18, `格擋 ${p.blocked}`, 'B', 'small');
    if (p.hpLoss > 0 || p.blocked === 0) floatNum(c.x + (Math.random() - 0.5) * 20, c.y - 20, `${p.hpLoss}`, u.isPlayer ? 's' : 'w', p.hpLoss >= 30 ? 'big' : '');
    // 音效／震動／頓幀
    if (p.blocked > 0 && p.hpLoss === 0) sfx('clang');
    else if (fxk === 'knife') sfx('knife');
    else if (amt >= 20) sfx('hitHeavy');
    else sfx('hit', { pitch: u.isPlayer ? 0.7 : 1 });
    if (u.isPlayer && p.hpLoss > 0) { sfx('hurt'); FX.flash('R', 0.12, 0.25); }
    FX.shake(Math.min(10, 1 + amt / 5 + (u.isPlayer ? 2 : 0)));
    this.hud.update();
    await delay(amt >= 25 ? 150 : amt >= 12 ? 90 : 55);
  }

  async death(u, flee) {
    const r = this.unitEls.get(u);
    if (!r) return;
    r.dying = true;
    if (u.isPlayer) {
      FX.shake(10);
      sfx('lose');
      r.el.style.transition = 'opacity 1s, filter 1s';
      r.el.style.filter = 'grayscale(1)';
      await delay(700);
      return;
    }
    r.el.style.pointerEvents = 'none';
    if (flee) {
      r.el.style.transition = 'transform .5s ease-in, opacity .5s';
      r.el.style.transform = 'translateX(60px)';
      r.el.style.opacity = '0';
      setTimeout(() => r.el.remove(), 520);
      return;
    }
    sfx('death');
    const ir = rectOf(r.im);
    const canvas = spriteCanvas(r.sid, this.run.hero);
    FX.dissolve(canvas, { x: ir.x, y: ir.y }, r.sc);
    r.el.style.transition = 'opacity .25s';
    r.el.style.opacity = '0';
    await delay(260);
    r.el.remove();
    this.unitEls.delete(u);
    this.layoutUnits();
  }

  async speech(u, text) {
    const r = this.unitEls.get(u);
    if (!r) return;
    const b = h('div.speech', text);
    b.style.bottom = 'auto';
    b.style.top = `${-34 - (text.length > 14 ? 14 : 0)}px`;
    r.el.appendChild(b);
    await delay(900 + text.length * 30);
    b.remove();
  }

  // 打出：卡牌飛到畫面中央
  async animPlay(card) {
    sfx('card');
    const el = this.cardEls.get(card);
    if (!el) return;
    el._leaving = true;
    this.cardEls.delete(card);
    const r = rectOf(el);
    el.remove();
    const ghost = cardEl(card, { g: this.g, tips: false });
    ghost.classList.add('ghost');
    ghost.style.left = r.x + 'px';
    ghost.style.top = r.y + 'px';
    ghost.style.transition = 'left .14s ease-out, top .14s ease-out, transform .14s, opacity .2s';
    overlay().appendChild(ghost);
    ghost.getBoundingClientRect();
    ghost.style.left = '272px';
    ghost.style.top = '60px';
    ghost.style.transform = 'scale(1.15)';
    this.limboEl = ghost;
    this.limboCard = card;
    this.layoutHand();
    await delay(150);
  }
  animOut(card, kind) {
    let el = this.limboCard === card ? this.limboEl : this.cardEls.get(card);
    if (!el) return;
    if (this.limboCard === card) { this.limboEl = null; this.limboCard = null; }
    else {
      const r = rectOf(el);
      this.cardEls.delete(card);
      el.remove();
      el = cardEl(card, { tips: false });
      el.classList.add('ghost');
      el.style.left = r.x + 'px';
      el.style.top = r.y + 'px';
      overlay().appendChild(el);
    }
    el.style.transition = 'left .28s ease-in, top .28s ease-in, transform .28s ease-in, opacity .28s';
    el.getBoundingClientRect();
    if (kind === 'discard') {
      el.style.left = '585px'; el.style.top = '300px'; el.style.transform = 'scale(.2) rotate(30deg)'; el.style.opacity = '0.2';
    } else if (kind === 'exhaust') {
      const r = rectOf(el);
      FX.burst(r.cx, r.cy, 30, { colors: ['o', 'y', 'k', 'g'], speed: 70, g: -120, life: 0.8, jx: 30, jy: 40 });
      el.style.transform = 'scale(1.1)'; el.style.opacity = '0'; el.style.filter = 'brightness(.3) sepia(1)';
    } else {
      const r = rectOf(el);
      FX.burst(r.cx, r.cy, 24, { colors: ['Y', 'w', 'c'], speed: 90, g: -60, life: 0.8, jx: 30, jy: 40 });
      el.style.top = '40px'; el.style.transform = 'scale(.6)'; el.style.opacity = '0';
    }
    setTimeout(() => el.remove(), 320);
    this.layoutHand();
  }
  flyGhost(card, from, to, sc = 0.5) {
    const el = cardEl(card, { tips: false });
    el.classList.add('ghost');
    el.style.left = from.x - 48 + 'px';
    el.style.top = from.y - 66 + 'px';
    overlay().appendChild(el);
    el.style.transition = 'left .3s ease-in, top .3s ease-in, transform .3s, opacity .3s';
    el.getBoundingClientRect();
    el.style.left = to.x - 30 + 'px';
    el.style.top = to.y - 50 + 'px';
    el.style.transform = `scale(${sc})`;
    el.style.opacity = '0.3';
    setTimeout(() => el.remove(), 330);
  }
  animShuffle() {
    const from = rectOf(this.discPile);
    const to = rectOf(this.drawPile);
    for (let i = 0; i < 5; i++) {
      const b = h('div.pile', { style: { left: from.x + 'px', top: from.y + 'px', transition: `left .3s ${i * 0.04}s ease-in-out, top .3s ${i * 0.04}s ease-in-out` } }, h('div.back'));
      overlay().appendChild(b);
      b.getBoundingClientRect();
      b.style.left = to.x + 'px';
      b.style.top = to.y - 30 + 'px';
      setTimeout(() => b.remove(), 400 + i * 40);
    }
  }

  async tutorial() {
    const g = this.g;
    const first = g.living()[0];
    const rec = first ? this.unitEls.get(first) : null;
    const anchors = { hand: this.hand, energy: this.energyEl, intent: rec && rec.intent, poise: rec && rec.poise, end: this.endBtn };
    this.locked = true;
    this.update();
    for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
      const st = TUTORIAL_STEPS[i];
      const el = anchors[st.at];
      if (!el) continue;
      const r = rectOf(el);
      const pad = 3;
      const ring = h('div.tutring', { style: { left: r.x - pad + 'px', top: r.y - pad + 'px', width: r.w + pad * 2 + 'px', height: r.h + pad * 2 + 'px' } });
      const W = 250;
      let x = r.cx - W / 2;
      let y = r.y - 86;
      if (st.side === 'right') { x = r.x + r.w + 10; y = r.cy - 36; }
      if (st.side === 'left') { x = r.x - W - 10; y = r.cy - 36; }
      x = Math.max(6, Math.min(640 - W - 6, x));
      y = Math.max(26, Math.min(360 - 90, y));
      await new Promise((resolve) => {
        const btn = h('button.btn.primary.small', { onclick: () => { sfx('click'); resolve(); } }, i === TUTORIAL_STEPS.length - 1 ? '開始戰鬥！' : '下一步');
        const box = h('div.tutbox.panel', { style: { left: x + 'px', top: y + 'px', width: W + 'px' } },
          h('div.gold-t', `說書人的提示（${i + 1}/${TUTORIAL_STEPS.length}）`),
          h('div', { style: { whiteSpace: 'pre-wrap' } }, st.text),
          h('div.row', { style: { justifyContent: 'flex-end', marginTop: '4px' } }, btn));
        overlay().append(ring, box);
        this._tut = [ring, box];
      });
      for (const e of this._tut) e.remove();
    }
    this._tut = null;
    this.locked = false;
    this.update();
  }

  destroy() {
    if (this._tut) for (const e of this._tut) e.remove();
    TipCtl.block = false;
    this.unbind();
    FX.clear();
    hideTips();
  }
}

// 首次戰鬥的教學：依序指出畫面上的元素
export const TUTORIAL_STEPS = [
  { at: 'hand', side: 'above', text: '這些是你的手牌。\n把卡牌拖曳到敵人身上就能打出；也可以先點卡牌、再點目標。' },
  { at: 'energy', side: 'right', text: '這是能量。打出卡牌要花費能量，費用寫在卡牌左上角。\n能量每回合都會回滿。' },
  { at: 'intent', side: 'left', text: '敵人頭上的圖示是牠下一步的「意圖」。紅色的劍代表攻擊，數字是傷害——先用護甲擋下來！' },
  { at: 'poise', side: 'left', text: '血條下的黃色格子是「架勢」。每次攻擊命中會削掉一格，削光就會「破防」：敵人會暈眩，正在蓄力的大招也會被打斷！' },
  { at: 'end', side: 'left', text: '出完牌就按這裡結束回合。\n把滑鼠移到任何東西上（手機上長按），都能看到詳細說明。去吧！' },
];
void RELICS; void cv;
