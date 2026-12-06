import { STATUS } from './statuses.js';

// 卡牌資料庫
// play: async (g, c, t, x)  g=戰鬥, c=卡牌實例, t=目標, x=X 費用值
export const CARDS = {};

function add(d) {
  d.v = d.v || {};
  d.up = d.up || {};
  d.kw = d.kw || [];
  if (d.power) {
    STATUS[d.id] = {
      name: d.name, glyph: d.power.glyph || d.name[0], color: d.power.color || 'power', type: 'buff',
      desc: d.power.desc, hooks: d.power.hooks || {}, isPower: true,
    };
  }
  CARDS[d.id] = d;
}

export function cv(card, key) {
  const d = CARDS[card.id];
  let v = card.up && key in d.up ? d.up[key] : d.v[key];
  if (card.bonus && card.bonus[key]) v = (v || 0) + card.bonus[key];
  return v;
}
export const cardDef = (c) => CARDS[c.id];
export function baseCost(card) {
  const d = CARDS[card.id];
  return card.up && d.upCost !== undefined ? d.upCost : d.cost;
}
export function cardKw(card) {
  const d = CARDS[card.id];
  return card.up && d.upKw ? d.upKw : d.kw;
}
export const cardName = (card) => CARDS[card.id].name + (card.up ? '+' : '');
export const cardText = (card) => {
  const d = CARDS[card.id];
  return (card.up && d.upText) || d.text;
};
export const canUpgrade = (card) => !card.up && !CARDS[card.id].noUp;

const ELEMS = ['fire', 'ice', 'bolt'];

// ============ 騎士 蕾娜 ============
add({ id: 'k_strike', name: '斬擊', cls: 'knight', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'sword:grey',
  v: { dmg: 6 }, up: { dmg: 9 }, text: '造成 {dmg} 點傷害。', basic: 'strike',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'k_guard', name: '守衛', cls: 'knight', type: 'skill', rarity: 'starter', cost: 1, target: 'self', art: 'shield:grey',
  v: { block: 5 }, up: { block: 8 }, text: '獲得 {block} 點護甲。', basic: 'defend',
  play: async (g, c) => { await g.block(c); } });
add({ id: 'k_ashslash', name: '灰燼斬', cls: 'knight', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'sword:orange',
  v: { dmg: 8, shock: 1, per: 3 }, up: { dmg: 11, per: 4 },
  text: '造成 {dmg} 點傷害，*震擊* {shock}。消耗所有*餘燼*，每層傷害 +{per}。',
  extraDmg: (g, c) => g.player.get('ember') * cv(c, 'per'),
  play: async (g, c, t) => { const n = await g.spendEmber(); await g.hit(t, c, { bonus: n * cv(c, 'per') }); } });

add({ id: 'k_heavy', name: '重劈', cls: 'knight', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'axe:grey',
  v: { dmg: 9, shock: 1 }, up: { dmg: 12, shock: 2 }, text: '造成 {dmg} 點傷害。*震擊* {shock}。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'k_sweep', name: '橫掃', cls: 'knight', type: 'attack', rarity: 'common', cost: 1, target: 'all', art: 'claw:grey',
  v: { dmg: 7 }, up: { dmg: 10 }, text: '對所有敵人造成 {dmg} 點傷害。',
  play: async (g, c) => { await g.hitAll(c); } });
add({ id: 'k_bash', name: '盾擊', cls: 'knight', type: 'attack', rarity: 'common', cost: 1, upCost: 0, target: 'enemy', art: 'shield:brown',
  text: '造成等同你護甲值的傷害。',
  dyn: (g) => `（${g.player.block}）`,
  play: async (g, c, t) => { await g.attack(g.player, t, g.player.block, { card: c }); } });
add({ id: 'k_hearth', name: '守火', cls: 'knight', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'shield:orange',
  v: { block: 7, ember: 1 }, up: { block: 10, ember: 2 }, text: '獲得 {block} 點護甲與 {ember} 層*餘燼*。',
  play: async (g, c) => { await g.block(c); await g.gainEmber(cv(c, 'ember')); } });
add({ id: 'k_thrust', name: '炎刺', cls: 'knight', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'sword:red',
  v: { dmg: 6, burn: 3 }, up: { dmg: 8, burn: 4 }, text: '造成 {dmg} 點傷害，施加 {burn} 層*灼燒*。',
  play: async (g, c, t) => { await g.hit(t, c); await g.apply(t, 'burn', cv(c, 'burn')); } });
add({ id: 'k_twin', name: '雙斬', cls: 'knight', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'daggers:grey',
  v: { dmg: 5, hits: 2 }, up: { dmg: 7 }, text: '造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'k_charge', name: '衝鋒', cls: 'knight', type: 'attack', rarity: 'common', cost: 2, target: 'enemy', art: 'greatsword:grey',
  v: { dmg: 12, shock: 3 }, up: { dmg: 16, shock: 4 }, text: '造成 {dmg} 點傷害。*震擊* {shock}。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'k_stoke', name: '添柴', cls: 'knight', type: 'skill', rarity: 'common', cost: 0, target: 'self', art: 'flame:orange',
  v: { ember: 2 }, up: { ember: 3 }, text: '獲得 {ember} 層*餘燼*。',
  play: async (g, c) => { await g.gainEmber(cv(c, 'ember')); } });
add({ id: 'k_parry', name: '格擋反擊', cls: 'knight', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'shield:yellow',
  v: { block: 6, counter: 3 }, up: { block: 8, counter: 5 }, text: '獲得 {block} 點護甲。直到你的下回合，被攻擊時*反擊* {counter} 點傷害。',
  play: async (g, c) => { await g.block(c); await g.apply(g.player, 'counter', cv(c, 'counter')); } });
add({ id: 'k_horn', name: '號角', cls: 'knight', type: 'skill', rarity: 'common', cost: 0, target: 'self', art: 'horn:brown',
  v: { draw: 1 }, up: { draw: 2 }, text: '抽 {draw} 張牌。若你有 3 層以上*餘燼*，再抽 1 張。',
  play: async (g, c) => { const extra = g.player.get('ember') >= 3 ? 1 : 0; await g.draw(cv(c, 'draw') + extra); } });
add({ id: 'k_wall', name: '盾牆', cls: 'knight', type: 'skill', rarity: 'common', cost: 2, target: 'self', art: 'shield:blue',
  v: { block: 13, weak: 1 }, up: { block: 17, weak: 2 }, text: '獲得 {block} 點護甲，對所有敵人施加 {weak} 層*虛弱*。',
  play: async (g, c) => { await g.block(c); await g.applyAll('weak', cv(c, 'weak')); } });
add({ id: 'k_brand', name: '烙印', cls: 'knight', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', art: 'flame:red',
  v: { dmg: 3, burn: 2 }, up: { dmg: 4, burn: 3 }, text: '造成 {dmg} 點傷害，施加 {burn} 層*灼燒*。',
  play: async (g, c, t) => { await g.hit(t, c); await g.apply(t, 'burn', cv(c, 'burn')); } });

add({ id: 'k_wildfire', name: '燎原', cls: 'knight', type: 'attack', rarity: 'uncommon', cost: 2, target: 'all', art: 'flame:red',
  v: { dmg: 6, burn: 4 }, up: { dmg: 8, burn: 5 }, text: '對所有敵人造成 {dmg} 點傷害並施加 {burn} 層*灼燒*。',
  play: async (g, c) => { await g.hitAll(c); await g.applyAll('burn', cv(c, 'burn')); } });
add({ id: 'k_magma', name: '熔岩鎧甲', cls: 'knight', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'shield:red',
  v: { n: 2 }, up: { n: 3 }, text: '每當你被攻擊命中，對攻擊者施加 {n} 層*灼燒*。',
  power: { glyph: '熔', desc: (n) => `每當你被攻擊命中，對攻擊者施加 ${n} 層灼燒。`,
    hooks: { attackHit: async (g, u, n, ev) => { if (ev.target === u && ev.source && ev.source !== u && ev.source.alive) await g.apply(ev.source, 'burn', n, u); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });
add({ id: 'k_undying', name: '不滅之火', cls: 'knight', type: 'power', rarity: 'uncommon', cost: 1, upCost: 0, target: 'self', art: 'candle:orange',
  v: { n: 1 }, text: '回合開始時，獲得 1 層*餘燼*。',
  power: { glyph: '炬', desc: (n) => `回合開始時，獲得 ${n} 層餘燼。`,
    hooks: { turnStart: async (g, u, n, ev) => { if (ev.unit === u) await g.gainEmber(n); } } },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'k_breaker', name: '破陣斬', cls: 'knight', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'hammer:grey',
  v: { dmg: 10, shock: 4 }, up: { dmg: 14, shock: 5 }, text: '造成 {dmg} 點傷害。*震擊* {shock}。若使目標*破防*，獲得 2 點能量。',
  play: async (g, c, t) => { const r = await g.hit(t, c); if (r && r.broke) await g.gainEnergy(2); } });
add({ id: 'k_execute', name: '處決', cls: 'knight', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'axe:red',
  v: { dmg: 14 }, up: { dmg: 18 }, text: '造成 {dmg} 點傷害。對*暈眩*的敵人傷害翻倍。',
  targetMult: (g, t) => (t && t.get('stun') > 0 ? 2 : 1),
  play: async (g, c, t) => { await g.hit(t, c, { mult: t.get('stun') > 0 ? 2 : 1 }); } });
add({ id: 'k_detonate', name: '引爆', cls: 'knight', type: 'skill', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'spiral:orange',
  v: { mult: 2 }, up: { mult: 3 }, text: '造成等同目標*灼燒*層數 ×{mult} 的傷害。',
  play: async (g, c, t) => { await g.spellDamage(t, t.get('burn') * cv(c, 'mult'), { fx: 'fire' }); } });
add({ id: 'k_steadfast', name: '不動如山', cls: 'knight', type: 'power', rarity: 'uncommon', cost: 2, upCost: 1, target: 'self', art: 'shield:green',
  text: '回合開始時，你只會失去一半的護甲。',
  power: { glyph: '山', desc: () => '回合開始時，只失去一半的護甲。' },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'k_flameward', name: '炎之守護', cls: 'knight', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'shield:orange',
  v: { block: 8, per: 2 }, up: { block: 11, per: 3 }, text: '獲得 {block} 點護甲，每層*餘燼*額外 +{per}（不消耗）。',
  dyn: (g, c) => `（+${g.player.get('ember') * cv(c, 'per')}）`,
  play: async (g, c) => { await g.block(c, 'block', g.player.get('ember') * cv(c, 'per')); } });
add({ id: 'k_riposte', name: '反擊架式', cls: 'knight', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'sword:yellow', lock: 4,
  v: { n: 6 }, up: { n: 9 }, text: '每當你的護甲完全擋下一次攻擊，對攻擊者造成 {n} 點傷害。',
  power: { glyph: '架', desc: (n) => `每當護甲完全擋下一次攻擊，對攻擊者造成 ${n} 點傷害。`,
    hooks: { attackBlocked: async (g, u, n, ev) => { if (ev.target === u && ev.source && ev.source.alive) await g.spellDamage(ev.source, n, { fx: 'slash' }); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });
add({ id: 'k_flare', name: '炎爆', cls: 'knight', type: 'attack', rarity: 'uncommon', cost: 1, target: 'all', art: 'sun:orange',
  v: { per: 4 }, up: { per: 5 }, text: '消耗所有*餘燼*，對所有敵人造成每層 {per} 點傷害。',
  dyn: (g, c) => `（${g.player.get('ember') * cv(c, 'per')}）`,
  play: async (g, c) => { const n = await g.spendEmber(); if (n > 0) await g.hitAll(c, { base: n * cv(c, 'per'), fx: 'fire' }); } });
add({ id: 'k_temper', name: '淬火', cls: 'knight', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'hammer:orange', lock: 2,
  v: { bonus: 4 }, up: { bonus: 6 }, text: '本場戰鬥中，手中 1 張攻擊牌的傷害 +{bonus}。獲得 1 層*餘燼*。',
  play: async (g, c) => {
    const sel = await g.choose({ from: 'hand', count: 1, filter: (x) => CARDS[x.id].type === 'attack', prompt: '選擇一張攻擊牌淬火' });
    for (const s of sel) { s.bonus = s.bonus || {}; s.bonus.dmg = (s.bonus.dmg || 0) + cv(c, 'bonus'); }
    await g.gainEmber(1);
  } });
add({ id: 'k_clang', name: '劍盾交擊', cls: 'knight', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'sword:blue',
  v: { dmg: 7, block: 7 }, up: { dmg: 9, block: 9 }, text: '造成 {dmg} 點傷害，獲得 {block} 點護甲。',
  play: async (g, c, t) => { await g.hit(t, c); await g.block(c); } });
add({ id: 'k_burnblade', name: '燃刃', cls: 'knight', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'sword:orange',
  v: { dmg: 7 }, up: { dmg: 10 }, text: '造成 {dmg} 點傷害。若目標有*灼燒*，抽 1 張牌並獲得 1 層*餘燼*。',
  play: async (g, c, t) => { const had = t.get('burn') > 0; await g.hit(t, c); if (had) { await g.draw(1); await g.gainEmber(1); } } });

add({ id: 'k_sunblade', name: '太陽之劍', cls: 'knight', type: 'attack', rarity: 'rare', cost: 3, target: 'enemy', art: 'sun:yellow', kw: ['消耗'],
  v: { dmg: 28, shock: 5 }, up: { dmg: 38, shock: 6 }, text: '造成 {dmg} 點傷害。*震擊* {shock}。',
  flavor: '劍身裡封存著一縷陽光——那是永夜降臨前，最後的一抹晨曦。',
  play: async (g, c, t) => { await g.hit(t, c, { fx: 'sun' }); } });
add({ id: 'k_phoenix', name: '浴火', cls: 'knight', type: 'skill', rarity: 'rare', cost: 1, target: 'self', art: 'feather:orange', lock: 2,
  v: { lose: 5 }, up: { lose: 3 }, text: '失去 {lose} 點生命，獲得 2 點能量與 3 層*餘燼*。',
  play: async (g, c) => { await g.loseHp(g.player, cv(c, 'lose'), { kind: 'self' }); await g.gainEnergy(2); await g.gainEmber(3); } });
add({ id: 'k_oath', name: '永燃之誓', cls: 'knight', type: 'power', rarity: 'rare', cost: 3, upCost: 2, target: 'self', art: 'crown:orange', lock: 4,
  text: '敵人身上的*灼燒*不再減少。',
  power: { glyph: '誓', desc: () => '敵人身上的灼燒不再減少。' },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'k_unity', name: '攻守一體', cls: 'knight', type: 'power', rarity: 'rare', cost: 2, target: 'self', art: 'shield:red',
  v: { n: 3 }, up: { n: 4 }, text: '每當你打出攻擊牌，獲得 {n} 點護甲。',
  power: { glyph: '一', desc: (n) => `每當你打出攻擊牌，獲得 ${n} 點護甲。`,
    hooks: { cardPlayed: async (g, u, n, ev) => { if (CARDS[ev.card.id].type === 'attack') await g.gainBlock(u, n, { raw: true }); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });
add({ id: 'k_dawn', name: '破曉一擊', cls: 'knight', type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', art: 'sun:red', lock: 4,
  v: { dmg: 10, per: 5 }, up: { dmg: 14, per: 6 }, text: '消耗所有*餘燼*，造成 {dmg} 點傷害；每層 +{per} 傷害並*震擊* +1。',
  extraDmg: (g, c) => g.player.get('ember') * cv(c, 'per'),
  dyn: (g, c) => `（${g.player.get('ember')} 層）`,
  play: async (g, c, t) => { const n = await g.spendEmber(); await g.hit(t, c, { bonus: n * cv(c, 'per'), shock: n, fx: 'sun' }); } });
add({ id: 'k_bulwark', name: '堡壘', cls: 'knight', type: 'skill', rarity: 'rare', cost: 2, target: 'self', art: 'shield:yellow', kw: ['消耗'],
  v: { block: 30 }, up: { block: 40 }, text: '獲得 {block} 點護甲。',
  play: async (g, c) => { await g.block(c); } });
add({ id: 'k_inferno', name: '煉獄', cls: 'knight', type: 'power', rarity: 'rare', cost: 2, target: 'self', art: 'flame:purple', lock: 2,
  v: { n: 1 }, up: { n: 2 }, text: '每當你獲得*餘燼*，對所有敵人施加 {n} 層*灼燒*。',
  power: { glyph: '獄', desc: (n) => `每當你獲得餘燼，對所有敵人施加 ${n} 層灼燒。`,
    hooks: { emberGained: async (g, u, n) => { await g.applyAll('burn', n); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });

// ============ 法師 米洛 ============
add({ id: 'm_spark', name: '火花', cls: 'mage', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', elem: 'fire', art: 'flame:orange',
  v: { dmg: 5 }, up: { dmg: 8 }, text: '造成 {dmg} 點傷害。', basic: 'strike',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'm_frost', name: '霜針', cls: 'mage', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', elem: 'ice', art: 'snow:blue',
  v: { dmg: 5 }, up: { dmg: 8 }, text: '造成 {dmg} 點傷害。', basic: 'strike',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'm_zap', name: '雷擊', cls: 'mage', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', elem: 'bolt', art: 'bolt:yellow',
  v: { dmg: 5 }, up: { dmg: 8 }, text: '造成 {dmg} 點傷害。', basic: 'strike',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'm_starshield', name: '星盾', cls: 'mage', type: 'skill', rarity: 'starter', cost: 1, target: 'self', art: 'star:blue',
  v: { block: 5 }, up: { block: 8 }, text: '獲得 {block} 點護甲。', basic: 'defend',
  play: async (g, c) => { await g.block(c); } });
add({ id: 'm_triorb', name: '三相法球', cls: 'mage', type: 'attack', rarity: 'starter', cost: 2, target: 'enemy', art: 'orb:purple',
  v: { dmg: 3, hits: 3 }, up: { dmg: 5 }, text: '造成 {dmg} 點傷害 3 次，依序附加*火*、*冰*、*雷*印。',
  play: async (g, c, t) => { await g.hit(t, c, { elems: ELEMS }); } });

add({ id: 'm_fireball', name: '火球術', cls: 'mage', type: 'attack', rarity: 'common', cost: 2, target: 'enemy', elem: 'fire', art: 'orb:orange',
  v: { dmg: 12, splash: 4 }, up: { dmg: 16, splash: 6 }, text: '造成 {dmg} 點傷害，並對其他敵人造成 {splash} 點傷害。',
  play: async (g, c, t) => {
    await g.hit(t, c, { fx: 'fire' });
    for (const e of g.living()) if (e !== t) await g.attack(g.player, e, cv(c, 'splash'), { card: c, noLunge: true, fx: 'fire', noPoise: true });
  } });
add({ id: 'm_icewall', name: '冰牆', cls: 'mage', type: 'skill', rarity: 'common', cost: 1, target: 'self', elem: 'ice', art: 'snow:cyan',
  v: { block: 8 }, up: { block: 11 }, text: '獲得 {block} 點護甲，對隨機敵人附加*冰印*。',
  play: async (g, c) => { await g.block(c); const e = g.randomEnemy(); if (e) await g.mark(e, 'ice'); } });
add({ id: 'm_chain', name: '連鎖閃電', cls: 'mage', type: 'attack', rarity: 'common', cost: 1, target: 'random', elem: 'bolt', art: 'bolt:blue',
  v: { dmg: 3, hits: 3 }, up: { dmg: 4 }, text: '對隨機敵人造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c) => { await g.hitRandom(c); } });
add({ id: 'm_nova', name: '霜凍新星', cls: 'mage', type: 'attack', rarity: 'common', cost: 1, target: 'all', elem: 'ice', art: 'snow:white',
  v: { dmg: 4 }, up: { dmg: 7 }, text: '對所有敵人造成 {dmg} 點傷害。',
  play: async (g, c) => { await g.hitAll(c); } });
add({ id: 'm_tome', name: '翻閱魔導書', cls: 'mage', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'book:blue',
  v: { draw: 3 }, up: { draw: 4 }, text: '抽 {draw} 張牌，然後捨棄 1 張手牌。',
  play: async (g, c) => {
    await g.draw(cv(c, 'draw'));
    const sel = await g.choose({ from: 'hand', count: 1, min: 1, prompt: '選擇 1 張牌捨棄' });
    for (const s of sel) await g.discard(s);
  } });
add({ id: 'm_ward', name: '奧術屏障', cls: 'mage', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'gem:blue',
  v: { block: 8, extra: 4 }, up: { block: 11, extra: 5 }, text: '獲得 {block} 點護甲。若本回合已觸發*元素反應*，再獲得 {extra} 點。',
  play: async (g, c) => { await g.block(c, 'block', g.reactionsThisTurn > 0 ? cv(c, 'extra') : 0); } });
add({ id: 'm_touch', name: '火焰之觸', cls: 'mage', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', elem: 'fire', art: 'flame:red',
  v: { dmg: 3 }, up: { dmg: 5 }, text: '造成 {dmg} 點傷害。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'm_icicle', name: '冰錐', cls: 'mage', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', elem: 'ice', art: 'gem:cyan',
  v: { dmg: 8, shock: 1 }, up: { dmg: 11 }, text: '造成 {dmg} 點傷害。*震擊* {shock}。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'm_static', name: '靜電場', cls: 'mage', type: 'skill', rarity: 'common', cost: 1, upCost: 0, target: 'all', elem: 'bolt', art: 'bolt:purple',
  text: '對所有敵人附加*雷印*，抽 1 張牌。',
  play: async (g, c) => { for (const e of g.living()) await g.mark(e, 'bolt'); await g.draw(1); } });
add({ id: 'm_ray', name: '灼熱射線', cls: 'mage', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', elem: 'fire', art: 'flame:yellow',
  v: { dmg: 4, hits: 2 }, up: { dmg: 6 }, text: '造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'm_arc', name: '電弧', cls: 'mage', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', elem: 'bolt', art: 'bolt:white',
  v: { dmg: 3 }, up: { dmg: 5 }, text: '造成 {dmg} 點傷害。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'm_crystal', name: '冰晶', cls: 'mage', type: 'skill', rarity: 'common', cost: 0, target: 'enemy', elem: 'ice', art: 'gem:blue',
  v: { block: 3 }, up: { block: 5 }, text: '獲得 {block} 點護甲，對一名敵人附加*冰印*。',
  play: async (g, c, t) => { await g.block(c); await g.mark(t, 'ice'); } });
add({ id: 'm_focus', name: '專注', cls: 'mage', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'eye:blue',
  v: { n: 1 }, up: { n: 2 }, text: '獲得 {n} 層*魔力*，抽 1 張牌。',
  play: async (g, c) => { await g.apply(g.player, 'arcana', cv(c, 'n')); await g.draw(1); } });

add({ id: 'm_meteor', name: '隕石術', cls: 'mage', type: 'attack', rarity: 'uncommon', cost: 3, target: 'enemy', elem: 'fire', art: 'orb:red',
  v: { dmg: 26, shock: 3 }, up: { dmg: 34 }, text: '造成 {dmg} 點傷害。*震擊* {shock}。',
  play: async (g, c, t) => { await g.hit(t, c, { fx: 'fire' }); } });
add({ id: 'm_blizzard', name: '暴風雪', cls: 'mage', type: 'attack', rarity: 'uncommon', cost: 2, target: 'all', elem: 'ice', art: 'cloud:blue',
  v: { dmg: 7, weak: 1 }, up: { dmg: 10, weak: 2 }, text: '對所有敵人造成 {dmg} 點傷害並施加 {weak} 層*虛弱*。',
  play: async (g, c) => { await g.hitAll(c); await g.applyAll('weak', cv(c, 'weak')); } });
add({ id: 'm_storm', name: '雷暴', cls: 'mage', type: 'attack', rarity: 'uncommon', cost: 2, target: 'random', elem: 'bolt', art: 'cloud:purple',
  v: { dmg: 4, hits: 5 }, up: { dmg: 5 }, text: '對隨機敵人造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c) => { await g.hitRandom(c); } });
add({ id: 'm_master', name: '元素掌控', cls: 'mage', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'star:yellow',
  v: { n: 2 }, up: { n: 3 }, text: '獲得 {n} 層*魔力*。',
  play: async (g, c) => { await g.apply(g.player, 'arcana', cv(c, 'n')); } });
add({ id: 'm_torrent', name: '奧術迴流', cls: 'mage', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'spiral:blue',
  v: { n: 4 }, up: { n: 6 }, text: '每當你觸發*元素反應*，獲得 {n} 點護甲。',
  power: { glyph: '流', desc: (n) => `每當你觸發元素反應，獲得 ${n} 點護甲。`,
    hooks: { reaction: async (g, u, n) => { await g.gainBlock(u, n, { raw: true }); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });
add({ id: 'm_frostarmor', name: '寒霜護甲', cls: 'mage', type: 'power', rarity: 'uncommon', cost: 1, upCost: 0, target: 'self', art: 'cape:blue',
  text: '每當你被攻擊命中，對攻擊者附加*冰印*。',
  power: { glyph: '霜', desc: () => '每當你被攻擊命中，對攻擊者附加冰印。',
    hooks: { attackHit: async (g, u, n, ev) => { if (ev.target === u && ev.source && ev.source !== u && ev.source.alive) await g.mark(ev.source, 'ice'); } } },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'm_wrath', name: '雷霆之怒', cls: 'mage', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', elem: 'bolt', art: 'bolt:red',
  v: { dmg: 14 }, up: { dmg: 18 }, text: '造成 {dmg} 點傷害。若觸發*元素反應*，返還 2 點能量。',
  play: async (g, c, t) => { const r = await g.hit(t, c); if (r && r.reactions > 0) await g.gainEnergy(2); } });
add({ id: 'm_lava', name: '熔岩爆破', cls: 'mage', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', elem: 'fire', art: 'flame:red',
  v: { dmg: 7 }, up: { dmg: 10 }, text: '造成 {dmg} 點傷害。若目標帶有*冰印*，傷害翻倍。',
  targetMult: (g, t) => (t && t.mark === 'ice' ? 2 : 1),
  play: async (g, c, t) => { await g.hit(t, c, { mult: t.mark === 'ice' ? 2 : 1 }); } });
add({ id: 'm_manashield', name: '魔力護盾', cls: 'mage', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'shield:purple',
  v: { per: 3 }, up: { per: 4 }, text: '每有 1 張其他手牌，獲得 {per} 點護甲。',
  dyn: (g, c) => `（${Math.max(0, g.hand.length - 1) * cv(c, 'per')}）`,
  play: async (g, c) => { await g.block(c, null, g.hand.length * cv(c, 'per')); } });
add({ id: 'm_trinity', name: '三重詠唱', cls: 'mage', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'enemy', art: 'orb:yellow',
  text: '對一名敵人依序附加*火*、*冰*、*雷*印。',
  play: async (g, c, t) => { for (const el of ELEMS) await g.mark(t, el); } });
add({ id: 'm_recall', name: '回想', cls: 'mage', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'self', art: 'hourglass:blue',
  text: '將棄牌堆中的 1 張牌放回手牌。',
  play: async (g, c) => {
    const sel = await g.choose({ from: 'discard', count: 1, prompt: '選擇 1 張牌放回手牌' });
    for (const s of sel) await g.moveToHand(s);
  } });
add({ id: 'm_conduct', name: '傳導', cls: 'mage', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', elem: 'bolt', art: 'bolt:green', lock: 2,
  v: { dmg: 6 }, up: { dmg: 9 }, text: '造成 {dmg} 點傷害。若觸發*元素反應*，抽 2 張牌。',
  play: async (g, c, t) => { const r = await g.hit(t, c); if (r && r.reactions > 0) await g.draw(2); } });
add({ id: 'm_attune', name: '元素共鳴', cls: 'mage', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'ring:blue',
  v: { n: 5 }, up: { n: 8 }, text: '抽 1 張牌。本回合*元素反應*的傷害 +{n}。',
  play: async (g, c) => { await g.draw(1); await g.apply(g.player, 'reactBonus', cv(c, 'n')); } });

add({ id: 'm_elestorm', name: '元素風暴', cls: 'mage', type: 'attack', rarity: 'rare', cost: 3, target: 'all', art: 'spiral:purple',
  v: { dmg: 6 }, up: { dmg: 8 }, text: '對所有敵人造成 {dmg} 點傷害 3 次，元素依序為*火*、*冰*、*雷*。',
  play: async (g, c) => { for (const el of ELEMS) { if (g.over) break; await g.hitAll(c, { elem: el }); } } });
add({ id: 'm_archmage', name: '大法師', cls: 'mage', type: 'power', rarity: 'rare', cost: 3, upCost: 2, target: 'self', art: 'book:purple', lock: 4,
  text: '回合開始時，將 1 張隨機的 0 費元素牌加入手牌。',
  power: { glyph: '賢', desc: (n) => `回合開始時，將 ${n} 張隨機的 0 費元素牌加入手牌。`,
    hooks: { turnStart: async (g, u, n, ev) => { if (ev.unit !== u) return; for (let i = 0; i < n; i++) await g.addCards(g.rng.pick(['m_touch', 'm_arc', 'm_crystal']), 1, 'hand'); } } },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'm_gate', name: '星界之門', cls: 'mage', type: 'skill', rarity: 'rare', cost: 0, target: 'self', art: 'moon:purple', kw: ['消耗'],
  v: { n: 2 }, up: { n: 3 }, text: '獲得 {n} 點能量。',
  play: async (g, c) => { await g.gainEnergy(cv(c, 'n')); } });
add({ id: 'm_zero', name: '絕對零度', cls: 'mage', type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', elem: 'ice', art: 'snow:purple', kw: ['消耗'],
  v: { dmg: 10 }, up: { dmg: 14 }, text: '造成 {dmg} 點傷害，使目標直接*破防*。',
  play: async (g, c, t) => { await g.hit(t, c); if (t.alive) await g.forceBreak(t); } });
add({ id: 'm_eternal', name: '永恆元素', cls: 'mage', type: 'power', rarity: 'rare', cost: 3, upCost: 2, target: 'self', art: 'ring:purple', lock: 2,
  text: '觸發*元素反應*後，目標保留新附加的元素印記。',
  power: { glyph: '恆', desc: () => '觸發元素反應後，目標保留新附加的元素印記。' },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'm_echo', name: '回響', cls: 'mage', type: 'skill', rarity: 'rare', cost: 1, upCost: 0, target: 'self', art: 'bell:blue', lock: 2,
  text: '本回合打出的下一張牌會打出兩次。',
  play: async (g, c) => { await g.apply(g.player, 'echo', 1); } });
add({ id: 'm_starfall', name: '星落', cls: 'mage', type: 'attack', rarity: 'rare', cost: 'X', target: 'enemy', art: 'star:purple', lock: 4,
  v: { dmg: 7 }, up: { dmg: 9 }, text: '造成 {dmg} 點傷害 X 次，每次附加隨機元素印記。',
  play: async (g, c, t, x) => {
    if (x <= 0) return;
    const elems = []; for (let i = 0; i < x; i++) elems.push(g.rng.pick(ELEMS));
    await g.hit(t, c, { hits: x, elems });
  } });

// ============ 盜賊 綺拉 ============
add({ id: 'r_stab', name: '刺擊', cls: 'rogue', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'dagger:grey',
  v: { dmg: 6 }, up: { dmg: 9 }, text: '造成 {dmg} 點傷害。', basic: 'strike',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'r_evade', name: '閃身', cls: 'rogue', type: 'skill', rarity: 'starter', cost: 1, target: 'self', art: 'cape:green',
  v: { block: 5 }, up: { block: 8 }, text: '獲得 {block} 點護甲。', basic: 'defend',
  play: async (g, c) => { await g.block(c); } });
add({ id: 'r_rend', name: '割裂', cls: 'rogue', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'claw:red',
  v: { dmg: 4, bleed: 4 }, up: { dmg: 6, bleed: 5 }, text: '造成 {dmg} 點傷害，施加 {bleed} 層*出血*。',
  play: async (g, c, t) => { await g.hit(t, c); await g.apply(t, 'bleed', cv(c, 'bleed')); } });
add({ id: 'r_knife', name: '飛刀', cls: 'rogue', type: 'attack', rarity: 'special', cost: 0, target: 'enemy', art: 'knife:grey', kw: ['消耗'],
  v: { dmg: 3 }, up: { dmg: 5 }, text: '造成 {dmg} 點傷害。', token: true,
  extraDmg: (g) => g.player.get('knifeBonus'),
  play: async (g, c, t) => { await g.hit(t, c, { bonus: g.player.get('knifeBonus'), fx: 'knife' }); } });

add({ id: 'r_first', name: '先手刺', cls: 'rogue', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', art: 'dagger:yellow',
  v: { dmg: 5 }, up: { dmg: 7 }, text: '造成 {dmg} 點傷害。若這是本回合打出的第一張牌，傷害翻倍。',
  targetMult: (g) => (g.combo === 0 ? 2 : 1),
  play: async (g, c, t) => { await g.hit(t, c, { mult: g.combo === 1 ? 2 : 1 }); } });
add({ id: 'r_twin', name: '雙刃', cls: 'rogue', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'daggers:green',
  v: { dmg: 4, hits: 2 }, up: { dmg: 6 }, text: '造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'r_lacerate', name: '撕裂', cls: 'rogue', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'claw:red',
  v: { dmg: 5, bleed: 3 }, up: { dmg: 7, bleed: 4 }, text: '造成 {dmg} 點傷害，施加 {bleed} 層*出血*。',
  play: async (g, c, t) => { await g.hit(t, c); await g.apply(t, 'bleed', cv(c, 'bleed')); } });
add({ id: 'r_hidden', name: '暗器', cls: 'rogue', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'knife:purple',
  v: { n: 2 }, up: { n: 3 }, text: '將 {n} 張*飛刀*加入手牌，抽 1 張牌。',
  play: async (g, c) => { await g.addCards('r_knife', cv(c, 'n'), 'hand'); await g.draw(1); } });
add({ id: 'r_prepare', name: '準備', cls: 'rogue', type: 'skill', rarity: 'common', cost: 0, target: 'self', art: 'bag:brown',
  v: { draw: 1 }, up: { draw: 2 }, text: '抽 {draw} 張牌，將 1 張*飛刀*加入手牌。',
  play: async (g, c) => { await g.draw(cv(c, 'draw')); await g.addCards('r_knife', 1, 'hand'); } });
add({ id: 'r_rain', name: '刀雨', cls: 'rogue', type: 'attack', rarity: 'common', cost: 1, target: 'random', art: 'knife:blue',
  v: { dmg: 3, hits: 4 }, up: { dmg: 4 }, text: '對隨機敵人造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c) => { await g.hitRandom(c, { fx: 'knife' }); } });
add({ id: 'r_pierce', name: '穿心', cls: 'rogue', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'dagger:red',
  v: { dmg: 8 }, up: { dmg: 11 }, text: '造成 {dmg} 點傷害，無視護甲。',
  play: async (g, c, t) => { await g.hit(t, c, { pierce: true }); } });
add({ id: 'r_footwork', name: '步法', cls: 'rogue', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'wing:green',
  v: { block: 6 }, up: { block: 8 }, text: '獲得 {block} 點護甲，抽 1 張牌。',
  play: async (g, c) => { await g.block(c); await g.draw(1); } });
add({ id: 'r_throat', name: '割喉', cls: 'rogue', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'dagger:purple',
  v: { dmg: 7 }, up: { dmg: 10 }, text: '造成 {dmg} 點傷害。*連擊* ≥ 3 時，施加 2 層*虛弱*。',
  play: async (g, c, t) => { await g.hit(t, c); if (g.combo >= 3 && t.alive) await g.apply(t, 'weak', 2); } });
add({ id: 'r_nimble', name: '輕身', cls: 'rogue', type: 'skill', rarity: 'common', cost: 0, target: 'self', art: 'feather:green',
  v: { block: 3, big: 7 }, up: { block: 4, big: 9 }, text: '獲得 {block} 點護甲；*連擊* ≥ 2 時改為 {big} 點。',
  play: async (g, c) => { await g.block(c, g.combo >= 2 ? 'big' : 'block'); } });
add({ id: 'r_flurry', name: '連環踢', cls: 'rogue', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'fist:green',
  v: { dmg: 2, hits: 4 }, up: { dmg: 3 }, text: '造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'r_smoke', name: '煙霧彈', cls: 'rogue', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'cloud:grey',
  v: { block: 3 }, up: { block: 6 }, text: '獲得 1 層*閃避*與 {block} 點護甲。',
  play: async (g, c) => { await g.apply(g.player, 'dodge', 1); await g.block(c); } });

add({ id: 'r_finale', name: '影之終結', cls: 'rogue', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'moon:purple',
  v: { dmg: 3 }, up: { dmg: 4 }, text: '造成 {dmg} 點傷害 X 次。X 為本回合的*連擊*數。',
  dyn: (g) => `（${g.combo + 1} 次）`,
  play: async (g, c, t) => { await g.hit(t, c, { hits: g.combo }); } });
add({ id: 'r_feast', name: '血之饗宴', cls: 'rogue', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'enemy', art: 'drop:red', lock: 4,
  text: '使目標的*出血*層數翻倍。',
  play: async (g, c, t) => { const n = t.get('bleed'); if (n > 0) await g.apply(t, 'bleed', n); } });
add({ id: 'r_mark', name: '死亡印記', cls: 'rogue', type: 'skill', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'skull:red',
  v: { exposed: 2, bleed: 3 }, up: { exposed: 3, bleed: 5 }, text: '施加 {exposed} 層*破綻*與 {bleed} 層*出血*。',
  play: async (g, c, t) => { await g.apply(t, 'exposed', cv(c, 'exposed')); await g.apply(t, 'bleed', cv(c, 'bleed')); } });
add({ id: 'r_bladestorm', name: '刃之風暴', cls: 'rogue', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'spiral:grey',
  v: { n: 3 }, up: { n: 4 }, text: '每當你打出 0 費牌，對隨機敵人造成 {n} 點傷害。',
  power: { glyph: '嵐', desc: (n) => `每當你打出 0 費牌，對隨機敵人造成 ${n} 點傷害。`,
    hooks: { cardPlayed: async (g, u, n, ev) => { if (ev.paid === 0) { const e = g.randomEnemy(); if (e) await g.attack(u, e, n, { fixed: true, noLunge: true, fx: 'knife' }); } } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });
add({ id: 'r_rhythm', name: '致命節奏', cls: 'rogue', type: 'power', rarity: 'uncommon', cost: 1, upCost: 0, target: 'self', art: 'drum:purple',
  text: '每回合打出第 5 張牌時，獲得 1 點能量並抽 1 張牌。',
  power: { glyph: '律', desc: (n) => `每回合打出第 5 張牌時，獲得 ${n} 點能量並抽 ${n} 張牌。`,
    hooks: { cardPlayed: async (g, u, n) => { if (g.combo === 5) { await g.gainEnergy(n); await g.draw(n); } } } },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'r_serrated', name: '鋸齒刃', cls: 'rogue', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'knife:red',
  v: { n: 1 }, up: { n: 2 }, text: '你的*飛刀*命中時，額外施加 {n} 層*出血*。',
  power: { glyph: '鋸', desc: (n) => `飛刀命中時額外施加 ${n} 層出血。`,
    hooks: { attackHit: async (g, u, n, ev) => { if (ev.source === u && ev.card && ev.card.id === 'r_knife' && ev.target.alive) await g.apply(ev.target, 'bleed', n); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });
add({ id: 'r_clone', name: '影分身', cls: 'rogue', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'self', art: 'mask:purple', lock: 2,
  text: '本回合打出的下一張攻擊牌會額外打出一次。',
  play: async (g, c) => { await g.apply(g.player, 'cloneAtk', 1); } });
add({ id: 'r_pickpocket', name: '順手牽羊', cls: 'rogue', type: 'attack', rarity: 'uncommon', cost: 0, target: 'enemy', art: 'coin:yellow', kw: ['消耗'],
  v: { dmg: 4, gold: 15 }, up: { dmg: 6, gold: 25 }, text: '造成 {dmg} 點傷害。若擊殺目標，獲得 {gold} 金幣。',
  play: async (g, c, t) => { const r = await g.hit(t, c); if (r && r.killed) await g.gainGold(cv(c, 'gold')); } });
add({ id: 'r_sharpen', name: '磨利', cls: 'rogue', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'gem:grey',
  v: { n: 2 }, up: { n: 3 }, text: '本場戰鬥中，你的*飛刀*傷害 +{n}。',
  play: async (g, c) => { await g.apply(g.player, 'knifeBonus', cv(c, 'n')); } });
add({ id: 'r_vanish', name: '消失', cls: 'rogue', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'cloud:purple', kw: ['消耗'],
  v: { n: 2 }, up: { n: 3 }, text: '獲得 {n} 層*閃避*。',
  play: async (g, c) => { await g.apply(g.player, 'dodge', cv(c, 'n')); } });
add({ id: 'r_bloodlet', name: '放血', cls: 'rogue', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'drop:red',
  v: { dmg: 6, hits: 2, bleed: 2 }, up: { dmg: 8, bleed: 3 }, text: '造成 {dmg} 點傷害 {hits} 次，每次命中施加 {bleed} 層*出血*。',
  play: async (g, c, t) => { await g.hit(t, c, { onHit: async (tt) => { if (tt.alive) await g.apply(tt, 'bleed', cv(c, 'bleed')); } }); } });
add({ id: 'r_shadowstep', name: '影步', cls: 'rogue', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'wing:purple',
  v: { n: 4 }, up: { n: 6 }, text: '每回合打出第 3 張牌時，獲得 {n} 點護甲。',
  power: { glyph: '步', desc: (n) => `每回合打出第 3 張牌時，獲得 ${n} 點護甲。`,
    hooks: { cardPlayed: async (g, u, n) => { if (g.combo === 3) await g.gainBlock(u, n, { raw: true }); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });

add({ id: 'r_deathdance', name: '死亡之舞', cls: 'rogue', type: 'attack', rarity: 'rare', cost: 3, target: 'random', art: 'daggers:red',
  v: { dmg: 2, hits: 12 }, up: { dmg: 3 }, text: '對隨機敵人造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c) => { await g.hitRandom(c, { fx: 'knife' }); } });
add({ id: 'r_thousand', name: '千刃', cls: 'rogue', type: 'power', rarity: 'rare', cost: 2, target: 'self', art: 'knife:yellow', lock: 4,
  v: { n: 2 }, up: { n: 3 }, text: '回合開始時，將 {n} 張*飛刀*加入手牌。',
  power: { glyph: '千', desc: (n) => `回合開始時，將 ${n} 張飛刀加入手牌。`,
    hooks: { turnStart: async (g, u, n, ev) => { if (ev.unit === u) await g.addCards('r_knife', n, 'hand'); } } },
  play: async (g, c) => { await g.applyPower(c, cv(c, 'n')); } });
add({ id: 'r_heart', name: '心臟一擊', cls: 'rogue', type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', art: 'heart:red',
  v: { dmg: 18 }, up: { dmg: 24 }, text: '造成 {dmg} 點傷害。若目標*出血* ≥ 8，傷害翻倍。',
  targetMult: (g, t) => (t && t.get('bleed') >= 8 ? 2 : 1),
  play: async (g, c, t) => { await g.hit(t, c, { mult: t.get('bleed') >= 8 ? 2 : 1 }); } });
add({ id: 'r_resonance', name: '刃鳴', cls: 'rogue', type: 'power', rarity: 'rare', cost: 2, upCost: 1, target: 'self', art: 'bell:purple', lock: 2,
  text: '本回合*連擊*每達到 5 的倍數，獲得 1 點能量。',
  power: { glyph: '鳴', desc: (n) => `連擊每達到 5 的倍數，獲得 ${n} 點能量。`,
    hooks: { cardPlayed: async (g, u, n) => { if (g.combo > 0 && g.combo % 5 === 0) await g.gainEnergy(n); } } },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'r_assassinate', name: '暗殺', cls: 'rogue', type: 'attack', rarity: 'rare', cost: 1, upCost: 0, target: 'enemy', art: 'skull:purple', kw: ['消耗'], lock: 4,
  v: { dmg: 15 }, text: '非首領目標生命 ≤30% 時直接擊殺；否則造成 {dmg} 點傷害。',
  play: async (g, c, t) => {
    if (t.kind !== 'boss' && t.hp <= t.maxHp * 0.3) await g.kill(t);
    else await g.hit(t, c);
  } });
add({ id: 'r_bloodmoon', name: '血月', cls: 'rogue', type: 'power', rarity: 'rare', cost: 3, upCost: 2, target: 'self', art: 'moon:red', lock: 2,
  text: '敵人身上的*出血*不再減半。',
  power: { glyph: '月', desc: () => '敵人身上的出血不再減半。' },
  play: async (g, c) => { await g.applyPower(c, 1); } });

// ============ 無色 ============
add({ id: 'n_aid', name: '急救', cls: 'neutral', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'leaf:green', kw: ['消耗'],
  v: { heal: 6 }, up: { heal: 9 }, text: '回復 {heal} 點生命。',
  play: async (g, c) => { await g.heal(g.player, cv(c, 'heal')); } });
add({ id: 'n_insight', name: '洞察', cls: 'neutral', type: 'skill', rarity: 'uncommon', cost: 0, target: 'self', art: 'eye:yellow', kw: ['消耗'],
  v: { draw: 2 }, up: { draw: 3 }, text: '抽 {draw} 張牌。',
  play: async (g, c) => { await g.draw(cv(c, 'draw')); } });
add({ id: 'n_lantern', name: '提燈', cls: 'neutral', type: 'skill', rarity: 'uncommon', cost: 0, target: 'self', art: 'lantern:yellow', kw: ['消耗'],
  v: { n: 1 }, up: { n: 2 }, text: '獲得 {n} 點能量。', flavor: '燈火鎮的人們說：只要燈還亮著，夜就不算太長。',
  play: async (g, c) => { await g.gainEnergy(cv(c, 'n')); } });
add({ id: 'n_courage', name: '勇氣', cls: 'neutral', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'self', art: 'fist:red',
  v: { n: 3 }, text: '本回合獲得 {n} 點力量。',
  play: async (g, c) => { await g.apply(g.player, 'might', cv(c, 'n')); await g.apply(g.player, 'mightTemp', cv(c, 'n')); } });
add({ id: 'n_mirror', name: '鏡像', cls: 'neutral', type: 'skill', rarity: 'rare', cost: 1, upCost: 0, target: 'self', art: 'gem:white', kw: ['消耗'],
  text: '選擇手中 1 張牌，將它的複製加入手牌。',
  play: async (g, c) => {
    const sel = await g.choose({ from: 'hand', count: 1, prompt: '選擇要複製的牌' });
    for (const s of sel) await g.addCards(s.id, 1, 'hand', s.up);
  } });
add({ id: 'n_flask', name: '爆裂藥瓶', cls: 'neutral', type: 'attack', rarity: 'uncommon', cost: 1, target: 'all', art: 'potion:orange', kw: ['消耗'],
  v: { dmg: 8 }, up: { dmg: 12 }, text: '對所有敵人造成 {dmg} 點傷害。',
  play: async (g, c) => { await g.hitAll(c, { fx: 'fire' }); } });
add({ id: 'n_lullaby', name: '搖籃曲', cls: 'neutral', type: 'skill', rarity: 'rare', cost: 1, target: 'all', art: 'moon:yellow', kw: ['消耗'],
  v: { weak: 2 }, up: { weak: 3 }, text: '對所有敵人施加 {weak} 層*虛弱*。', flavor: '「睡吧，睡吧，明天太陽會升起……」',
  play: async (g, c) => { await g.applyAll('weak', cv(c, 'weak')); } });
add({ id: 'n_purify', name: '淨化', cls: 'neutral', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'self', art: 'drop:blue',
  text: '消耗手中所有狀態牌與詛咒牌，每消耗 1 張抽 1 張牌。',
  play: async (g, c) => {
    const bad = g.hand.filter((x) => ['status', 'curse'].includes(CARDS[x.id].type));
    for (const b of bad) await g.exhaust(b);
    if (bad.length) await g.draw(bad.length);
  } });

// ============ 狀態牌 / 詛咒 ============
add({ id: 's_slime', name: '黏液', cls: 'status', type: 'status', rarity: 'special', cost: 1, target: 'self', art: 'drop:green', kw: ['消耗'], noUp: true,
  text: '黏糊糊的，只能花能量清掉。', play: async () => {} });
add({ id: 's_ash', name: '灰燼', cls: 'status', type: 'status', rarity: 'special', cost: -1, target: 'none', art: 'cloud:grey', kw: ['不能打出', '虛無'], noUp: true,
  text: '一捧冰冷的灰。' });
add({ id: 's_wound', name: '傷口', cls: 'status', type: 'status', rarity: 'special', cost: -1, target: 'none', art: 'drop:red', kw: ['不能打出'], noUp: true,
  text: '隱隱作痛。' });
add({ id: 's_blank', name: '空白之頁', cls: 'status', type: 'status', rarity: 'special', cost: -1, target: 'none', art: 'scroll:white', kw: ['不能打出', '虛無'], noUp: true,
  text: '這一頁的故事被抹去了。' });
add({ id: 'c_dread', name: '恐懼', cls: 'curse', type: 'curse', rarity: 'special', cost: -1, target: 'none', art: 'skull:purple', kw: ['不能打出'], noUp: true,
  text: '回合結束時若在手中，失去 2 點生命。',
  endTurn: async (g) => { await g.loseHp(g.player, 2, { kind: 'curse' }); } });
add({ id: 'c_regret', name: '遺憾', cls: 'curse', type: 'curse', rarity: 'special', cost: -1, target: 'none', art: 'drop:purple', kw: ['不能打出'], noUp: true,
  text: '「如果那時候……」' });
add({ id: 'c_doubt', name: '疑慮', cls: 'curse', type: 'curse', rarity: 'special', cost: -1, target: 'none', art: 'eye:purple', kw: ['不能打出'], noUp: true,
  text: '回合結束時若在手中，獲得 1 層*虛弱*。',
  endTurn: async (g) => { await g.apply(g.player, 'weak', 1); } });
add({ id: 'c_burden', name: '王的重擔', cls: 'curse', type: 'curse', rarity: 'special', cost: -1, target: 'none', art: 'crown:grey', kw: ['不能打出', '固有'], noUp: true,
  text: '沉重得讓人喘不過氣。' });

// ============ 魂魄卡 ============
add({ id: 'soul_slime', name: '史萊姆核', cls: 'soul', type: 'skill', rarity: 'soul', cost: 1, target: 'self', art: 'drop:green',
  v: { block: 7, next: 4 }, up: { block: 10, next: 6 }, text: '獲得 {block} 點護甲。下回合開始時再獲得 {next} 點護甲。',
  play: async (g, c) => { await g.block(c); await g.apply(g.player, 'nextBlock', cv(c, 'next')); } });
add({ id: 'soul_shroom', name: '孢子囊', cls: 'soul', type: 'skill', rarity: 'soul', cost: 1, upCost: 0, target: 'all', art: 'mushroom:purple', kw: ['消耗'],
  v: { weak: 2 }, text: '對所有敵人施加 {weak} 層*虛弱*。',
  play: async (g, c) => { await g.applyAll('weak', cv(c, 'weak')); } });
add({ id: 'soul_goblin', name: '哥布林錢袋', cls: 'soul', type: 'skill', rarity: 'soul', cost: 0, target: 'self', art: 'bag:yellow', kw: ['消耗'],
  v: { gold: 12 }, up: { gold: 20 }, text: '獲得 {gold} 金幣。',
  play: async (g, c) => { await g.gainGold(cv(c, 'gold')); } });
add({ id: 'soul_wolf', name: '狼牙', cls: 'soul', type: 'attack', rarity: 'soul', cost: 1, target: 'enemy', art: 'fang:grey',
  v: { dmg: 3, hits: 3 }, up: { dmg: 4 }, text: '造成 {dmg} 點傷害 {hits} 次。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'soul_sapling', name: '荊棘之種', cls: 'soul', type: 'power', rarity: 'soul', cost: 1, target: 'self', art: 'leaf:green',
  v: { n: 2 }, up: { n: 3 }, text: '獲得 {n} 層*荊棘*。',
  play: async (g, c) => { await g.apply(g.player, 'thorns', cv(c, 'n')); } });
add({ id: 'soul_owl', name: '梟之眼', cls: 'soul', type: 'skill', rarity: 'soul', cost: 0, target: 'enemy', art: 'eye:yellow',
  v: { n: 2 }, up: { n: 3 }, text: '施加 {n} 層*破綻*。',
  play: async (g, c, t) => { await g.apply(t, 'exposed', cv(c, 'n')); } });
add({ id: 'soul_ogre', name: '大塊頭的棒子', cls: 'soul', type: 'attack', rarity: 'soul', cost: 2, target: 'enemy', art: 'hammer:brown',
  v: { dmg: 16, shock: 3 }, up: { dmg: 21 }, text: '造成 {dmg} 點傷害。*震擊* {shock}。',
  play: async (g, c, t) => { await g.hit(t, c); } });
add({ id: 'soul_mothershroom', name: '菇母之心', cls: 'soul', type: 'power', rarity: 'soul', cost: 2, upCost: 1, target: 'self', art: 'mushroom:red',
  text: '回合結束時，回復 2 點生命。',
  power: { glyph: '菇', desc: (n) => `回合結束時，回復 ${2 * n} 點生命。`,
    hooks: { turnEnd: async (g, u, n, ev) => { if (ev.unit === u) await g.heal(u, 2 * n); } } },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'soul_stag', name: '鹿角', cls: 'soul', type: 'attack', rarity: 'soul', cost: 1, target: 'enemy', art: 'fang:brown',
  v: { dmg: 8, n: 1 }, up: { dmg: 11, n: 2 }, text: '造成 {dmg} 點傷害，施加 {n} 層*破綻*。',
  play: async (g, c, t) => { await g.hit(t, c); if (t.alive) await g.apply(t, 'exposed', cv(c, 'n')); } });
add({ id: 'soul_skeleton', name: '不死之骨', cls: 'soul', type: 'skill', rarity: 'soul', cost: 1, target: 'self', art: 'skull:white', kw: ['消耗'],
  v: { n: 4 }, up: { n: 6 }, text: '獲得 {n} 層*再生*。',
  play: async (g, c) => { await g.apply(g.player, 'regen', cv(c, 'n')); } });
add({ id: 'soul_wisp', name: '鬼火', cls: 'soul', type: 'attack', rarity: 'soul', cost: 1, target: 'enemy', art: 'flame:blue',
  v: { dmg: 6, burn: 3 }, up: { dmg: 9, burn: 4 }, text: '造成 {dmg} 點傷害，施加 {burn} 層*灼燒*。',
  play: async (g, c, t) => { await g.hit(t, c, { fx: 'fire' }); if (t.alive) await g.apply(t, 'burn', cv(c, 'burn')); } });
add({ id: 'soul_gargoyle', name: '石之皮', cls: 'soul', type: 'power', rarity: 'soul', cost: 1, target: 'self', art: 'shield:grey',
  v: { n: 3 }, up: { n: 4 }, text: '獲得 {n} 層*石膚*（回合結束時獲得護甲）。',
  play: async (g, c) => { await g.apply(g.player, 'stoneskin', cv(c, 'n')); } });
add({ id: 'soul_mimic', name: '寶箱怪之牙', cls: 'soul', type: 'attack', rarity: 'soul', cost: 1, target: 'enemy', art: 'fang:yellow',
  v: { dmg: 10 }, up: { dmg: 14 }, text: '造成 {dmg} 點傷害。若擊殺目標，獲得 1 瓶隨機藥水。',
  play: async (g, c, t) => { const r = await g.hit(t, c); if (r && r.killed) await g.gainRandomPotion(); } });
add({ id: 'soul_hexer', name: '禁咒', cls: 'soul', type: 'skill', rarity: 'soul', cost: 1, target: 'all', art: 'book:purple',
  v: { n: 1 }, up: { n: 2 }, text: '對所有敵人施加 {n} 層*虛弱*與*破綻*。',
  play: async (g, c) => { await g.applyAll('weak', cv(c, 'n')); await g.applyAll('exposed', cv(c, 'n')); } });
add({ id: 'soul_bat', name: '蝠翼', cls: 'soul', type: 'skill', rarity: 'soul', cost: 0, target: 'self', art: 'wing:purple', kw: ['消耗'], upKw: [],
  text: '獲得 1 層*閃避*。', upText: '獲得 1 層*閃避*。',
  play: async (g) => { await g.apply(g.player, 'dodge', 1); } });
add({ id: 'soul_deathknight', name: '亡靈之劍', cls: 'soul', type: 'attack', rarity: 'soul', cost: 2, target: 'enemy', art: 'greatsword:purple',
  v: { dmg: 18 }, up: { dmg: 24 }, text: '造成 {dmg} 點傷害。若擊殺目標，回復 6 點生命。',
  play: async (g, c, t) => { const r = await g.hit(t, c); if (r && r.killed) await g.heal(g.player, 6); } });
add({ id: 'soul_tome', name: '禁書殘頁', cls: 'soul', type: 'skill', rarity: 'soul', cost: 0, target: 'self', art: 'book:red', kw: ['消耗'],
  v: { draw: 3 }, up: { draw: 4 }, text: '抽 {draw} 張牌。', flavor: '殘頁上的筆跡，似乎在哪裡見過。',
  play: async (g, c) => { await g.draw(cv(c, 'draw')); } });
add({ id: 'soul_vampire', name: '伯爵的聖杯', cls: 'soul', type: 'attack', rarity: 'soul', cost: 1, target: 'enemy', art: 'cup:red', kw: ['消耗'],
  v: { dmg: 8 }, up: { dmg: 12 }, text: '造成 {dmg} 點傷害，回復等同造成傷害的生命。',
  play: async (g, c, t) => { const r = await g.hit(t, c); if (r && r.hpLoss > 0) await g.heal(g.player, r.hpLoss); } });
add({ id: 'soul_starling', name: '星之祝福', cls: 'soul', type: 'skill', rarity: 'soul', cost: 1, target: 'self', art: 'star:yellow', kw: ['消耗'],
  v: { n: 1 }, up: { n: 2 }, text: '獲得 {n} 點力量。',
  play: async (g, c) => { await g.apply(g.player, 'might', cv(c, 'n')); } });
add({ id: 'soul_voideye', name: '虛空之瞳', cls: 'soul', type: 'skill', rarity: 'soul', cost: 0, target: 'self', art: 'eye:purple', kw: ['消耗'],
  v: { n: 2 }, up: { n: 3 }, text: '下回合獲得 {n} 點額外能量。',
  play: async (g, c) => { await g.apply(g.player, 'energized', cv(c, 'n')); } });
add({ id: 'soul_drakin', name: '龍息', cls: 'soul', type: 'attack', rarity: 'soul', cost: 1, target: 'all', art: 'flame:red',
  v: { dmg: 5, burn: 3 }, up: { dmg: 7 }, text: '對所有敵人造成 {dmg} 點傷害並施加 {burn} 層*灼燒*。',
  play: async (g, c) => { await g.hitAll(c, { fx: 'fire' }); await g.applyAll('burn', cv(c, 'burn')); } });
add({ id: 'soul_clockwork', name: '發條', cls: 'soul', type: 'skill', rarity: 'soul', cost: 1, target: 'self', art: 'gear:yellow',
  v: { n: 2, block: 4 }, up: { n: 3, block: 6 }, text: '獲得 {block} 點護甲。下回合多抽 {n} 張牌。',
  play: async (g, c) => { await g.block(c); await g.apply(g.player, 'drawUp', cv(c, 'n')); } });
add({ id: 'soul_shadow', name: '影之複寫', cls: 'soul', type: 'skill', rarity: 'soul', cost: 1, upCost: 0, target: 'self', art: 'mask:grey',
  text: '打出你抽牌堆頂端的牌（不消耗能量）。',
  play: async (g) => { await g.playTopOfDraw(); } });
add({ id: 'soul_chimera', name: '奇美拉之心', cls: 'soul', type: 'power', rarity: 'soul', cost: 2, upCost: 1, target: 'self', art: 'heart:purple',
  text: '回合開始時，獲得 1 點力量。',
  power: { glyph: '獸', desc: (n) => `回合開始時，獲得 ${n} 點力量。`,
    hooks: { turnStart: async (g, u, n, ev) => { if (ev.unit === u) await g.apply(u, 'might', n); } } },
  play: async (g, c) => { await g.applyPower(c, 1); } });
add({ id: 'soul_warden', name: '星盾', cls: 'soul', type: 'skill', rarity: 'soul', cost: 2, target: 'self', art: 'star:blue',
  v: { block: 18 }, up: { block: 24 }, text: '獲得 {block} 點護甲與 1 層*堅守*。',
  play: async (g, c) => { await g.block(c); await g.apply(g.player, 'guard', 1); } });

export const CLASS_NAMES = { knight: '騎士', mage: '法師', rogue: '盜賊', neutral: '無色', soul: '魂魄', status: '狀態', curse: '詛咒' };
export const TYPE_NAMES = { attack: '攻擊', skill: '技能', power: '能力', status: '狀態', curse: '詛咒' };
export const RARITY_NAMES = { starter: '基礎', common: '普通', uncommon: '罕見', rare: '稀有', special: '特殊', soul: '魂魄' };

export function classPool(cls, rarity, unlockedFn = () => true) {
  return Object.values(CARDS).filter((d) => d.cls === cls && d.rarity === rarity && !d.token && unlockedFn(d));
}
