// 冒險流程（畫面與模擬器共用）
import { CARDS, canUpgrade } from '../data/cards.js';
import { RELICS } from '../data/relics.js';
import { POTIONS, rollPotion } from '../data/potions.js';
import { ENEMIES } from '../data/enemies.js';
import {
  getRng, pickEncounter, genRewards, healRun, gainGold, addCard, addRelic, addPotion, rollRelic, rollRelicTiered,
  randomClassCardId, upgradeCard, removeCard, transformCard, startAct, afterBossHeal,
} from './run.js';
import { markSeen } from './meta.js';

export function enterNode(run, id) {
  const node = run.map.nodes[id];
  run.pos = id;
  run.visited.push(id);
  run.floor = node.f;
  run.stats.floors++;
  run.phase = 'node';
  run.node = { id, type: node.type };
  return node;
}

export function encounterFor(run, node) {
  if (node.type === 'monster') return { ids: pickEncounter(run, 'monster'), kind: 'normal' };
  if (node.type === 'elite') return { ids: pickEncounter(run, 'elite'), kind: 'elite' };
  if (node.type === 'boss') return { ids: pickEncounter(run, 'boss'), kind: 'boss' };
  return null;
}

export function findPage(meta, run, n) {
  if (meta.pages.includes(n)) return false;
  meta.pages.push(n);
  meta.pages.sort((a, b) => a - b);
  run.pagesFound.push(n);
  return true;
}

export const trueEndingOpen = (meta) => meta.pages.length >= 7;

export function mergeCombatStats(run, combat) {
  const s = run.stats;
  const c = combat.stats;
  s.kills += c.kills;
  s.cardsPlayed += c.cardsPlayed;
  s.breaks += c.breaks;
  s.reactions += c.reactions;
  s.dmgDealt += c.dmgDealt;
  s.maxHit = Math.max(s.maxHit, c.maxHit);
  s.maxCombo = Math.max(s.maxCombo, c.maxCombo);
  s.burnApplied = Math.max(s.burnApplied, c.burnApplied);
  s.bleedApplied = Math.max(s.bleedApplied, c.bleedApplied);
  s.maxEmber = Math.max(s.maxEmber, c.maxEmber);
  s.maxTurnReactions = Math.max(s.maxTurnReactions, c.maxTurnReactions);
  s.potionsUsed += c.potions;
}

// 戰鬥勝利：更新紀錄並產生獎勵
export function onCombatWon(run, meta, combat, kind, opts = {}) {
  mergeCombatStats(run, combat);
  for (const id of combat.killedIds) {
    meta.kills[id] = (meta.kills[id] || 0) + 1;
    markSeen(meta, 'enemies', id);
  }
  run.killedIds.push(...combat.killedIds);
  const notes = [];
  if (kind === 'elite') run.stats.elites++;
  if (kind === 'boss') {
    run.stats.bosses++;
    if (combat.stats.dmgTaken === 0) run.stats.noDamageBoss++;
    if (run.hp <= 5) run.stats.lowHpBoss = true;
    const key = 'act' + Math.min(3, run.act);
    if (run.act <= 3) meta.bossKills[key] = (meta.bossKills[key] || 0) + 1;
    const page = { 1: 2, 2: 4, 3: 6 }[run.act];
    if (page && findPage(meta, run, page)) notes.push({ type: 'page', id: page });
  }
  const rewards = kind === 'boss' && run.act >= 3 ? [] : genRewards(run, kind, combat);
  if (opts.bonusGold) {
    const g = rewards.find((r) => r.type === 'gold');
    if (g) g.amount += opts.bonusGold;
  }
  for (const r of rewards) {
    if (r.type === 'cards') { for (const c of r.cards) markSeen(meta, 'cards', c.id); if (r.soul) markSeen(meta, 'cards', r.soul); }
  }
  return { rewards, notes };
}

export function claimReward(run, meta, r, choice) {
  if (r.taken) return false;
  if (r.type === 'gold') { run.gold += r.amount; run.stats.goldEarned += r.amount; }
  else if (r.type === 'potion') { if (!addPotion(run, r.id)) return false; }
  else if (r.type === 'relic') { addRelic(run, r.id); markSeen(meta, 'relics', r.id); }
  else if (r.type === 'cards') {
    if (choice) {
      addCard(run, choice.id, choice.up);
      if (CARDS[choice.id].cls === 'soul') {
        meta.souls[choice.id] = true;
        run.soulsCaptured.push(choice.id);
      }
    }
  } else if (r.type === 'bossRelic') {
    if (!choice) return false;
    addRelic(run, choice);
    markSeen(meta, 'relics', choice);
  }
  r.taken = true;
  return true;
}

// 首領戰後下一步
export function afterBoss(run, meta) {
  if (run.act === 4) return 'true';
  if (run.act === 3) return trueEndingOpen(meta) ? 'gate' : 'win';
  return 'nextAct';
}
export function goNextAct(run) {
  startAct(run, run.act + 1);
  afterBossHeal(run);
  run.phase = 'map';
}

export function canUpgradeAny(run) { return run.deck.some((c) => canUpgrade(c)); }

export function deckFilter(kind) {
  if (kind === 'upgradable') return (c) => canUpgrade(c);
  if (kind === 'removable') return (c) => CARDS[c.id].cls !== 'curse' || true;
  return () => true;
}

// 事件情境
export function makeEventCtx(run, meta, hooks) {
  const rng = getRng(run, 'event');
  const ctx = {
    run, meta, rng, hero: run.hero,
    heal: (n) => healRun(run, n),
    damage: (n) => { run.hp = Math.max(1, run.hp - n); },
    gold: (n) => { if (n > 0) gainGold(run, n); else run.gold = Math.max(0, run.gold + n); },
    maxHp: (n) => { run.maxHp = Math.max(1, run.maxHp + n); if (n > 0) run.hp += n; run.hp = Math.min(run.hp, run.maxHp); },
    addCard: (id, up = false) => { addCard(run, id, up); markSeen(meta, 'cards', id); },
    addRelic: (id) => { addRelic(run, id); markSeen(meta, 'relics', id); },
    randomRelic: (rarity) => {
      const id = rarity === 'tiered' ? rollRelicTiered(run, undefined, rng) : rollRelic(run, rarity, rng);
      if (!id) return null;
      ctx.addRelic(id);
      return RELICS[id].name;
    },
    randomPotion: () => { const id = rollPotion(rng, run.hero); return addPotion(run, id) ? id : null; },
    randomCard: (rarities) => randomClassCardId(run, rng, rarities),
    randomNeutral: () => rng.pick(Object.values(CARDS).filter((d) => d.cls === 'neutral')).id,
    pickDeck: async (opts) => {
      const cards = run.deck.filter(deckFilter(opts.filter));
      if (!cards.length) return null;
      return hooks.pickDeck({ ...opts, cards });
    },
    chooseCard: async (list) => hooks.chooseCard(list),
    upgrade: (uid) => upgradeCard(run, uid),
    remove: (uid) => removeCard(run, uid),
    transform: (uid) => { const c = transformCard(run, uid); if (c) markSeen(meta, 'cards', c.id); return c; },
    upgradeRandom: (n, type) => {
      const pool = rng.shuffle(run.deck.filter((c) => canUpgrade(c) && (!type || CARDS[c.id].type === type)));
      const names = [];
      for (const c of pool.slice(0, n)) { c.up = true; names.push(CARDS[c.id].name); }
      return names;
    },
    fight: (ids, opts = {}) => ({ fight: ids, opts }),
    findPage: (n) => { const got = findPage(meta, run, n); if (got && hooks.onPage) hooks.onPage(n); return got; },
    hasPage: (n) => meta.pages.includes(n),
  };
  return ctx;
}

export { ENEMIES, POTIONS };
