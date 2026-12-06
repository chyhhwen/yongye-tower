// 模糊測試：每張卡、每件遺物、每瓶藥水、每種敵人都實際跑過戰鬥，抓出例外
import { CARDS } from '../js/data/cards.js';
import { RELICS } from '../js/data/relics.js';
import { POTIONS } from '../js/data/potions.js';
import { ENEMIES, ACTS } from '../js/data/enemies.js';
import { Combat } from '../js/game/combat.js';
import { newRun, addCard, addRelic } from '../js/game/run.js';
import { RNG } from '../js/engine/rng.js';

const rng = new RNG('fuzz-' + (process.env.SEED || 1));
const errors = [];
const HEROES = ['knight', 'mage', 'rogue'];

function encounterPool() {
  const out = [];
  for (const a of [1, 2, 3]) {
    const A = ACTS[a];
    out.push(...A.easy, ...A.hard, ...A.elites, ...A.bosses.map((b) => [b]));
  }
  out.push(['endlessnight']);
  return out;
}
const POOL = encounterPool();

async function randomFight(run, ids, label) {
  const g = new Combat(run, ids, { kind: ENEMIES[ids[0]].kind === 'boss' ? 'boss' : ENEMIES[ids[0]].kind === 'elite' ? 'elite' : 'normal' });
  try {
    await g.start();
    let guard = 0;
    while (!g.over && g.turn < 25 && guard++ < 600) {
      // 偶爾用藥水
      if (rng.chance(0.08)) {
        const i = run.potions.findIndex((p) => p);
        if (i >= 0) { await g.usePotion(i, g.randomEnemy()); continue; }
      }
      const pl = g.hand.filter((c) => g.canPlay(c));
      if (!pl.length || rng.chance(0.12)) { await g.endTurn(); continue; }
      const c = rng.pick(pl);
      await g.playCard(c, g.randomEnemy());
    }
    // 檢查狀態一致性
    for (const u of [g.player, ...g.enemies]) {
      if (Number.isNaN(u.hp) || Number.isNaN(u.block)) throw new Error(`NaN 數值於 ${u.name}`);
      for (const [k, v] of Object.entries(u.st)) if (Number.isNaN(v)) throw new Error(`NaN 狀態 ${k} 於 ${u.name}`);
    }
    if (Number.isNaN(g.energy)) throw new Error('NaN 能量');
    const all = [...g.hand, ...g.drawPile, ...g.discardPile, ...g.exhaustPile];
    const uids = new Set(all.map((c) => c.uid));
    if (uids.size !== all.length) throw new Error('卡牌重複出現在多個牌堆');
  } catch (e) {
    errors.push(`${label} vs ${ids.join('+')}: ${e.stack.split('\n').slice(0, 4).join(' | ')}`);
  }
  return g;
}

function baseRun(hero) {
  const run = newRun({ hero, fate: rng.int(11), seed: 'F' + rng.int(1e9) });
  run.hp = run.maxHp;
  return run;
}

// 卡牌
const cardIds = Object.keys(CARDS);
let n = 0;
for (const id of cardIds) {
  const d = CARDS[id];
  for (const up of [false, true]) {
    const hero = HEROES.includes(d.cls) ? d.cls : rng.pick(HEROES);
    const run = baseRun(hero);
    run.deck = run.deck.slice(0, 5);
    for (let i = 0; i < 6; i++) addCard(run, id, up);
    for (let i = 0; i < 2; i++) await randomFight(run, rng.pick(POOL), `卡 ${id}${up ? '+' : ''}`);
    n++;
  }
}
console.log(`卡牌 ${cardIds.length} 張 ×2 測完`);

// 遺物
for (const id of Object.keys(RELICS)) {
  const d = RELICS[id];
  const hero = d.cls || rng.pick(HEROES);
  const run = baseRun(hero);
  try { addRelic(run, id); } catch (e) { errors.push(`遺物拾取 ${id}: ${e.message}`); continue; }
  // 再加幾張隨機卡
  const pool = Object.values(CARDS).filter((c) => c.cls === hero && c.rarity !== 'starter');
  for (let i = 0; i < 5; i++) addCard(run, rng.pick(pool).id, rng.chance(0.3));
  for (let i = 0; i < 3; i++) await randomFight(run, rng.pick(POOL), `遺物 ${id}`);
}
console.log(`遺物 ${Object.keys(RELICS).length} 件測完`);

// 藥水
for (const id of Object.keys(POTIONS)) {
  const run = baseRun(rng.pick(HEROES));
  run.potions = [id, id, id];
  for (let i = 0; i < 3; i++) { run.potions = [id, id, id]; await randomFight(run, rng.pick(POOL), `藥水 ${id}`); }
}
console.log(`藥水 ${Object.keys(POTIONS).length} 種測完`);

// 敵人：每種遭遇多打幾次，牌組隨機
for (const ids of POOL) {
  for (let k = 0; k < 4; k++) {
    const hero = rng.pick(HEROES);
    const run = baseRun(hero);
    const pool = Object.values(CARDS).filter((c) => (c.cls === hero || c.cls === 'neutral' || c.cls === 'soul') && c.rarity !== 'starter');
    for (let i = 0; i < 10; i++) addCard(run, rng.pick(pool).id, rng.chance(0.4));
    const rel = Object.keys(RELICS).filter((r) => !RELICS[r].cls || RELICS[r].cls === hero);
    for (let i = 0; i < 4; i++) { try { addRelic(run, rng.pick(rel)); } catch (e) { errors.push(`遺物 ${e.message}`); } }
    await randomFight(run, ids, `遭遇(${hero})`);
  }
}
console.log(`遭遇 ${POOL.length} 組測完`);

const uniq = [...new Set(errors)];
console.log(`錯誤 ${uniq.length} 種`);
for (const e of uniq.slice(0, 40)) console.log(' - ' + e);
