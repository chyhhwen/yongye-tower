import { RNG } from '../engine/rng.js';
import { CARDS, classPool, canUpgrade } from '../data/cards.js';
import { RELICS, relicMod, hasRelic } from '../data/relics.js';
import { POTIONS, rollPotion } from '../data/potions.js';
import { HEROES } from '../data/heroes.js';
import { ACTS, ENEMIES } from '../data/enemies.js';
import { generateMap } from './map.js';

// ---------- 亂數 ----------
const rngCache = new WeakMap();
export function getRng(run, name) {
  let c = rngCache.get(run);
  if (!c) { c = {}; rngCache.set(run, c); }
  if (!c[name]) {
    const st = run.rngs && run.rngs[name];
    c[name] = st ? new RNG(st) : new RNG(`${run.seed}|${name}`);
  }
  return c[name];
}
export function syncRngs(run) {
  const c = rngCache.get(run);
  if (!c) return;
  run.rngs = run.rngs || {};
  for (const [k, r] of Object.entries(c)) run.rngs[k] = r.state();
}

// ---------- 解鎖 ----------
let unlockFilter = { cards: () => true, relics: () => true, potions: () => true };
export function setUnlockFilter(f) { unlockFilter = f; }

// ---------- 建立冒險 ----------
export function newRun({ hero, fate = 0, seed, level = 1, startGold = 0 }) {
  const h = HEROES[hero];
  const run = {
    v: 1, seed, hero, fate, level,
    hp: h.hp, maxHp: h.hp, gold: h.gold + startGold,
    deck: [], relics: [{ id: h.relic }], potions: [null, null, null],
    act: 1, floor: -1, map: null, pos: null, visited: [],
    uidSeq: 0, combatCount: 0,
    stats: { floors: 0, kills: 0, elites: 0, bosses: 0, goldEarned: 0, cardsPlayed: 0, maxHit: 0, breaks: 0, reactions: 0, dmgDealt: 0, maxCombo: 0, burnApplied: 0, bleedApplied: 0, maxEmber: 0, maxTurnReactions: 0, potionsUsed: 0, noDamageBoss: 0 },
    potionChance: 40, rareOffset: 0, cardRemovals: 0,
    eventsSeen: [], soulsCaptured: [], pagesFound: [], killedIds: [],
    phase: 'blessing', node: null, rewards: null,
    startedAt: Date.now(),
  };
  for (const id of h.deck) addCard(run, id);
  if (fate >= 9) addCard(run, 'c_dread');
  if (fate >= 4) run.hp = Math.floor(run.maxHp * 0.9);
  startAct(run, 1);
  return run;
}

export function startAct(run, act) {
  run.act = act;
  run.map = generateMap(run.seed, act, run.fate);
  run.pos = null;
  run.visited = [];
  run.floor = -1;
  const pool = ACTS[act].bosses;
  run.boss = pool[getRng(run, 'misc').int(pool.length)];
  run.fightsThisAct = 0;
}

// ---------- 牌組 ----------
export function addCard(run, id, up = false) {
  const c = { uid: 'c' + ++run.uidSeq, id, up: !!up };
  run.deck.push(c);
  return c;
}
export function removeCard(run, uid) {
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i >= 0) return run.deck.splice(i, 1)[0];
  return null;
}
export function upgradeCard(run, uid) {
  const c = run.deck.find((x) => x.uid === uid);
  if (c && canUpgrade(c)) { c.up = true; return true; }
  return false;
}
export function randomClassCardId(run, rng, rarities = ['common', 'uncommon', 'rare']) {
  const pool = [];
  for (const r of rarities) pool.push(...classPool(run.hero, r, unlockFilter.cards));
  return rng.pick(pool).id;
}
export function transformCard(run, uid) {
  const c = run.deck.find((x) => x.uid === uid);
  if (!c) return null;
  const rng = getRng(run, 'misc');
  let id = c.id;
  for (let i = 0; i < 10 && id === c.id; i++) id = randomClassCardId(run, rng);
  c.id = id;
  c.up = false;
  return c;
}
export function transformBasics(run) {
  for (const c of run.deck) if (CARDS[c.id].basic) transformCard(run, c.uid);
}
export const deckApi = { transformBasics };

// ---------- 生命／金幣 ----------
export function healRun(run, n) {
  n = Math.floor(n * (1 + relicMod(run, 'healMult')));
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  return run.hp - before;
}
export function gainGold(run, n, combat = false) {
  const mult = 1 + relicMod(run, 'goldMult');
  n = Math.floor(n * (combat ? mult : 1 + (hasRelic(run, 'idol') ? 0.25 : 0)));
  run.gold += n;
  run.stats.goldEarned += n;
  return n;
}
export function addRelic(run, id) {
  const d = RELICS[id];
  if (!d) return;
  if (d.replaces) run.relics = run.relics.filter((r) => r.id !== d.replaces);
  run.relics.push({ id });
  if (d.onPickup) d.onPickup(run, deckApi);
  if (id === 'backpack') run.potions.push(null, null);
}
export function addPotion(run, id) {
  const i = run.potions.indexOf(null);
  if (i < 0) return false;
  run.potions[i] = id;
  return true;
}

// ---------- 獎勵 ----------
function pickRarity(run, rng, kind) {
  if (kind === 'boss') return 'rare';
  const rare = (kind === 'elite' ? 10 : 3) + run.rareOffset;
  const unc = kind === 'elite' ? 40 : 37;
  const r = rng.int(100);
  if (r < rare) return 'rare';
  if (r < rare + unc) return 'uncommon';
  return 'common';
}

export function rollCardChoices(run, kind = 'normal', n) {
  const rng = getRng(run, 'card');
  n = n ?? Math.max(1, 3 + relicMod(run, 'cardChoices'));
  const out = [];
  let gotRare = false;
  for (let i = 0; i < n; i++) {
    const rarity = pickRarity(run, rng, kind);
    if (rarity === 'rare') gotRare = true;
    let pool = classPool(run.hero, rarity, unlockFilter.cards).filter((d) => !out.some((o) => o.id === d.id));
    if (!pool.length) pool = classPool(run.hero, 'common', unlockFilter.cards).filter((d) => !out.some((o) => o.id === d.id));
    const d = rng.pick(pool);
    const upChance = rarity === 'rare' ? 0 : run.act === 2 ? 0.2 : run.act >= 3 ? 0.4 : 0;
    out.push({ id: d.id, up: rng.chance(upChance) });
  }
  if (kind !== 'boss') run.rareOffset = gotRare ? 0 : Math.min(30, run.rareOffset + 1);
  return out;
}

export function rollRelic(run, rarity, rng = getRng(run, 'reward')) {
  const owned = new Set(run.relics.map((r) => r.id));
  const ok = (d) => !owned.has(d.id) && (!d.cls || d.cls === run.hero) && unlockFilter.relics(d) && !(d.replaces && !owned.has(d.replaces));
  let pool = Object.values(RELICS).filter((d) => d.rarity === rarity && ok(d));
  if (!pool.length) pool = Object.values(RELICS).filter((d) => ['common', 'uncommon', 'rare'].includes(d.rarity) && ok(d));
  if (!pool.length) return null;
  return rng.pick(pool).id;
}
export function rollRelicTiered(run, weights = [50, 33, 17], rng = getRng(run, 'reward')) {
  const rarity = rng.weighted([['common', weights[0]], ['uncommon', weights[1]], ['rare', weights[2]]]);
  return rollRelic(run, rarity, rng);
}
export function rollBossRelics(run) {
  const rng = getRng(run, 'reward');
  const out = [];
  for (let i = 0; i < 3; i++) {
    const owned = new Set([...run.relics.map((r) => r.id), ...out]);
    const pool = Object.values(RELICS).filter((d) => d.rarity === 'boss' && !owned.has(d.id) && (!d.cls || d.cls === run.hero) && !(d.replaces && !owned.has(d.replaces)) && unlockFilter.relics(d));
    if (!pool.length) break;
    out.push(rng.pick(pool).id);
  }
  return out;
}

export function genRewards(run, kind, combat) {
  const rng = getRng(run, 'reward');
  const rewards = [];
  let gold = kind === 'elite' ? rng.range(25, 35) : kind === 'boss' ? 45 + run.act * 25 + rng.range(-5, 5) : rng.range(10, 20);
  if (combat) for (const id of combat.killedIds) if (ENEMIES[id] && ENEMIES[id].gold) gold += ENEMIES[id].gold;
  gold = Math.floor(gold * (1 + relicMod(run, 'goldMult')));
  rewards.push({ type: 'gold', amount: gold });
  if (kind !== 'boss') {
    if (rng.int(100) < run.potionChance) {
      rewards.push({ type: 'potion', id: rollPotion(rng, run.hero) });
      run.potionChance -= 10;
    } else run.potionChance += 10;
  }
  if (kind === 'elite') { const r = rollRelicTiered(run); if (r) rewards.push({ type: 'relic', id: r }); }
  const cards = rollCardChoices(run, kind);
  const reward = { type: 'cards', cards };
  // 魂魄
  if (combat && kind !== 'boss') {
    const souls = [...new Set(combat.killedIds.map((id) => ENEMIES[id] && ENEMIES[id].soul).filter(Boolean))];
    const eliteSoul = kind === 'elite' ? combat.killedIds.map((id) => ENEMIES[id]).find((e) => e && e.kind === 'elite' && e.soul) : null;
    if (eliteSoul) reward.soul = eliteSoul.soul;
    else if (souls.length && rng.chance(0.35)) reward.soul = rng.pick(souls);
  }
  rewards.push(reward);
  if (kind === 'boss' && run.act < 3) rewards.push({ type: 'bossRelic', choices: rollBossRelics(run) });
  return rewards;
}

// ---------- 遭遇 ----------
export function pickEncounter(run, type) {
  const rng = getRng(run, 'misc');
  const act = ACTS[run.act];
  if (type === 'boss') return [run.boss];
  if (type === 'elite') {
    let pool = act.elites;
    if (run.lastElite != null && pool.length > 1) pool = pool.filter((_, i) => i !== run.lastElite);
    const pick = rng.pick(pool);
    run.lastElite = act.elites.indexOf(pick);
    return pick.slice();
  }
  const easy = run.fightsThisAct < (run.act === 1 ? 3 : 2);
  run.fightsThisAct++;
  let pool = easy ? act.easy : act.hard;
  const key = (e) => e.join(',');
  if (run.lastFight && pool.length > 1) pool = pool.filter((e) => key(e) !== run.lastFight);
  const pick = rng.pick(pool);
  run.lastFight = key(pick);
  return pick.slice();
}

// ---------- 商店 ----------
const price = (rng, a, b) => rng.range(a, b);
export function shopMult(run) {
  let m = 1 - relicMod(run, 'shopDiscount');
  if (run.fate >= 7) m *= 1.15;
  return m;
}
export function genShop(run) {
  const rng = getRng(run, 'shop');
  const m = shopMult(run);
  const cards = [];
  const used = new Set();
  for (let i = 0; i < 5; i++) {
    const r = rng.weighted([['common', 55], ['uncommon', 35], ['rare', 10]]);
    let pool = classPool(run.hero, r, unlockFilter.cards).filter((d) => !used.has(d.id));
    if (!pool.length) pool = classPool(run.hero, 'common', unlockFilter.cards).filter((d) => !used.has(d.id));
    const d = rng.pick(pool);
    used.add(d.id);
    const base = r === 'common' ? price(rng, 45, 55) : r === 'uncommon' ? price(rng, 68, 82) : price(rng, 135, 165);
    cards.push({ kind: 'card', id: d.id, up: false, price: Math.round(base * m) });
  }
  const sale = rng.int(5);
  cards[sale].price = Math.round(cards[sale].price / 2);
  cards[sale].sale = true;
  const neutral = Object.values(CARDS).filter((d) => d.cls === 'neutral' && unlockFilter.cards(d));
  rng.shuffle(neutral);
  for (const d of neutral.slice(0, 2)) cards.push({ kind: 'card', id: d.id, up: false, price: Math.round((d.rarity === 'rare' ? price(rng, 160, 180) : price(rng, 80, 95)) * m) });
  const relics = [];
  const r1 = rollRelicTiered(run, [50, 35, 15], rng);
  if (r1) relics.push(r1);
  const r2 = rollRelicTiered(run, [50, 35, 15], rng);
  if (r2 && r2 !== r1) relics.push(r2);
  const shopPool = Object.values(RELICS).filter((d) => d.rarity === 'shop' && !hasRelic(run, d.id) && !relics.includes(d.id));
  if (shopPool.length) relics.push(rng.pick(shopPool).id);
  const relicItems = relics.map((id) => {
    const rr = RELICS[id].rarity;
    const base = rr === 'common' ? price(rng, 140, 160) : rr === 'uncommon' ? price(rng, 230, 260) : rr === 'rare' ? price(rng, 280, 320) : price(rng, 150, 170);
    return { kind: 'relic', id, price: Math.round(base * m) };
  });
  const potions = [];
  for (let i = 0; i < 3; i++) {
    const id = rollPotion(rng, run.hero);
    const rr = POTIONS[id].rarity;
    const base = rr === 'common' ? price(rng, 48, 55) : rr === 'uncommon' ? price(rng, 70, 80) : price(rng, 95, 105);
    potions.push({ kind: 'potion', id, price: Math.round(base * m) });
  }
  return { cards, relics: relicItems, potions, removeCost: Math.round((75 + 25 * run.cardRemovals) * m), removed: false };
}

// ---------- 營火 ----------
export function restHealAmount(run) {
  if (relicMod(run, 'noRestHeal')) return 0;
  return Math.floor(run.maxHp * 0.3) + relicMod(run, 'restHeal');
}

// ---------- 首領後 ----------
export function afterBossHeal(run) {
  if (run.fate >= 5) run.hp += Math.floor((run.maxHp - run.hp) * 0.75);
  else run.hp = run.maxHp;
}

// ---------- 祝福 ----------
export const BLESSINGS = {
  maxhp: { text: '最大生命 +8', apply: (run) => { run.maxHp += 8; run.hp += 8; } },
  gold: { text: '獲得 100 金幣', apply: (run) => { run.gold += 100; } },
  rare: { text: '獲得 1 張隨機稀有卡', apply: (run) => { const rng = getRng(run, 'misc'); addCard(run, randomClassCardId(run, rng, ['rare'])); } },
  relic: { text: '獲得 1 件隨機普通遺物', apply: (run) => { const id = rollRelic(run, 'common', getRng(run, 'misc')); if (id) addRelic(run, id); } },
  remove: { text: '從牌組移除 1 張牌', needsCard: 'remove' },
  upgrade: { text: '升級 1 張牌', needsCard: 'upgrade' },
  potion: { text: '獲得 2 瓶隨機藥水', apply: (run) => { const rng = getRng(run, 'misc'); addPotion(run, rollPotion(rng, run.hero)); addPotion(run, rollPotion(rng, run.hero)); } },
  transform: { text: '變換 2 張牌', needsCard: 'transform2' },
  uncommon3: { text: '從 3 張罕見卡中選 1 張', needsCard: 'chooseUncommon' },
  gamble: { text: '失去 7 點最大生命，獲得 1 件隨機稀有遺物', apply: (run) => { run.maxHp -= 7; run.hp = Math.min(run.hp, run.maxHp); const id = rollRelic(run, 'rare', getRng(run, 'misc')); if (id) addRelic(run, id); } },
};
export function rollBlessings(run, n = 3) {
  const rng = getRng(run, 'misc');
  const keys = rng.shuffle(Object.keys(BLESSINGS).slice());
  return keys.slice(0, n);
}

// ---------- 分數 ----------
export function runScore(run, outcome) {
  const s = run.stats;
  let score = s.floors * 5 + s.kills * 2 + s.elites * 15 + s.bosses * 50;
  if (outcome === 'win') score += 200;
  if (outcome === 'true') score += 450;
  score = Math.round(score * (1 + (run.fate || 0) * 0.1));
  return score;
}
