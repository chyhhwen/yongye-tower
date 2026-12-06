import { CARDS, cv, baseCost, cardKw, classPool } from '../data/cards.js';
import { STATUS } from '../data/statuses.js';
import { ENEMIES } from '../data/enemies.js';
import { RELICS } from '../data/relics.js';
import { POTIONS, rollPotion } from '../data/potions.js';
import { HEROES } from '../data/heroes.js';
import { RNG } from '../engine/rng.js';

export class Unit {
  constructor(o) {
    this.uid = o.uid;
    this.name = o.name;
    this.hp = o.hp;
    this.maxHp = o.maxHp;
    this.block = 0;
    this.st = {};
    this.fresh = {};
    this.isPlayer = !!o.isPlayer;
    this.alive = true;
  }
  get(id) { return this.st[id] || 0; }
}

export class EnemyUnit extends Unit {
  constructor(def, hp, uid, opts = {}) {
    super({ uid, name: def.name, hp, maxHp: hp });
    this.def = def;
    this.id = def.id;
    this.kind = def.kind;
    this.poiseMax = def.poise;
    this.poise = def.poise;
    this.mark = null;
    this.mem = {};
    this.chosen = [];
    this.history = [];
    this.moveKey = null;
    this.minion = !!opts.minion;
    this.dmgMult = 1;
  }
  get move() { return this.moveKey ? this.def.moves[this.moveKey] : null; }
}

// 無畫面的介面（測試／模擬用）
export const NullUI = {
  fx: async () => {},
  update: () => {},
  choose: async (g, opts) => {
    const n = Math.min(opts.count, opts.cards.length);
    return g.rng.shuffle(opts.cards.slice()).slice(0, n);
  },
};

export function reactionType(a, b) {
  const s = new Set([a, b]);
  if (s.has('fire') && s.has('ice')) return 'melt';
  if (s.has('ice') && s.has('bolt')) return 'super';
  return 'overload';
}
export const REACTION_NAMES = { melt: '融爆', super: '超導', overload: '過載' };

export class Combat {
  constructor(run, enemyIds, opts = {}) {
    this.run = run;
    this.enemyIds = enemyIds;
    this.ui = opts.ui || NullUI;
    this.kind = opts.kind || 'normal';
    run.combatCount = (run.combatCount || 0) + 1;
    this.rng = new RNG(`${run.seed}|combat|${run.act}|${run.floor}|${run.combatCount}`);
    const hero = HEROES[run.hero];
    this.player = new Unit({ uid: 'P', name: hero.name, hp: run.hp, maxHp: run.maxHp, isPlayer: true });
    this.enemies = [];
    this.hand = [];
    this.drawPile = [];
    this.discardPile = [];
    this.exhaustPile = [];
    this.limbo = null;
    this.energy = 0;
    this.turn = 0;
    this.combo = 0;
    this.cardsPlayed = 0;
    this.attacksThisTurn = 0;
    this.skillsThisTurn = 0;
    this.reactionsThisTurn = 0;
    this.phase = 'start';
    this.busy = false;
    this.over = false;
    this.won = false;
    this.ended = false;
    this.flags = { ...(opts.flags || {}) };
    this.tmpSeq = 0;
    this.euid = 0;
    this.killedIds = [];
    this.lastCardDamage = 0;
    this._cardDmg = 0;
    this.carryEnergy = 0;
    this.stats = { dmgDealt: 0, maxHit: 0, dmgTaken: 0, cardsPlayed: 0, breaks: 0, reactions: 0, maxCombo: 0, burnApplied: 0, bleedApplied: 0, maxEmber: 0, potions: 0, kills: 0, turnReactions: 0, maxTurnReactions: 0 };
    this.modsCache = {};
    for (const r of run.relics) {
      const d = RELICS[r.id];
      if (d && d.mods) for (const [k, v] of Object.entries(d.mods)) this.modsCache[k] = (this.modsCache[k] || 0) + v;
    }
    this.maxEnergy = 3 + this.mod('energy');
    this.drawPerTurn = 5 + this.mod('draw');
    this.onEnd = null;
  }

  mod(k) { return this.modsCache[k] || 0; }
  relic(id) { return this.run.relics.find((r) => r.id === id); }
  living() { return this.enemies.filter((e) => e.alive); }
  randomEnemy() { return this.rng.pick(this.living()); }
  minionCount() { return this.living().filter((e) => e.minion).length; }
  cardType(c) { return CARDS[c.id].type; }
  randomClassCard(rarity) {
    const pool = classPool(this.run.hero, rarity);
    const d = this.rng.pick(pool);
    return d ? d.id : null;
  }

  makeEnemy(id, opts = {}) {
    const def = ENEMIES[id];
    const f = this.run.fate || 0;
    let hpMult = 1;
    let dmgMult = 1;
    if (f >= 1) hpMult += 0.1;
    if (f >= 3 && def.kind === 'normal') dmgMult += 0.1;
    if (f >= 6 && def.kind === 'elite') { hpMult += 0.15; dmgMult += 0.15; }
    if (f >= 8 && def.kind === 'boss') { hpMult += 0.1; dmgMult += 0.1; }
    const hp = Math.max(1, Math.round(this.rng.range(def.hp[0], def.hp[1]) * hpMult * (opts.hpMult || 1)));
    const e = new EnemyUnit(def, hp, 'E' + ++this.euid, opts);
    e.dmgMult = dmgMult;
    let poise = def.poise + (f >= 10 ? 2 : 0) - this.mod('monocle');
    e.poiseMax = Math.max(2, poise);
    e.poise = e.poiseMax;
    return e;
  }

  // ---------- 開始 ----------
  // 先產生敵人（畫面可以在開場對話時就顯示牠們）
  spawn() {
    if (this.spawned) return;
    this.spawned = true;
    for (const id of this.enemyIds) this.enemies.push(this.makeEnemy(id));
  }

  async start() {
    this.spawn();
    // 建立牌堆
    const cards = this.run.deck.map((c) => ({ uid: c.uid, id: c.id, up: !!c.up }));
    this.rng.shuffle(cards);
    const innate = cards.filter((c) => cardKw(c).includes('固有'));
    const rest = cards.filter((c) => !cardKw(c).includes('固有'));
    this.drawPile = [...rest, ...innate];
    this.innateCount = innate.length;
    this.ui.update();
    await this.ui.fx('combatStart', {});
    for (const e of this.enemies) if (e.def.init) await e.def.init(this, e);
    await this.emit('combatStart', {});
    for (const e of this.living()) this.chooseIntent(e);
    await this.startPlayerTurn();
    await this.settle();
  }

  chooseIntent(e) {
    if (!e.alive) return;
    const k = e.def.next(this, e);
    e.moveKey = k;
    e.chosen.push(k);
  }

  moveDamage(e, m) {
    const raw = typeof m.dmg === 'function' ? m.dmg(this, e) : m.dmg;
    return Math.round(raw * e.dmgMult);
  }

  intentInfo(e) {
    if (!e.alive) return null;
    if (e.get('stun') > 0) return { type: 'stun', name: '暈眩' };
    const m = e.move;
    if (!m) return null;
    const info = { type: m.intent, name: m.name };
    if (m.dmg !== undefined) {
      info.dmg = this.calcAttack(e, this.player, this.moveDamage(e, m), {});
      info.hits = m.hits || 1;
      if (this.player.get('dodge') > 0) info.dodge = true;
    }
    return info;
  }

  // ---------- 回合 ----------
  async startPlayerTurn() {
    if (this.over) return;
    this.turn++;
    this.phase = 'player';
    this.activeUnit = this.player;
    this.combo = 0;
    this.cardsPlayed = 0;
    this.attacksThisTurn = 0;
    this.skillsThisTurn = 0;
    this.reactionsThisTurn = 0;
    if (this.player.get('k_steadfast') > 0) this.player.block = Math.floor(this.player.block / 2);
    else this.player.block = 0;
    for (const e of this.living()) e.poise = e.poiseMax;
    let en = this.maxEnergy + this.carryEnergy + this.player.get('energized') - this.player.get('drained');
    if (this.turn === 1) en += this.mod('firstTurnEnergy');
    this.setStatus(this.player, 'energized', 0);
    this.setStatus(this.player, 'drained', 0);
    this.energy = Math.max(0, en);
    this.carryEnergy = 0;
    await this.ui.fx('playerTurn', { turn: this.turn });
    await this.emit('turnStart', { unit: this.player });
    if (this.over) return;
    let n = this.drawPerTurn + this.player.get('drawUp');
    if (this.turn === 1) n = Math.max(n + this.mod('firstTurnDraw'), this.innateCount || 0);
    this.setStatus(this.player, 'drawUp', 0);
    await this.draw(n);
    await this.emit('afterDraw', {});
    this.ui.update();
  }

  async endTurn() {
    if (this.busy || this.over || this.phase !== 'player') return;
    this.busy = true;
    try {
      this.phase = 'enemy';
      for (const c of this.hand.slice()) {
        const d = CARDS[c.id];
        if (d.endTurn) {
          await this.ui.fx('cardTrigger', { card: c });
          await d.endTurn(this, c);
          if (this.over) break;
        }
      }
      if (!this.over) {
        for (const c of this.hand.slice()) if (cardKw(c).includes('虛無')) await this.exhaust(c);
        this.carryEnergy = Math.min(this.mod('energyCarry'), this.energy);
        const keep = [];
        const toss = [];
        for (const c of this.hand) {
          if (cardKw(c).includes('保留') || c.retainOnce) keep.push(c);
          else toss.push(c);
          c.retainOnce = false;
          c.costTurn = null;
        }
        this.hand = keep;
        this.discardPile.push(...toss);
        await this.ui.fx('discardHand', { cards: toss });
        await this.emit('turnEnd', { unit: this.player });
        this.tickDurations(this.player);
        for (const e of this.living()) if (e.get('steady') > 0) this.setStatus(e, 'steady', 0);
        this.ui.update();
      }
      if (!this.over) await this.enemyPhase();
      if (!this.over) await this.startPlayerTurn();
    } finally {
      this.busy = false;
      await this.settle();
    }
  }

  async enemyPhase() {
    await this.ui.fx('enemyTurn', {});
    this.windcapeUsed = false;
    const order = this.living().slice();
    for (const e of order) {
      if (this.over) return;
      if (!e.alive) continue;
      this.activeUnit = e;
      e.block = 0;
      this.ui.update();
      await this.emit('turnStart', { unit: e });
      if (!e.alive || this.over) continue;
      if (e.get('stun') > 0) {
        this.setStatus(e, 'stun', 0);
        this.setStatus(e, 'steady', 1);
        e.history.push('_stun');
        await this.ui.fx('stunned', { unit: e });
      } else {
        const m = e.move;
        if (m) {
          await this.ui.fx('enemyAct', { unit: e, move: m });
          if (m.act) await m.act(this, e, m);
          else await this.enemyAttack(e, m);
          e.history.push(e.moveKey);
        }
      }
      if (this.over) return;
      if (e.alive) {
        await this.emit('turnEnd', { unit: e });
        this.tickDurations(e);
      }
      this.ui.update();
    }
    this.activeUnit = null;
    for (const e of this.living()) this.chooseIntent(e);
    this.ui.update();
  }

  tickDurations(u) {
    for (const id of Object.keys(u.st)) {
      const def = STATUS[id];
      if (!def || !def.dur) continue;
      if (u.fresh[id]) { u.fresh[id] = false; continue; }
      this.addStatus(u, id, -1);
    }
  }

  // ---------- 卡牌 ----------
  costOf(card) {
    let c = baseCost(card);
    if (c === 'X' || c < 0) return c;
    if (card.costTurn !== undefined && card.costTurn !== null) c = card.costTurn;
    if (this.player.get('longNight') > 0) c += 1;
    return Math.max(0, c);
  }

  isPlayable(card) {
    const d = CARDS[card.id];
    const kw = cardKw(card);
    if (kw.includes('不能打出') || d.cost === -1 || !d.play) return false;
    if (d.canPlay && !d.canPlay(this, card)) return false;
    return true;
  }

  canPlay(card) {
    if (this.over || this.phase !== 'player' || this.busy) return false;
    if (!this.isPlayable(card)) return false;
    const c = this.costOf(card);
    if (c !== 'X' && c > this.energy) return false;
    return true;
  }

  async playCard(card, target, opts = {}) {
    if (!opts.nested && (this.busy || !this.canPlay(card))) return false;
    if (opts.nested && (this.over || !this.isPlayable(card))) return false;
    const d = CARDS[card.id];
    if (d.target === 'enemy' && (!target || !target.alive)) {
      target = this.randomEnemy();
      if (!target) return false;
    }
    if (!opts.nested) this.busy = true;
    try {
      const cost = this.costOf(card);
      let x = 0;
      let paid = 0;
      if (cost === 'X') { x = this.energy; if (!opts.free) { paid = x; this.energy = 0; } }
      else if (!opts.free) { paid = cost; this.energy -= cost; }
      this.removeFromZones(card);
      this.limbo = card;
      this.combo++;
      this.cardsPlayed++;
      this.stats.cardsPlayed++;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
      if (d.type === 'attack') this.attacksThisTurn++;
      if (d.type === 'skill') this.skillsThisTurn++;
      this.ui.update();
      await this.ui.fx('cardPlay', { card, target });
      let times = 1;
      if (this.player.get('echo') > 0) { this.addStatus(this.player, 'echo', -1); times++; }
      if (d.type === 'attack' && this.player.get('cloneAtk') > 0) { this.addStatus(this.player, 'cloneAtk', -1); times++; }
      if (d.type === 'power' && this.relic('mirror') && !this.flags.mirror) { this.flags.mirror = true; times++; }
      this._cardDmg = 0;
      for (let i = 0; i < times; i++) {
        if (this.over) break;
        let t = target;
        if (d.target === 'enemy' && (!t || !t.alive)) t = this.randomEnemy();
        if (d.target === 'enemy' && !t) break;
        if (i > 0) await this.ui.fx('echo', { card });
        await d.play(this, card, t, x);
      }
      if (d.type === 'attack' && this.player.get('vigor') > 0) this.setStatus(this.player, 'vigor', 0);
      if (d.type === 'attack' && this._cardDmg > 0) this.lastCardDamage = this._cardDmg;
      this.limbo = null;
      const kw = cardKw(card);
      if (d.type === 'power') {
        await this.ui.fx('powerGone', { card });
      } else if (kw.includes('消耗')) {
        this.exhaustPile.push(card);
        await this.ui.fx('exhaust', { card });
        await this.emit('exhaust', { card });
      } else {
        this.discardPile.push(card);
        await this.ui.fx('toDiscard', { card });
      }
      if (!this.over) await this.emit('cardPlayed', { card, target, paid });
      this.ui.update();
    } finally {
      if (!opts.nested) {
        this.busy = false;
        await this.settle();
      }
    }
    return true;
  }

  async playTopOfDraw() {
    if (!this.drawPile.length) await this.reshuffle();
    const c = this.drawPile[this.drawPile.length - 1];
    if (!c) return;
    if (!this.isPlayable(c)) { await this.discard(c); return; }
    const d = CARDS[c.id];
    await this.playCard(c, d.target === 'enemy' ? this.randomEnemy() : null, { free: true, nested: true });
  }

  removeFromZones(card) {
    for (const z of [this.hand, this.drawPile, this.discardPile, this.exhaustPile]) {
      const i = z.indexOf(card);
      if (i >= 0) { z.splice(i, 1); return z; }
    }
    return null;
  }

  async reshuffle() {
    if (!this.discardPile.length) return;
    this.drawPile = this.rng.shuffle(this.discardPile.splice(0)).concat(this.drawPile);
    await this.ui.fx('shuffle', {});
    await this.emit('shuffle', {});
  }

  async draw(n) {
    const drawn = [];
    for (let i = 0; i < n; i++) {
      if (this.over) break;
      if (this.hand.length >= 10) break;
      if (!this.drawPile.length) {
        if (!this.discardPile.length) break;
        if (drawn.length) { await this.ui.fx('draw', { cards: drawn.splice(0) }); }
        await this.reshuffle();
        if (!this.drawPile.length) break;
      }
      const c = this.drawPile.pop();
      this.hand.push(c);
      drawn.push(c);
    }
    if (drawn.length) await this.ui.fx('draw', { cards: drawn });
    this.ui.update();
    return drawn;
  }

  async exhaust(card) {
    if (!this.removeFromZones(card) && this.limbo !== card) return;
    this.exhaustPile.push(card);
    await this.ui.fx('exhaust', { card });
    await this.emit('exhaust', { card });
    this.ui.update();
  }

  async discard(card) {
    if (!this.removeFromZones(card)) return;
    this.discardPile.push(card);
    await this.ui.fx('toDiscard', { card });
    await this.emit('discard', { card });
    this.ui.update();
  }

  async moveToHand(card) {
    if (this.hand.length >= 10) return;
    this.removeFromZones(card);
    this.hand.push(card);
    await this.ui.fx('toHand', { card });
    this.ui.update();
  }

  makeCard(id, up) { return { uid: 't' + ++this.tmpSeq, id, up: !!up, temp: true }; }

  async addCards(id, n, where = 'hand', up = false) {
    const made = [];
    for (let i = 0; i < n; i++) {
      const c = this.makeCard(id, up);
      if (where === 'hand') {
        if (this.hand.length >= 10) this.discardPile.push(c);
        else this.hand.push(c);
      } else if (where === 'draw') {
        this.drawPile.splice(this.rng.int(this.drawPile.length + 1), 0, c);
      } else this.discardPile.push(c);
      made.push(c);
    }
    await this.ui.fx('addCards', { cards: made, where });
    this.ui.update();
    return made;
  }

  async choose(opts) {
    let cards = opts.from === 'hand' ? this.hand : opts.from === 'discard' ? this.discardPile : opts.from === 'draw' ? this.drawPile : opts.cards || [];
    if (opts.filter) cards = cards.filter(opts.filter);
    if (!cards.length) return [];
    const count = Math.min(opts.count || 1, cards.length);
    const res = await this.ui.choose(this, { ...opts, cards: cards.slice(), count });
    return res || [];
  }

  // ---------- 傷害 ----------
  calcAttack(src, t, base, opts = {}) {
    let d = base + (opts.bonus || 0);
    if (src && !opts.fixed) {
      d += src.get('might');
      if (src.isPlayer && opts.card && CARDS[opts.card.id].type === 'attack') d += src.get('vigor');
      if (src.get('weak') > 0) d *= 0.75;
    }
    if (t && t.get('exposed') > 0) d *= 1.5;
    if (src && src.isPlayer && t && !t.isPlayer && this.kind !== 'normal' && this.mod('eliteDmg')) d *= 1 + this.mod('eliteDmg');
    if (opts.mult) d *= opts.mult;
    if (t && t.get('phase') > 0) d *= 0.5;
    return Math.max(0, Math.floor(d));
  }

  previewDamage(card, target) {
    const d = CARDS[card.id];
    let base = cv(card, 'dmg') || 0;
    if (d.extraDmg) base += d.extraDmg(this, card);
    const mult = d.targetMult ? d.targetMult(this, target) : 1;
    return this.calcAttack(this.player, target, base, { card, mult });
  }

  calcBlock(base) {
    let b = base + this.player.get('guard');
    if (this.player.get('frail') > 0) b *= 0.75;
    return Math.max(0, Math.floor(b));
  }

  async attack(src, t, base, opts = {}) {
    const res = { hpLoss: 0, blocked: 0, killed: false, broke: false, reactions: 0, hits: 0 };
    if (this.over || !t) return res;
    const hits = opts.hits ?? 1;
    if (!opts.noLunge && src) await this.ui.fx('lunge', { unit: src, target: t });
    let firstHit = true;
    for (let i = 0; i < hits; i++) {
      if (this.over) break;
      let tgt = t;
      if (opts.random) { tgt = this.randomEnemy(); if (!tgt) break; }
      if (!tgt.alive) break;
      const elem = opts.elems ? opts.elems[i % opts.elems.length] : opts.elem;
      let dmg = this.calcAttack(src, tgt, base, opts);
      if (tgt.isPlayer && this.mod('windcape') && !this.windcapeUsed) {
        this.windcapeUsed = true;
        dmg = Math.max(0, dmg - this.mod('windcape'));
      }
      if (src && src.isPlayer && opts.card) this._cardDmg += dmg;
      if (tgt.get('dodge') > 0) {
        this.addStatus(tgt, 'dodge', -1);
        await this.ui.fx('dodge', { unit: tgt });
        firstHit = false;
        continue;
      }
      const r = await this.dealDamage(src, tgt, dmg, { attack: true, card: opts.card, elem, pierce: opts.pierce, fx: opts.fx, hitIndex: i });
      res.hpLoss += r.hpLoss;
      res.blocked += r.blocked;
      res.hits++;
      if (r.killed) res.killed = true;
      if (this.over && !tgt.isPlayer && res.killed) break;
      // 出血
      if (tgt.alive && tgt.get('bleed') > 0) {
        await this.loseHp(tgt, tgt.get('bleed'), { kind: 'bleed' });
        if (!tgt.alive) res.killed = true;
      }
      // 荊棘／反擊
      if (src && src.alive && src !== tgt && !this.over) {
        const th = tgt.get('thorns') + tgt.get('counter');
        if (th > 0) await this.spellDamage(src, th, { fx: 'thorns', thorns: true, src: tgt });
      }
      // 架勢
      if (src && src.isPlayer && !tgt.isPlayer && tgt.alive && !opts.noPoise) {
        let p = 1 + (opts.shock || 0);
        if (firstHit && opts.card && this.mod('poiseFirstHit')) p += this.mod('poiseFirstHit');
        if (await this.poiseDamage(tgt, p, src)) res.broke = true;
      }
      // 元素
      if (elem && tgt.alive && !tgt.isPlayer) {
        if (await this.mark(tgt, elem, src)) res.reactions++;
      }
      if (opts.onHit) await opts.onHit(tgt);
      if (!this.over) await this.emit('attackHit', { source: src, target: tgt, dmg, hpLoss: r.hpLoss, blocked: r.blocked, card: opts.card });
      firstHit = false;
      if (hits > 1 && i < hits - 1) await this.ui.fx('hitPause', {});
    }
    return res;
  }

  async dealDamage(src, t, amount, info = {}) {
    let blocked = 0;
    if (!info.pierce && t.block > 0) {
      blocked = Math.min(t.block, amount);
      t.block -= blocked;
    }
    const hpLoss = amount - blocked;
    t.hp -= hpLoss;
    if (src && src.isPlayer && !t.isPlayer) {
      this.stats.dmgDealt += hpLoss;
      this.stats.maxHit = Math.max(this.stats.maxHit, amount);
    }
    if (t.isPlayer) this.stats.dmgTaken += hpLoss;
    await this.ui.fx('hit', { unit: t, src, amount, blocked, hpLoss, info });
    if (info.attack && amount > 0 && hpLoss === 0 && blocked > 0) await this.emit('attackBlocked', { source: src, target: t });
    let killed = false;
    if (t.hp <= 0) killed = await this.checkDeath(t, src);
    else if (hpLoss > 0) await this.emit('damaged', { unit: t, amount: hpLoss, source: src, info });
    return { blocked, hpLoss, killed };
  }

  async spellDamage(t, n, opts = {}) {
    if (this.over || !t || !t.alive || n <= 0) return { hpLoss: 0, blocked: 0, killed: false };
    let d = n;
    if (!opts.thorns && t.get('exposed') > 0) d = Math.floor(d * 1.5);
    if (t.get('phase') > 0) d = Math.floor(d / 2);
    return this.dealDamage(opts.src || null, t, d, { spell: true, fx: opts.fx });
  }

  async loseHp(u, n, info = {}) {
    if (this.over || !u || !u.alive || n <= 0) return 0;
    if (u.get('phase') > 0 && info.kind !== 'self') n = Math.max(1, Math.floor(n / 2));
    u.hp -= n;
    if (u.isPlayer) this.stats.dmgTaken += n;
    else this.stats.dmgDealt += n;
    await this.ui.fx('hpLoss', { unit: u, amount: n, kind: info.kind });
    if (u.hp <= 0) await this.checkDeath(u, null);
    else await this.emit('damaged', { unit: u, amount: n, info });
    return n;
  }

  async kill(t) {
    if (!t || !t.alive) return;
    await this.ui.fx('execute', { unit: t });
    t.hp = 0;
    await this.checkDeath(t, this.player);
  }

  async heal(u, n) {
    if (!u || !u.alive || n <= 0) return 0;
    if (u.isPlayer) n = Math.floor(n * (1 + this.mod('healMult')));
    const before = u.hp;
    u.hp = Math.min(u.maxHp, u.hp + n);
    const amt = u.hp - before;
    if (amt > 0) await this.ui.fx('heal', { unit: u, amount: amt });
    return amt;
  }

  async checkDeath(u, src) {
    if (!u.alive || u.hp > 0) return false;
    if (u.isPlayer) {
      const pi = this.run.potions.indexOf('p_fairy');
      if (pi >= 0) {
        this.run.potions[pi] = null;
        u.hp = Math.max(1, Math.floor(u.maxHp * 0.3));
        await this.ui.fx('revive', { unit: u, text: '瓶中精靈！' });
        return false;
      }
      const ph = this.relic('phoenix');
      if (ph && !ph.used) {
        ph.used = true;
        u.hp = Math.floor(u.maxHp * 0.5);
        await this.ui.fx('revive', { unit: u, text: '浴火重生！' });
        return false;
      }
      u.hp = 0;
      u.alive = false;
      await this.ui.fx('death', { unit: u });
      this.over = true;
      this.won = false;
      return true;
    }
    if (u.def.onDeath) {
      const saved = await u.def.onDeath(this, u);
      if (saved) { u.hp = Math.max(1, u.hp); this.ui.update(); return false; }
    }
    u.hp = 0;
    u.alive = false;
    u.block = 0;
    this.killedIds.push(u.id);
    this.stats.kills++;
    await this.ui.fx('death', { unit: u });
    await this.emit('enemyDeath', { enemy: u, source: src });
    if (!this.over && this.living().filter((e) => !e.minion).length === 0) {
      for (const m of this.living()) {
        m.alive = false;
        m.hp = 0;
        m.fled = true;
        await this.ui.fx('death', { unit: m, flee: true });
      }
      this.over = true;
      this.won = true;
    }
    return true;
  }

  // ---------- 架勢 ----------
  async poiseDamage(e, n, src) {
    if (this.over || !e.alive || e.isPlayer || e.poiseMax <= 0) return false;
    if (e.get('steady') > 0 || e.get('stun') > 0 || e.poise <= 0) return false;
    e.poise = Math.max(0, e.poise - n);
    await this.ui.fx('poise', { unit: e, n });
    if (e.poise === 0) { await this.breakEnemy(e, src); return true; }
    return false;
  }

  async breakEnemy(e, src) {
    e.poise = 0;
    this.setStatus(e, 'stun', 1);
    this.addStatus(e, 'exposed', 1 + this.mod('eyeExposed'));
    this.stats.breaks++;
    await this.ui.fx('break', { unit: e });
    if (e.def.onBreak) await e.def.onBreak(this, e);
    await this.emit('poiseBreak', { enemy: e, source: src });
    this.ui.update();
  }

  async forceBreak(e) {
    if (!e || !e.alive || e.get('steady') > 0 || e.get('stun') > 0) return false;
    await this.breakEnemy(e, this.player);
    return true;
  }

  // ---------- 元素 ----------
  async mark(e, elem, src) {
    if (this.over || !e || !e.alive || e.isPlayer) return false;
    const cur = e.mark;
    if (!cur || cur === elem) {
      e.mark = elem;
      await this.ui.fx('mark', { unit: e, elem });
      return false;
    }
    const type = reactionType(cur, elem);
    e.mark = this.player.get('m_eternal') > 0 ? elem : null;
    await this.reaction(e, type);
    return true;
  }

  async reaction(e, type) {
    this.reactionsThisTurn++;
    this.stats.reactions++;
    this.stats.maxTurnReactions = Math.max(this.stats.maxTurnReactions, this.reactionsThisTurn);
    const R = 5 + this.player.get('arcana') + this.player.get('reactBonus');
    await this.ui.fx('reaction', { unit: e, type });
    if (type === 'melt') {
      await this.spellDamage(e, R * 2, { fx: 'melt' });
      if (e.alive) await this.poiseDamage(e, 2, this.player);
    } else if (type === 'super') {
      if (e.alive) {
        e.block = 0;
        await this.apply(e, 'exposed', 1, this.player);
        await this.spellDamage(e, R, { fx: 'super' });
        if (e.alive) await this.poiseDamage(e, 2, this.player);
      }
    } else {
      for (const x of this.living()) {
        await this.spellDamage(x, R, { fx: 'overload' });
        if (x.alive) await this.poiseDamage(x, 1, this.player);
      }
    }
    if (!this.over) await this.emit('reaction', { enemy: e, type });
  }

  // ---------- 狀態 ----------
  addStatus(u, id, n) { this.setStatus(u, id, (u.st[id] || 0) + n); }
  setStatus(u, id, v) {
    const def = STATUS[id];
    if (v === 0 || (v < 0 && !(def && def.canNeg))) delete u.st[id];
    else u.st[id] = v;
  }

  async apply(t, id, n, src) {
    if (this.over || !t || !t.alive || !n) return;
    const def = STATUS[id];
    if (!def) return;
    if (def.type === 'debuff' && n > 0 && t.get('ward') > 0) {
      this.addStatus(t, 'ward', -1);
      await this.ui.fx('ward', { unit: t });
      return;
    }
    this.addStatus(t, id, n);
    if (def.dur && this.activeUnit === t) t.fresh[id] = true;
    if (!t.isPlayer && id === 'burn') this.stats.burnApplied += n;
    if (!t.isPlayer && id === 'bleed') this.stats.bleedApplied += n;
    await this.ui.fx('status', { unit: t, id, n });
    await this.emit('statusApplied', { unit: t, id, n, source: src });
  }

  async applyAll(id, n) {
    for (const e of this.living()) await this.apply(e, id, n, this.player);
  }

  async applyPower(card, n) { await this.apply(this.player, card.id, n, this.player); }

  async gainEmber(n) {
    if (n <= 0 || this.over) return;
    this.addStatus(this.player, 'ember', n);
    this.stats.maxEmber = Math.max(this.stats.maxEmber, this.player.get('ember'));
    await this.ui.fx('status', { unit: this.player, id: 'ember', n });
    await this.emit('emberGained', { n });
  }

  async spendEmber() {
    const n = this.player.get('ember');
    if (n > 0) {
      this.setStatus(this.player, 'ember', 0);
      await this.ui.fx('emberSpend', { n });
    }
    return n;
  }

  // ---------- 便利方法（卡牌用） ----------
  async hit(t, card, opts = {}) {
    const d = CARDS[card.id];
    const base = opts.base ?? (cv(card, 'dmg') || 0);
    return this.attack(this.player, t, base, {
      card, hits: opts.hits ?? (cv(card, 'hits') || 1), shock: (cv(card, 'shock') || 0) + (opts.shock || 0),
      elem: opts.elem !== undefined ? opts.elem : d.elem, elems: opts.elems, bonus: opts.bonus, mult: opts.mult,
      pierce: opts.pierce, fx: opts.fx || d.fx, onHit: opts.onHit, noLunge: opts.noLunge,
    });
  }

  async hitAll(card, opts = {}) {
    const res = { hpLoss: 0, killed: false, broke: false, reactions: 0 };
    await this.ui.fx('lunge', { unit: this.player, all: true });
    for (const e of this.living()) {
      if (this.over) break;
      const r = await this.hit(e, card, { ...opts, noLunge: true });
      res.hpLoss += r.hpLoss;
      if (r.killed) res.killed = true;
      if (r.broke) res.broke = true;
      res.reactions += r.reactions;
    }
    return res;
  }

  async hitRandom(card, opts = {}) {
    const d = CARDS[card.id];
    const t = this.randomEnemy();
    if (!t) return null;
    return this.attack(this.player, t, cv(card, 'dmg') || 0, {
      card, hits: cv(card, 'hits') || 1, random: true, elem: d.elem, shock: cv(card, 'shock') || 0, fx: opts.fx || d.fx,
    });
  }

  async block(card, key = 'block', extra = 0) {
    const base = (key ? cv(card, key) || 0 : 0) + extra;
    await this.gainBlock(this.player, this.calcBlock(base), { raw: true });
  }

  async gainBlock(u, n, opts = {}) {
    if (this.over || !u || !u.alive) return;
    if (!opts.raw && u.isPlayer) n = this.calcBlock(n);
    if (n <= 0) return;
    u.block += n;
    await this.ui.fx('block', { unit: u, n });
    await this.emit('blockGained', { unit: u, n });
  }

  async gainEnergy(n) {
    if (n <= 0) return;
    this.energy += n;
    await this.ui.fx('energy', { n });
    this.ui.update();
  }

  async gainGold(n) {
    n = Math.floor(n * (1 + this.mod('goldMult')));
    this.run.gold += n;
    this.run.stats.goldEarned = (this.run.stats.goldEarned || 0) + n;
    await this.ui.fx('gold', { n });
  }

  async gainRandomPotion() {
    const slots = this.run.potions;
    const i = slots.indexOf(null);
    if (i < 0) return;
    slots[i] = rollPotion(this.rng, this.run.hero);
    await this.ui.fx('potionGain', { id: slots[i] });
    this.ui.update();
  }

  async summon(id, opts = {}) {
    if (this.living().length >= 5) return null;
    const e = this.makeEnemy(id, opts);
    this.enemies.push(e);
    if (e.def.init) await e.def.init(this, e);
    this.chooseIntent(e);
    await this.ui.fx('summon', { unit: e });
    this.ui.update();
    return e;
  }

  async enemyAttack(e, m) {
    return this.attack(e, this.player, this.moveDamage(e, m), { hits: m.hits || 1 });
  }

  async say(e, text) { await this.ui.fx('speech', { unit: e, text }); }

  // ---------- 藥水 ----------
  async usePotion(slot, target) {
    if (this.busy || this.over || this.phase !== 'player') return false;
    const id = this.run.potions[slot];
    if (!id) return false;
    const p = POTIONS[id];
    if (!p.use) return false;
    if (p.target === 'enemy' && (!target || !target.alive)) return false;
    this.busy = true;
    try {
      this.run.potions[slot] = null;
      await this.ui.fx('potion', { id, target });
      await p.use(this, target);
      this.stats.potions++;
      this.ui.update();
    } finally {
      this.busy = false;
      await this.settle();
    }
    return true;
  }

  // ---------- 事件派發 ----------
  async emit(ev, payload = {}) {
    if (this.over && ev !== 'combatEnd') return;
    for (const r of this.run.relics.slice()) {
      const h = RELICS[r.id] && RELICS[r.id].hooks && RELICS[r.id].hooks[ev];
      if (h) {
        await h(this, r, payload);
        if (this.over && ev !== 'combatEnd') return;
      }
    }
    const units = [this.player, ...this.enemies];
    for (const u of units) {
      if (!u.alive) continue;
      for (const id of Object.keys(u.st)) {
        const n = u.st[id];
        if (!n) continue;
        const h = STATUS[id] && STATUS[id].hooks && STATUS[id].hooks[ev];
        if (h) {
          await h(this, u, n, payload);
          if (this.over && ev !== 'combatEnd') return;
        }
      }
      if (!u.isPlayer && u.def.on && u.def.on[ev]) {
        await u.def.on[ev](this, u, payload);
        if (this.over) return;
      }
    }
  }

  async settle() {
    if (this.over && !this.ended) {
      this.ended = true;
      this.phase = 'over';
      if (this.won) await this.emit('combatEnd', { won: true });
      this.run.hp = Math.max(0, Math.min(this.player.maxHp, this.player.hp));
      this.ui.update();
      if (this.onEnd) await this.onEnd(this);
    }
  }
}
