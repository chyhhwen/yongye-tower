// 無畫面模擬器：用簡單 AI 跑很多場冒險，檢查錯誤與平衡
// 用法：node tools/sim.mjs [每位英雄場數=30] [永夜等級=0] [英雄=all]
import { CARDS, cv, canUpgrade } from '../js/data/cards.js';
import { RELICS } from '../js/data/relics.js';
import { POTIONS } from '../js/data/potions.js';
import { pickEvent } from '../js/data/events.js';
import { Combat } from '../js/game/combat.js';
import { newRun, startAct, getRng, genShop, restHealAmount, healRun, upgradeCard, removeCard, addCard, addRelic, addPotion, rollRelicTiered, rollBlessings, BLESSINGS, runScore, setUnlockFilter } from '../js/game/run.js';
import { availableNodes } from '../js/game/map.js';
import { enterNode, encounterFor, onCombatWon, claimReward, afterBoss, goNextAct, makeEventCtx } from '../js/game/flow.js';
import { defaultMeta, finishRun, unlockFilterFor } from '../js/game/meta.js';
import { RNG } from '../js/engine/rng.js';

const N = +(process.argv[2] || 30);
const FATE = +(process.argv[3] || 0);
const ONLY = process.argv[4] || 'all';
const ai = new RNG('ai-' + (process.env.SEED || Date.now()));

// ---------- 戰鬥 AI ----------
function threat(g, e) {
  const i = g.intentInfo(e);
  return i && i.dmg ? i.dmg * (i.hits || 1) : 0;
}
function incoming(g) {
  let s = 0;
  for (const e of g.living()) s += threat(g, e);
  if (g.player.get('burn')) s += g.player.get('burn');
  return s;
}
function pickTarget(g, c) {
  const L = g.living();
  if (!L.length) return null;
  const d = CARDS[c.id];
  // 能擊殺的目標優先（威脅大者）
  let best = null;
  let bs = -1e9;
  for (const e of L) {
    let s = 0;
    const dmg = d.type === 'attack' ? g.previewDamage(c, e) * (cv(c, 'hits') || 1) : 0;
    if (dmg >= e.hp + e.block) s += 100 + threat(g, e);
    if (!e.minion) s += 30;
    s -= e.hp * 0.3;
    s += threat(g, e) * 0.5;
    if (e.get('stun')) s -= 10;
    if (s > bs) { bs = s; best = e; }
  }
  return best;
}
function cardValue(g, c, need) {
  const d = CARDS[c.id];
  const cost = g.costOf(c);
  const ec = cost === 'X' ? Math.max(1, g.energy) : cost;
  let v = 0;
  if (d.type === 'power') v = g.turn <= 3 ? 26 : 9;
  if (d.type === 'attack') {
    const hits = cv(c, 'hits') || 1;
    if (d.target === 'all') {
      for (const e of g.living()) v += Math.min(e.hp + e.block, g.previewDamage(c, e) * hits);
    } else {
      const t = pickTarget(g, c);
      if (t) {
        const dmg = g.previewDamage(c, t) * hits;
        v += Math.min(t.hp + t.block, dmg);
        if (dmg >= t.hp + t.block) v += 6 + threat(g, t);
        const shock = cv(c, 'shock') || 0;
        if (t.poise > 0 && t.poise <= hits * (1 + shock) && !t.get('steady')) v += 8 + threat(g, t) * 0.8;
      } else v += 3;
    }
    if (c.id === 'r_knife') v += 2;
  }
  const blk = cv(c, 'block');
  if (blk) {
    const b = g.calcBlock(blk);
    v += Math.min(b, Math.max(0, need)) * 1.15 + Math.max(0, b - Math.max(0, need)) * 0.1;
  }
  if (d.type === 'skill' && !blk) v += 7;
  if (d.type === 'status' || d.type === 'curse') v = 0;
  if (ec === 0) return v + 2;
  return v / ec;
}

async function playCombat(run, ids, kind, flags) {
  const g = new Combat(run, ids, { kind, flags });
  await g.start();
  let safety = 0;
  while (!g.over) {
    if (++safety > 2000) throw new Error('戰鬥卡住: ' + ids.join(','));
    if (g.turn > 60) { g.over = true; g.won = false; g.timeout = true; break; }
    // 藥水：危險時或首領/精英第一回合
    const lowHp = g.player.hp < g.player.maxHp * 0.4 && incoming(g) > g.player.block;
    if (lowHp || (kind !== 'normal' && g.turn === 1)) {
      const i = run.potions.findIndex((p) => p && POTIONS[p].use && (lowHp || p !== 'p_heal'));
      if (i >= 0) {
        const p = POTIONS[run.potions[i]];
        const t = g.living().reduce((a, b) => (b.hp > a.hp ? b : a), g.living()[0]);
        if (await g.usePotion(i, p.target === 'enemy' ? t : null)) continue;
      }
    }
    const need = incoming(g) - g.player.block;
    const playable = g.hand.filter((c) => g.canPlay(c));
    let best = null;
    let bv = 1.5;
    for (const c of playable) {
      const v = cardValue(g, c, need) + ai.next() * 0.5;
      if (v > bv) { bv = v; best = c; }
    }
    if (!best) { await g.endTurn(); continue; }
    const ok = await g.playCard(best, CARDS[best.id].target === 'enemy' ? pickTarget(g, best) : null);
    if (!ok) await g.endTurn();
  }
  return g;
}

// ---------- 構築 AI ----------
const RARITY_SCORE = { common: 10, uncommon: 18, rare: 26, special: 8, starter: 0 };
function cardPickScore(run, id) {
  const d = CARDS[id];
  let s = RARITY_SCORE[d.rarity] || 5;
  const attacks = run.deck.filter((c) => CARDS[c.id].type === 'attack' && !CARDS[c.id].basic).length;
  if (d.type === 'attack' && attacks < 4) s += 8;
  if (d.type === 'power') s += run.deck.filter((c) => CARDS[c.id].type === 'power').length < 3 ? 6 : -6;
  if (run.deck.some((c) => c.id === id)) s -= 5;
  return s + ai.next() * 6;
}
function pickCard(run, opts) {
  let best = null;
  let bs = run.deck.length > 22 ? 22 : 9;
  for (const o of opts) { const s = cardPickScore(run, o.id) + (o.up ? 4 : 0); if (s > bs) { bs = s; best = o; } }
  return best;
}
function nodeScore(run, type) {
  const hp = run.hp / run.maxHp;
  switch (type) {
    case 'rest': return hp < 0.55 ? 60 : 8;
    case 'elite': return hp > 0.75 && run.floor >= 3 ? 30 : hp > 0.6 ? 0 : -40;
    case 'shop': return run.gold >= 150 ? 35 : 2;
    case 'event': return 16;
    case 'monster': return run.floor < 6 ? 20 : 12;
    case 'treasure': return 40;
    default: return 0;
  }
}

function hooks() {
  return {
    pickDeck: async (opts) => {
      if (opts.filter === 'upgradable') return opts.cards.find((c) => !CARDS[c.id].basic) || opts.cards[0];
      return opts.cards.find((c) => CARDS[c.id].cls === 'curse') || opts.cards.find((c) => CARDS[c.id].basic === 'strike') || ai.pick(opts.cards);
    },
    chooseCard: async (list) => pickCard({ deck: [] }, list) || list[0],
  };
}

const enc = {};
function noteFight(key, hpLost, won, turns) {
  const e = enc[key] || (enc[key] = { n: 0, lost: 0, deaths: 0, turns: 0 });
  e.n++; e.lost += hpLost; e.turns += turns;
  if (!won) e.deaths++;
}

async function fight(run, meta, ids, kind, flags, opts = {}) {
  const before = run.hp;
  const g = await playCombat(run, ids, kind, flags);
  noteFight(`${run.act}:${kind}:${ids.join('+')}`, before - run.hp, g.won, g.turn);
  if (!g.won) return null;
  const { rewards } = onCombatWon(run, meta, g, kind, opts);
  for (const r of rewards) {
    if (r.type === 'cards') {
      const choices = [...r.cards, ...(r.soul ? [{ id: r.soul, up: false }] : [])];
      claimReward(run, meta, r, pickCard(run, choices));
    } else if (r.type === 'bossRelic') claimReward(run, meta, r, ai.pick(r.choices));
    else claimReward(run, meta, r);
  }
  return g;
}

async function doEvent(run, meta, stats) {
  const ctx = makeEventCtx(run, meta, hooks());
  const ev = pickEvent(ctx, getRng(run, 'event'));
  if (!ev) return 'none';
  run.eventsSeen.push(ev.id);
  stats.events[ev.id] = (stats.events[ev.id] || 0) + 1;
  let page = ev.start(ctx);
  for (let i = 0; i < 10 && page; i++) {
    const opts = page.options.filter((o) => !o.disabled);
    const o = ai.pick(opts);
    if (!o || !o.go) return 'done';
    const res = await o.go(ctx);
    if (res && res.fight) {
      const g = await fight(run, meta, res.fight, 'normal', res.opts.awake ? { awake: true } : {}, res.opts);
      return g ? 'done' : 'dead';
    }
    page = res;
  }
  return 'done';
}

async function simRun(hero, meta, stats) {
  setUnlockFilter(unlockFilterFor(meta));
  const run = newRun({ hero, fate: FATE, seed: 'S' + ai.int(1e9), level: meta.level });
  const b = BLESSINGS[ai.pick(rollBlessings(run))];
  if (b.apply) b.apply(run);
  else if (b.needsCard === 'remove' || b.needsCard === 'transform2') removeCard(run, run.deck.find((c) => CARDS[c.id].basic === 'strike').uid);
  else if (b.needsCard === 'upgrade') upgradeCard(run, run.deck.find((c) => !CARDS[c.id].basic).uid);
  let outcome = 'lose';
  let killer = null;
  for (let guard = 0; guard < 200; guard++) {
    const avail = availableNodes(run);
    if (!avail.length) throw new Error('沒有可走的節點');
    let pick = avail[0];
    let ps = -1e9;
    for (const id of avail) { const s = nodeScore(run, run.map.nodes[id].type) + ai.next() * 10; if (s > ps) { ps = s; pick = id; } }
    const node = enterNode(run, pick);
    stats.nodes[node.type] = (stats.nodes[node.type] || 0) + 1;
    if (['monster', 'elite', 'boss'].includes(node.type)) {
      const e = encounterFor(run, node);
      const g = await fight(run, meta, e.ids, e.kind);
      if (!g) { killer = `${run.act}:${e.ids.join('+')}`; break; }
      if (node.type === 'boss') {
        const nxt = afterBoss(run, meta);
        if (nxt === 'nextAct') goNextAct(run);
        else if (nxt === 'gate') { startAct(run, 4); run.hp = run.maxHp; }
        else { outcome = nxt; break; }
      }
    } else if (node.type === 'event') {
      if ((await doEvent(run, meta, stats)) === 'dead') { killer = 'event'; break; }
    } else if (node.type === 'rest') {
      const up = run.deck.filter((c) => canUpgrade(c));
      if ((run.hp < run.maxHp * 0.55 || !up.length) && restHealAmount(run) > 0) healRun(run, restHealAmount(run));
      else if (up.length) upgradeCard(run, (up.find((c) => !CARDS[c.id].basic) || up[0]).uid);
    } else if (node.type === 'shop') {
      const shop = genShop(run);
      const basics = run.deck.filter((c) => CARDS[c.id].basic === 'strike' || CARDS[c.id].cls === 'curse');
      if (basics.length && run.gold >= shop.removeCost) { removeCard(run, basics[0].uid); run.gold -= shop.removeCost; run.cardRemovals++; }
      for (const r of shop.relics) if (r.price <= run.gold) { run.gold -= r.price; addRelic(run, r.id); }
      const c = pickCard(run, shop.cards.filter((x) => x.price <= run.gold));
      if (c) { run.gold -= c.price; addCard(run, c.id); }
      for (const p of shop.potions) if (p.price <= run.gold && run.potions.includes(null)) { run.gold -= p.price; addPotion(run, p.id); }
    } else if (node.type === 'treasure') {
      const id = rollRelicTiered(run, [50, 35, 15]);
      if (id) addRelic(run, id);
    }
  }
  const score = runScore(run, outcome);
  finishRun(meta, run, outcome, score);
  return { outcome, act: run.act, floor: run.floor, killer, deck: run.deck.length };
}

const stats = { events: {}, nodes: {} };
const meta = defaultMeta();
meta.heroes = { knight: true, mage: true, rogue: true };
meta.level = 1;
const summary = {};
let errors = 0;
const heroes = ONLY === 'all' ? ['knight', 'mage', 'rogue'] : [ONLY];
for (const hero of heroes) {
  summary[hero] = { win: 0, true: 0, lose: 0, acts: [0, 0, 0, 0, 0], killers: {}, decks: 0 };
  for (let i = 0; i < N; i++) {
    try {
      const r = await simRun(hero, meta, stats);
      const s = summary[hero];
      s[r.outcome]++;
      s.acts[r.act]++;
      s.decks += r.deck;
      if (r.killer) s.killers[r.killer] = (s.killers[r.killer] || 0) + 1;
    } catch (e) {
      errors++;
      console.error(`[${hero}] 錯誤:`, e && e.stack ? e.stack.split('\n').slice(0, 8).join('\n') : e);
      if (errors > 5) process.exit(1);
    }
  }
}
for (const [h, s] of Object.entries(summary)) {
  const top = Object.entries(s.killers).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k}:${v}`).join(' ');
  console.log(`${h}: 勝 ${s.win} 真 ${s.true} 敗 ${s.lose} | 止步於幕 ${s.acts.slice(1).join('/')} | 平均牌組 ${(s.decks / N).toFixed(1)} | 死因 ${top}`);
}
if (process.env.ENC) {
  const rows = Object.entries(enc).sort((a, b) => a[0].localeCompare(b[0]));
  for (const [k, e] of rows) console.log(`${k.padEnd(34)} n=${String(e.n).padStart(4)} 平均失血 ${(e.lost / e.n).toFixed(1).padStart(5)} 死亡率 ${((e.deaths / e.n) * 100).toFixed(0).padStart(3)}% 回合 ${(e.turns / e.n).toFixed(1)}`);
}
console.log('節點', JSON.stringify(stats.nodes));
console.log('事件', Object.keys(stats.events).length, '種；meta 等級', meta.level, '書頁', meta.pages.join(','), '成就', Object.keys(meta.achievements).length, '；錯誤數', errors);
