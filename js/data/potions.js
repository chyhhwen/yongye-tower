// 藥水
export const POTIONS = {};
const P = (id, d) => { d.id = id; POTIONS[id] = d; };

P('p_heal', { name: '生命藥水', rarity: 'common', color: 'red', target: 'self', anytime: true, desc: '回復 20 點生命。',
  use: async (g) => { await g.heal(g.player, 20); }, useOutside: (run, heal) => heal(20) });
P('p_fire', { name: '火焰瓶', rarity: 'common', color: 'orange', target: 'enemy', desc: '對一名敵人造成 20 點傷害。',
  use: async (g, t) => { await g.spellDamage(t, 20, { fx: 'fire' }); } });
P('p_block', { name: '鐵皮藥水', rarity: 'common', color: 'grey', target: 'self', desc: '獲得 12 點護甲。',
  use: async (g) => { await g.gainBlock(g.player, 12, { raw: true }); } });
P('p_swift', { name: '迅捷藥水', rarity: 'common', color: 'green', target: 'self', desc: '抽 3 張牌。',
  use: async (g) => { await g.draw(3); } });
P('p_weak', { name: '虛弱藥劑', rarity: 'common', color: 'purple', target: 'enemy', desc: '對一名敵人施加 3 層虛弱。',
  use: async (g, t) => { await g.apply(t, 'weak', 3); } });
P('p_fear', { name: '恐懼藥劑', rarity: 'common', color: 'pink', target: 'enemy', desc: '對一名敵人施加 3 層破綻。',
  use: async (g, t) => { await g.apply(t, 'exposed', 3); } });
P('p_energy', { name: '能量藥水', rarity: 'common', color: 'yellow', target: 'self', desc: '獲得 2 點能量。',
  use: async (g) => { await g.gainEnergy(2); } });
P('p_might', { name: '力量藥水', rarity: 'uncommon', color: 'red', target: 'self', desc: '獲得 2 點力量。',
  use: async (g) => { await g.apply(g.player, 'might', 2); } });
P('p_regen', { name: '再生藥水', rarity: 'uncommon', color: 'green', target: 'self', desc: '獲得 5 層再生。',
  use: async (g) => { await g.apply(g.player, 'regen', 5); } });
P('p_ghost', { name: '幽靈藥劑', rarity: 'uncommon', color: 'white', target: 'self', desc: '獲得 2 層閃避。',
  use: async (g) => { await g.apply(g.player, 'dodge', 2); } });
P('p_ember', { name: '餘燼瓶', rarity: 'uncommon', cls: 'knight', color: 'orange', target: 'self', desc: '獲得 4 層餘燼。',
  use: async (g) => { await g.gainEmber(4); } });
P('p_arcana', { name: '魔力藥水', rarity: 'uncommon', cls: 'mage', color: 'blue', target: 'self', desc: '獲得 2 層魔力。',
  use: async (g) => { await g.apply(g.player, 'arcana', 2); } });
P('p_knives', { name: '飛刀匣', rarity: 'uncommon', cls: 'rogue', color: 'grey', target: 'self', desc: '將 4 張飛刀加入手牌。',
  use: async (g) => { await g.addCards('r_knife', 4, 'hand'); } });
P('p_poise', { name: '破勢藥劑', rarity: 'rare', color: 'yellow', target: 'enemy', desc: '使一名敵人直接破防（對穩固中的敵人無效）。',
  use: async (g, t) => { await g.forceBreak(t); } });
P('p_fairy', { name: '瓶中精靈', rarity: 'rare', color: 'cyan', target: 'none', desc: '你死亡時自動使用：以 30% 最大生命復活。' });

let potionFilter = () => true;
export function setPotionFilter(f) { potionFilter = f; }
export function rollPotion(rng, hero) {
  const r = rng.next();
  const rarity = r < 0.65 ? 'common' : r < 0.9 ? 'uncommon' : 'rare';
  let pool = Object.values(POTIONS).filter((p) => p.rarity === rarity && (!p.cls || p.cls === hero) && potionFilter(p));
  if (!pool.length) pool = Object.values(POTIONS).filter((p) => p.rarity === 'common');
  return rng.pick(pool).id;
}
