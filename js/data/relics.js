// 遺物資料
// hooks: (g, relicInst, ev)；mods: 被動數值修正
export const RELICS = {};
const R = (id, d) => { d.id = id; RELICS[id] = d; };

// ---- 起始遺物 ----
R('embercrest', { name: '餘燼徽記', rarity: 'starter', cls: 'knight', icon: 'crest:orange',
  desc: '戰鬥開始時，獲得 2 層餘燼。每當你的護甲完全擋下一次攻擊，獲得 1 層餘燼。',
  flavor: '破曉騎士團的徽記。中央的寶石裡，仍有一點火光不肯熄滅。',
  hooks: {
    combatStart: async (g) => { await g.gainEmber(2); },
    attackBlocked: async (g, r, ev) => { if (ev.target === g.player) await g.gainEmber(1); },
  } });
R('starchart', { name: '學徒星盤', rarity: 'starter', cls: 'mage', icon: 'astrolabe:blue',
  desc: '每回合第一次觸發元素反應時，抽 1 張牌。',
  flavor: '老師送的星盤。上面的星座，最近排列得越來越像文字了。',
  hooks: { reaction: async (g) => { if (g.reactionsThisTurn === 1) await g.draw(1); } } });
R('shadowcloak', { name: '影子披風', rarity: 'starter', cls: 'rogue', icon: 'cape:purple',
  desc: '戰鬥開始時，將 2 張飛刀加入手牌。',
  flavor: '「偷來的。」綺拉從來不解釋是從誰那裡偷的。',
  hooks: { combatStart: async (g) => { await g.addCards('r_knife', 2, 'hand'); } } });

// ---- 普通 ----
R('bread', { name: '旅人麵包', rarity: 'common', icon: 'bread:brown', desc: '拾取時，最大生命 +8。',
  onPickup: (run) => { run.maxHp += 8; run.hp += 8; } });
R('whetstone', { name: '磨刀石', rarity: 'common', icon: 'gem:grey', desc: '每場戰鬥中，你打出的第一張攻擊牌每次命中傷害 +8。',
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'vigor', 8); } } });
R('oldshield', { name: '老舊盾牌', rarity: 'common', icon: 'shield:brown', desc: '戰鬥開始時，獲得 10 點護甲。',
  hooks: { combatStart: async (g) => { await g.gainBlock(g.player, 10, { raw: true }); } } });
R('herbs', { name: '草藥包', rarity: 'common', icon: 'bag:green', desc: '戰鬥勝利時，回復 4 點生命。',
  hooks: { combatEnd: async (g) => { await g.heal(g.player, 4); } } });
R('feather', { name: '精靈之羽', rarity: 'common', icon: 'feather:cyan', desc: '每場戰鬥第一回合，多抽 2 張牌。', mods: { firstTurnDraw: 2 } });
R('firefly', { name: '螢火蟲罐', rarity: 'common', icon: 'potion:yellow', desc: '每場戰鬥第一回合，獲得 1 點額外能量。', mods: { firstTurnEnergy: 1 } });
R('gauntlet', { name: '破城手套', rarity: 'common', icon: 'fist:grey', desc: '每當你使敵人破防，獲得 6 點護甲。',
  hooks: { poiseBreak: async (g) => { await g.gainBlock(g.player, 6, { raw: true }); } } });
R('luckycoin', { name: '幸運金幣', rarity: 'common', icon: 'coin:yellow', desc: '戰鬥獲得的金幣 +25%。', mods: { goldMult: 0.25 } });
R('bell', { name: '小銅鈴', rarity: 'common', icon: 'bell:yellow', desc: '每打出 3 張技能牌，抽 1 張牌。', counter: true,
  hooks: { cardPlayed: async (g, r, ev) => {
    if (g.cardType(ev.card) !== 'skill') return;
    r.counter = (r.counter || 0) + 1;
    if (r.counter >= 3) { r.counter = 0; await g.draw(1); }
  } } });
R('honey', { name: '蜂蜜罐', rarity: 'common', icon: 'potion:orange', desc: '在營火休息時，額外回復 12 點生命。', mods: { restHeal: 12 } });
R('wolftooth', { name: '狼牙項鍊', rarity: 'common', icon: 'fang:grey', desc: '戰鬥開始時，獲得 1 點力量。',
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'might', 1); } } });
R('turtle', { name: '龜殼', rarity: 'common', icon: 'shell:green', desc: '戰鬥開始時，獲得 1 層堅守。',
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'guard', 1); } } });
R('travelcloak', { name: '旅行斗篷', rarity: 'common', icon: 'cape:brown', desc: '戰鬥開始時，獲得 1 層閃避。',
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'dodge', 1); } } });
R('lantern', { name: '小提燈', rarity: 'common', icon: 'lantern:yellow', desc: '每隔 3 回合（第 3、6、9…回合），獲得 1 點額外能量。',
  hooks: { turnStart: async (g, r, ev) => { if (ev.unit === g.player && g.turn % 3 === 0) await g.gainEnergy(1); } } });
R('clover', { name: '四葉草', rarity: 'common', icon: 'leaf:green', desc: '卡牌獎勵多 1 個選項。', mods: { cardChoices: 1 } });

// ---- 罕見 ----
R('drum', { name: '戰鼓', rarity: 'uncommon', icon: 'drum:red', desc: '每當你使敵人破防，獲得 1 點力量。',
  hooks: { poiseBreak: async (g) => { await g.apply(g.player, 'might', 1); } } });
R('vampfang', { name: '吸血鬼之牙', rarity: 'uncommon', icon: 'fang:red', desc: '每擊敗一個敵人，回復 3 點生命。',
  hooks: { enemyDeath: async (g) => { await g.heal(g.player, 3); } } });
R('frostcharm', { name: '冰晶墜飾', rarity: 'uncommon', icon: 'gem:blue', desc: '戰鬥開始時，對所有敵人施加 1 層虛弱。',
  hooks: { combatStart: async (g) => { await g.applyAll('weak', 1); } } });
R('hammer', { name: '破甲錘', rarity: 'uncommon', icon: 'hammer:grey', desc: '每張攻擊牌的第一次命中，額外削減 1 點架勢。', mods: { poiseFirstHit: 1 } });
R('hourglass', { name: '時之沙漏', rarity: 'uncommon', icon: 'hourglass:yellow', desc: '回合結束時，最多保留 1 點未使用的能量到下回合。', mods: { energyCarry: 1 } });
R('thornmail', { name: '荊棘護甲', rarity: 'uncommon', icon: 'shield:green', desc: '戰鬥開始時，獲得 3 層荊棘。',
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'thorns', 3); } } });
R('gloves', { name: '魔術師手套', rarity: 'uncommon', icon: 'fist:purple', desc: '每當你洗牌，抽 1 張牌。',
  hooks: { shuffle: async (g) => { await g.draw(1); } } });
R('medal', { name: '勇者勳章', rarity: 'uncommon', icon: 'medal:yellow', desc: '在精英與首領戰中，你的攻擊傷害 +25%。', mods: { eliteDmg: 0.25 } });
R('pocketwatch', { name: '懷錶', rarity: 'uncommon', icon: 'watch:yellow', desc: '若一回合只打出 3 張以下的牌，下回合多抽 2 張。',
  hooks: { turnEnd: async (g, r, ev) => { if (ev.unit === g.player && g.cardsPlayed <= 3) await g.apply(g.player, 'drawUp', 2); } } });
R('candle', { name: '長明蠟燭', rarity: 'uncommon', icon: 'candle:yellow', desc: '在營火休息時，同時隨機升級 1 張卡牌。', mods: { restUpgrade: 1 } });
R('monocle', { name: '獵人單眼鏡', rarity: 'uncommon', icon: 'eye:yellow', desc: '所有敵人的架勢上限 -1。', mods: { monocle: 1 } });
R('ribbon', { name: '莉亞的髮帶', rarity: 'event', icon: 'ribbon:pink', desc: '每場戰鬥中，生命首次低於 30% 時，回復 12 點生命。',
  flavor: '褪色的紅髮帶。小女孩說，她要等太陽出來再拿回去。',
  hooks: { damaged: async (g, r, ev) => {
    if (ev.unit === g.player && !g.flags.ribbon && g.player.hp > 0 && g.player.hp < g.player.maxHp * 0.3) { g.flags.ribbon = true; await g.heal(g.player, 12); }
  } } });

// ---- 稀有 ----
R('phoenix', { name: '鳳凰之羽', rarity: 'rare', icon: 'feather:orange', desc: '你第一次死亡時，以 50% 最大生命復活（之後失效）。' });
R('gear', { name: '古代齒輪', rarity: 'rare', icon: 'gear:yellow', desc: '每回合多抽 1 張牌。', mods: { draw: 1 } });
R('dragonheart', { name: '龍之心', rarity: 'rare', icon: 'heart:red', desc: '拾取時最大生命 +15。戰鬥開始時，獲得 1 點力量與 1 層堅守。',
  onPickup: (run) => { run.maxHp += 15; run.hp += 15; },
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'might', 1); await g.apply(g.player, 'guard', 1); } } });
R('starshard', { name: '墜星碎片', rarity: 'rare', icon: 'star:yellow', desc: '回合開始時，對隨機敵人造成 5 點傷害。',
  hooks: { turnStart: async (g, r, ev) => { if (ev.unit !== g.player) return; const e = g.randomEnemy(); if (e) await g.spellDamage(e, 5, { fx: 'star' }); } } });
R('chalice', { name: '聖杯', rarity: 'rare', icon: 'cup:yellow', desc: '你回復的生命 +50%。', mods: { healMult: 0.5 } });
R('windcape', { name: '疾風披風', rarity: 'rare', icon: 'cape:cyan', desc: '每回合第一次被攻擊命中時，該次傷害 -6。', mods: { windcape: 6 } });
R('eye', { name: '洞悉之眼', rarity: 'rare', icon: 'eye:purple', desc: '敵人破防時，額外獲得 2 層破綻。', mods: { eyeExposed: 2 } });
R('mirror', { name: '雙子鏡', rarity: 'rare', icon: 'gem:white', desc: '每場戰鬥中，你打出的第一張能力牌會打出兩次。' });

// ---- 首領遺物 ----
R('sunshard', { name: '太陽碎片', rarity: 'boss', icon: 'sun:yellow', desc: '每回合 +1 能量。你無法在營火休息回復生命。', mods: { energy: 1, noRestHeal: 1 },
  flavor: '溫暖得令人想哭。' });
R('nightlantern', { name: '永夜提燈', rarity: 'boss', icon: 'lantern:purple', desc: '每回合 +1 能量。戰鬥開始時，將 2 張「灰燼」洗入抽牌堆。', mods: { energy: 1 },
  hooks: { combatStart: async (g) => { await g.addCards('s_ash', 2, 'draw'); } } });
R('crownthorns', { name: '荊棘王冠', rarity: 'boss', icon: 'crown:green', desc: '每回合 +1 能量。卡牌獎勵少 1 個選項。', mods: { energy: 1, cardChoices: -1 } });
R('bloodglass', { name: '逆流沙漏', rarity: 'boss', icon: 'hourglass:red', desc: '每回合 +1 能量。戰鬥開始時，失去 4 點生命。', mods: { energy: 1 },
  hooks: { combatStart: async (g) => { await g.loseHp(g.player, 4, { kind: 'self' }); } } });
R('forbidden', { name: '禁忌之書', rarity: 'boss', icon: 'book:red', desc: '每回合多抽 2 張牌。抽牌後，隨機捨棄 1 張手牌。', mods: { draw: 2 },
  hooks: { afterDraw: async (g) => { const c = g.rng.pick(g.hand); if (c) await g.discard(c); } } });
R('obsidian', { name: '黑曜之心', rarity: 'boss', icon: 'heart:purple', desc: '拾取時最大生命 +25。戰鬥開始時，你獲得 1 層破綻。',
  onPickup: (run) => { run.maxHp += 25; run.hp += 25; },
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'exposed', 1); } } });
R('pact', { name: '混沌契約', rarity: 'boss', icon: 'scroll:purple', desc: '拾取時，將牌組中所有基礎攻擊與防禦牌變換為隨機卡牌。',
  onPickup: (run, api) => { if (api && api.transformBasics) api.transformBasics(run); } });
R('suncrest', { name: '太陽徽記', rarity: 'boss', cls: 'knight', icon: 'crest:yellow', replaces: 'embercrest',
  desc: '取代餘燼徽記。戰鬥開始時獲得 3 層餘燼。每當護甲完全擋下一次攻擊，獲得 2 層餘燼。',
  hooks: {
    combatStart: async (g) => { await g.gainEmber(3); },
    attackBlocked: async (g, r, ev) => { if (ev.target === g.player) await g.gainEmber(2); },
  } });
R('sagechart', { name: '賢者星盤', rarity: 'boss', cls: 'mage', icon: 'astrolabe:yellow', replaces: 'starchart',
  desc: '取代學徒星盤。每回合第一次觸發元素反應時，抽 1 張牌並獲得 1 點能量。',
  hooks: { reaction: async (g) => { if (g.reactionsThisTurn === 1) { await g.draw(1); await g.gainEnergy(1); } } } });
R('nightcloak', { name: '夜影斗篷', rarity: 'boss', cls: 'rogue', icon: 'cape:purple', replaces: 'shadowcloak',
  desc: '取代影子披風。戰鬥開始時將 3 張飛刀加入手牌；之後每回合開始時加入 1 張。',
  hooks: {
    combatStart: async (g) => { await g.addCards('r_knife', 3, 'hand'); },
    turnStart: async (g, r, ev) => { if (ev.unit === g.player && g.turn > 1) await g.addCards('r_knife', 1, 'hand'); },
  } });

// ---- 商店 ----
R('scales', { name: '商人天秤', rarity: 'shop', icon: 'scales:yellow', desc: '商店所有商品價格 -20%。', mods: { shopDiscount: 0.2 } });
R('backpack', { name: '大行囊', rarity: 'shop', icon: 'bag:brown', desc: '藥水欄位 +2。', mods: { potionSlots: 2 } });
R('whistle', { name: '貓咪口哨', rarity: 'shop', icon: 'horn:yellow', desc: '每次進入商店，回復 12 點生命。', mods: { shopHeal: 12 } });

// ---- 事件 ----
R('quill', { name: '說書人的羽毛筆', rarity: 'event', icon: 'feather:white', desc: '戰鬥開始時，將 1 張隨機的職業稀有卡加入手牌（僅限本場戰鬥）。',
  flavor: '墨水永遠不會乾。寫下的東西……會成真嗎？',
  hooks: { combatStart: async (g) => { const id = g.randomClassCard('rare'); if (id) await g.addCards(id, 1, 'hand'); } } });
R('idol', { name: '黃金神像', rarity: 'event', icon: 'crown:yellow', desc: '獲得的所有金幣 +25%。', mods: { goldMult: 0.25 } });
R('knightcharm', { name: '騎士的護身符', rarity: 'event', icon: 'medal:blue', desc: '戰鬥開始時，獲得 1 層堅守與 4 點護甲。',
  hooks: { combatStart: async (g) => { await g.apply(g.player, 'guard', 1); await g.gainBlock(g.player, 4, { raw: true }); } } });
R('dragonling', { name: '幼龍', rarity: 'event', icon: 'egg:red', desc: '戰鬥開始時，對所有敵人施加 3 層灼燒。',
  hooks: { combatStart: async (g) => { await g.applyAll('burn', 3); } } });

export const RELIC_POOLS = ['common', 'uncommon', 'rare'];

export function relicMod(run, key) {
  let v = 0;
  for (const r of run.relics) { const d = RELICS[r.id]; if (d && d.mods && d.mods[key]) v += d.mods[key]; }
  return v;
}
export const hasRelic = (run, id) => run.relics.some((r) => r.id === id);
