// 敵人資料
// moves: { key: { name, intent, dmg, hits, act(g,e,m) } }
// next(g, e) -> moveKey
export const ENEMIES = {};
const E = (id, d) => { d.id = id; d.soul = d.soul === undefined && d.kind !== 'boss' ? 'soul_' + id : d.soul; ENEMIES[id] = d; };

// 依序循環
function cyc(e, arr, key = 'ci') {
  const i = e.mem[key] || 0;
  e.mem[key] = i + 1;
  return arr[i % arr.length];
}
// 權重選擇，避免同一招連續超過 maxRepeat 次
function wpick(g, e, entries, maxRepeat = 2) {
  const h = e.chosen;
  let opts = entries.filter(([k]) => !(h.length >= maxRepeat && h.slice(-maxRepeat).every((x) => x === k)));
  if (!opts.length) opts = entries;
  return g.rng.weighted(opts);
}
const atk = (name, dmg, hits = 1) => ({ name, intent: 'attack', dmg, hits });

// ================= 第一幕：低語森林 =================
E('slime', {
  name: '綠史萊姆', kind: 'normal', act: 1, hp: [14, 18], poise: 4, sprite: 'slime',
  lore: '森林裡最常見的魔物。據說牠們是夜露凝結而成——自從太陽消失，夜露就再也沒有乾過。',
  moves: {
    tackle: atk('衝撞', 7),
    spit: { name: '黏液噴吐', intent: 'attackDebuff', dmg: 4, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.addCards('s_slime', 1, 'discard'); } },
  },
  next: (g, e) => wpick(g, e, [['tackle', 55], ['spit', 45]]),
});
E('shroom', {
  name: '毒菇怪', kind: 'normal', act: 1, hp: [16, 20], poise: 4, sprite: 'shroom',
  lore: '在永恆的黑暗中瘋長的菇類。牠們的孢子會讓人四肢無力。',
  moves: {
    spores: { name: '孢子', intent: 'debuff', act: async (g, e) => { await g.apply(g.player, 'weak', 2, e); } },
    bonk: atk('撞擊', 6),
  },
  next: (g, e) => cyc(e, ['spores', 'bonk', 'bonk']),
});
E('goblin', {
  name: '哥布林斥候', kind: 'normal', act: 1, hp: [18, 22], poise: 5, sprite: 'goblin',
  lore: '哥布林們把永夜當成慶典。沒有白天，就沒有人會來抓牠們了。',
  moves: {
    slash: atk('亂砍', 6),
    stab: atk('偷襲', 4, 2),
    yell: { name: '戰嚎', intent: 'buff', act: async (g, e) => { await g.apply(e, 'might', 2, e); } },
  },
  next: (g, e) => (e.chosen.length % 3 === 2 ? 'yell' : wpick(g, e, [['slash', 50], ['stab', 50]])),
});
E('wolf', {
  name: '月影狼', kind: 'normal', act: 1, hp: [22, 26], poise: 4, sprite: 'wolf',
  lore: '月影狼只在月光下狩獵。現在，月亮再也不會落下了。',
  moves: {
    bite: atk('撲咬', 4, 2),
    maul: atk('撕咬', 9),
    howl: { name: '嚎叫', intent: 'buff', act: async (g, e) => { for (const x of g.living()) if (x.def.sprite === 'wolf' || x === e) await g.apply(x, 'might', 1, e); } },
  },
  next: (g, e) => wpick(g, e, [['bite', 45], ['maul', 35], ['howl', 20]], 1),
});
E('sapling', {
  name: '荊棘樹苗', kind: 'normal', act: 1, hp: [28, 32], poise: 6, sprite: 'sapling',
  lore: '古樹守衛的孩子。它們把根扎進迷路旅人的影子裡。',
  init: async (g, e) => { await g.apply(e, 'thorns', e.minion ? 1 : 2, e); },
  moves: {
    vine: { name: '纏繞', intent: 'attackDebuff', dmg: 5, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'frail', 1, e); } },
    harden: { name: '硬化', intent: 'defend', act: async (g, e) => { await g.gainBlock(e, 8, { raw: true }); } },
  },
  next: (g, e) => cyc(e, ['vine', 'harden', 'vine']),
});
E('owl', {
  name: '夜梟', kind: 'normal', act: 1, hp: [20, 24], poise: 4, sprite: 'owl',
  lore: '夜梟的眼睛能看穿一切偽裝——包括你心底的恐懼。',
  moves: {
    stare: { name: '凝視', intent: 'debuff', act: async (g, e) => { await g.apply(g.player, 'exposed', 2, e); } },
    dive: atk('俯衝', 9),
  },
  next: (g, e) => cyc(e, ['stare', 'dive', 'dive']),
});
// 精英
E('ogre', {
  name: '哥布林大塊頭', kind: 'elite', act: 1, hp: [70, 76], poise: 9, sprite: 'ogre',
  lore: '哥布林部落中最強壯的戰士。牠打敗對手的方式只有一種：用力敲。',
  moves: {
    smash: atk('重捶', 16),
    swipe: atk('橫掃', 7, 2),
    roar: { name: '怒吼', intent: 'defendBuff', act: async (g, e) => { await g.apply(e, 'might', 3, e); await g.gainBlock(e, 10, { raw: true }); } },
  },
  next: (g, e) => (e.chosen.length === 0 ? 'smash' : cyc(e, ['swipe', 'roar', 'smash', 'swipe', 'smash'])),
});
E('mothershroom', {
  name: '菇母', kind: 'elite', act: 1, hp: [64, 68], poise: 8, sprite: 'mothershroom',
  lore: '森林最深處的菇母。她把所有迷路的孢子都當成自己的孩子。',
  moves: {
    summon: { name: '繁衍', intent: 'summon', act: async (g, e) => { const n = 2 - g.minionCount(); for (let i = 0; i < n; i++) await g.summon('shroom', { minion: true, hpMult: 0.7 }); } },
    burst: { name: '孢子爆發', intent: 'attackDebuff', dmg: 8, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'weak', 2, e); } },
    slam: atk('菌褶撞擊', 13),
    nurture: { name: '滋養', intent: 'buff', act: async (g, e) => { for (const x of g.living()) await g.heal(x, 10); } },
  },
  next: (g, e) => {
    if (e.chosen.length === 0) return 'summon';
    const k = cyc(e, ['burst', 'slam', 'x']);
    return k === 'x' ? (g.minionCount() < 2 ? 'summon' : 'nurture') : k;
  },
});
E('stag', {
  name: '腐化鹿王', kind: 'elite', act: 1, hp: [80, 86], poise: 10, sprite: 'stag',
  lore: '曾經是森林之王，在第一個永夜裡被黑暗侵蝕。牠的鹿角上仍掛著褪色的花環。',
  moves: {
    gore: { name: '衝角', intent: 'attackDebuff', dmg: 12, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'exposed', 1, e); } },
    trample: atk('踐踏', 5, 3),
    bellow: { name: '鹿鳴', intent: 'defendBuff', act: async (g, e) => { await g.gainBlock(e, 12, { raw: true }); await g.apply(e, 'might', 2, e); } },
  },
  next: (g, e) => cyc(e, ['trample', 'gore', 'bellow']),
});
// 首領
E('treant', {
  name: '古樹守衛 艾爾德', short: '艾爾德', kind: 'boss', act: 1, hp: [140, 140], poise: 10, sprite: 'treant',
  lore: '「很久很久以前，有一棵老樹守護著整座森林……」這是燈火鎮孩子們最喜歡的床邊故事之一。',
  moves: {
    call: { name: '森林呼喚', intent: 'summon', act: async (g, e) => { const n = 2 - g.minionCount(); for (let i = 0; i < n; i++) await g.summon('sapling', { minion: true, hpMult: 0.6 }); } },
    lash: atk('根鞭', 7, 2),
    root: { name: '紮根', intent: 'defendBuff', act: async (g, e) => { await g.gainBlock(e, 15, { raw: true }); await g.apply(e, 'counter', 3, e); } },
    gather: { name: '匯聚生機', intent: 'charge', act: async (g, e) => { e.mem.charged = true; await g.say(e, '大地啊……借我力量！'); } },
    wrath: atk('森林之怒', 26),
  },
  onBreak: (g, e) => { e.mem.charged = false; },
  next: (g, e) => {
    if (e.chosen.length === 0) return 'call';
    if (e.mem.charged) { e.mem.charged = false; return 'wrath'; }
    if (g.minionCount() === 0 && g.rng.chance(0.5)) return 'call';
    return cyc(e, ['lash', 'root', 'gather']);
  },
});
E('wolfking', {
  name: '蝕月狼王', kind: 'boss', act: 1, hp: [140, 140], poise: 10, sprite: 'wolfking',
  lore: '「……月亮被狼王吞下了一半，所以才會有月蝕喔。」——某本童話書中的一頁。',
  moves: {
    summon: { name: '狼群召喚', intent: 'summon', act: async (g, e) => { const n = Math.min(2, 2 - g.minionCount()); for (let i = 0; i < n; i++) await g.summon('wolf', { minion: true, hpMult: 0.6 }); } },
    rend: { name: '撕裂', intent: 'attackDebuff', dmg: 4, hits: 3, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'bleed', 2, e); } },
    howl: { name: '月嚎', intent: 'buff', act: async (g, e) => { await g.apply(e, 'might', 2, e); for (const x of g.living()) if (x !== e) await g.apply(x, 'might', 1, e); } },
    moonrise: { name: '月升', intent: 'charge', act: async (g, e) => { e.mem.charged = true; await g.say(e, '嗷嗚——！月亮是我的！'); } },
    eclipse: atk('蝕月之牙', 24),
  },
  onBreak: (g, e) => { e.mem.charged = false; },
  next: (g, e) => {
    if (e.chosen.length === 0) return 'summon';
    if (e.mem.charged) { e.mem.charged = false; return 'eclipse'; }
    const k = cyc(e, ['rend', 'howl', 'moonrise', 'rend', 'x']);
    return k === 'x' ? (g.minionCount() < 2 ? 'summon' : 'rend') : k;
  },
});

// ================= 第二幕：沉睡王城 =================
E('skeleton', {
  name: '骷髏兵', kind: 'normal', act: 2, hp: [32, 36], poise: 5, sprite: 'skeleton',
  lore: '王城的守衛，至死都在執勤。他們還在等待一個永遠不會到來的黎明換班。',
  init: async (g, e) => { if (!e.minion) await g.apply(e, 'undead', 1, e); },
  moves: {
    chop: atk('劈砍', 10),
    guard: { name: '架盾', intent: 'attackDefend', dmg: 5, act: async (g, e, m) => { await g.gainBlock(e, 8, { raw: true }); await g.enemyAttack(e, m); } },
  },
  onDeath: async (g, e) => {
    if (e.get('undead') > 0) {
      g.setStatus(e, 'undead', 0);
      e.hp = Math.floor(e.maxHp / 2);
      await g.ui.fx('revive', { unit: e });
      await g.say(e, '喀啦……喀啦……');
      return true;
    }
    return false;
  },
  next: (g, e) => wpick(g, e, [['chop', 55], ['guard', 45]]),
});
E('wisp', {
  name: '鬼火', kind: 'normal', act: 2, hp: [26, 30], poise: 4, sprite: 'wisp',
  lore: '迷失的靈魂化作的藍色火焰。靠近時，會聽見細碎的哭聲。',
  moves: {
    hex: { name: '冥火', intent: 'attackDebuff', dmg: 6, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'burn', 3, e); } },
    flicker: { name: '飄忽', intent: 'defendBuff', act: async (g, e) => { await g.apply(e, 'phase', 1, e); await g.gainBlock(e, 5, { raw: true }); } },
  },
  next: (g, e) => cyc(e, ['hex', 'flicker', 'hex']),
});
E('gargoyle', {
  name: '石像鬼', kind: 'normal', act: 2, hp: [40, 44], poise: 7, sprite: 'gargoyle',
  lore: '王城的石像鬼只在夜裡活動。所以現在，它們再也沒有休息過。',
  init: async (g, e) => { await g.apply(e, 'stoneskin', 4, e); },
  moves: {
    claw: atk('石爪', 12),
    gaze: { name: '石化凝視', intent: 'debuff', act: async (g, e) => { await g.apply(g.player, 'frail', 2, e); await g.apply(g.player, 'weak', 1, e); } },
  },
  next: (g, e) => cyc(e, ['gaze', 'claw', 'claw']),
});
E('mimic', {
  name: '寶箱怪', kind: 'normal', act: 2, hp: [46, 50], poise: 6, sprite: 'mimic', gold: 30,
  lore: '任何寶箱都可能是寶箱怪。任何寶箱怪都可能是寶箱。這是冒險者的第一課。',
  init: async (g, e) => { if (!g.flags.awake) await g.apply(e, 'asleep', 1, e); },
  moves: {
    sleep: { name: '假寐', intent: 'sleep', act: async (g, e) => { await g.say(e, '……（喀噠喀噠）'); } },
    chomp: atk('咬合', 14),
    gulp: { name: '吞噬', intent: 'attackBuff', dmg: 7, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(e, 'might', 2, e); } },
  },
  on: {
    damaged: async (g, e, ev) => {
      if (ev.unit === e && e.alive && e.get('asleep') > 0) {
        g.setStatus(e, 'asleep', 0);
        e.moveKey = 'chomp';
        await g.say(e, '嘎喀！！');
        g.ui.update();
      }
    },
  },
  next: (g, e) => (e.get('asleep') > 0 ? 'sleep' : cyc(e, ['chomp', 'gulp'])),
});
E('hexer', {
  name: '詛咒術士', kind: 'normal', act: 2, hp: [36, 40], poise: 5, sprite: 'hexer',
  lore: '侍奉黑暗的術士。他們相信永夜是神明的恩賜。',
  moves: {
    curse: { name: '詛咒', intent: 'debuff', act: async (g, e) => { await g.addCards('s_ash', 2, 'draw'); } },
    bolt: atk('暗影彈', 10),
    ritual: { name: '黑暗儀式', intent: 'buff', act: async (g, e) => { for (const x of g.living()) await g.apply(x, 'might', 2, e); } },
  },
  next: (g, e) => cyc(e, ['curse', 'bolt', 'ritual', 'bolt']),
});
E('bat', {
  name: '吸血蝠', kind: 'normal', act: 2, hp: [18, 22], poise: 3, sprite: 'bat',
  lore: '吸血蝠成群結隊。據說伯爵會用笛聲召喚牠們。',
  moves: {
    drain: { name: '吸血', intent: 'attackBuff', dmg: 5, act: async (g, e, m) => { const r = await g.enemyAttack(e, m); if (r && r.hpLoss > 0) await g.heal(e, r.hpLoss); } },
    swoop: atk('俯衝', 3, 2),
  },
  next: (g, e) => wpick(g, e, [['drain', 50], ['swoop', 50]]),
});
// 精英
E('deathknight', {
  name: '亡靈騎士', kind: 'elite', act: 2, hp: [140, 146], poise: 12, sprite: 'deathknight',
  lore: '破曉騎士團的叛徒——或者說，第一個在永夜中倒下的騎士。他的盔甲上，還刻著騎士團的晨星紋章。',
  moves: {
    aura: { name: '黑暗光環', intent: 'debuff', act: async (g, e) => { await g.apply(g.player, 'weak', 2, e); await g.apply(g.player, 'frail', 2, e); } },
    cleave: atk('死亡斬', 20),
    rush: atk('死亡衝鋒', 10, 2),
    darkshield: { name: '黑盾', intent: 'defendBuff', act: async (g, e) => { await g.gainBlock(e, 15, { raw: true }); await g.apply(e, 'might', 2, e); } },
  },
  next: (g, e) => (e.chosen.length === 0 ? 'aura' : cyc(e, ['cleave', 'rush', 'darkshield', 'cleave', 'aura'])),
});
E('tome', {
  name: '禁書', kind: 'elite', act: 2, hp: [110, 116], poise: 10, sprite: 'tome',
  lore: '一本會自己翻頁的書。書頁上的字跡……和燈火鎮說書人的筆跡一模一樣。',
  moves: {
    pages: atk('書頁風暴', 4, 4),
    rewrite: { name: '篡改', intent: 'debuff', act: async (g, e) => { await g.addCards('s_blank', 1, 'hand'); await g.addCards('s_blank', 1, 'draw'); await g.say(e, '這一段……不該這樣寫。'); } },
    chant: { name: '唸咒', intent: 'defendBuff', act: async (g, e) => { await g.gainBlock(e, 12, { raw: true }); await g.apply(e, 'might', 2, e); } },
  },
  next: (g, e) => cyc(e, ['pages', 'rewrite', 'chant', 'pages']),
});
E('vampire', {
  name: '吸血鬼伯爵', kind: 'elite', act: 2, hp: [120, 126], poise: 10, sprite: 'vampire',
  lore: '伯爵很滿意永夜。他說：「終於不用再躲太陽了。」',
  moves: {
    bats: { name: '蝙蝠化', intent: 'summon', act: async (g, e) => { const n = 2 - g.minionCount(); for (let i = 0; i < n; i++) await g.summon('bat', { minion: true }); } },
    bite: { name: '血之契', intent: 'attackBuff', dmg: 12, act: async (g, e, m) => { const r = await g.enemyAttack(e, m); if (r && r.hpLoss > 0) await g.heal(e, r.hpLoss); } },
    storm: { name: '鮮血風暴', intent: 'attackDebuff', dmg: 6, hits: 3, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'bleed', 2, e); } },
  },
  next: (g, e) => {
    if (e.chosen.length === 0) return 'bats';
    const k = cyc(e, ['bite', 'storm', 'bite', 'x']);
    return k === 'x' ? (g.minionCount() < 2 ? 'bats' : 'storm') : k;
  },
});
// 首領
E('hollowking', {
  name: '空殼國王', kind: 'boss', act: 2, hp: [280, 280], poise: 14, sprite: 'hollowking',
  lore: '「國王的王冠裡空無一物，因為他把心交給了王國。」——說書人的故事《空殼國王》。',
  moves: {
    command: { name: '號令', intent: 'summon', act: async (g, e) => { const n = 2 - g.minionCount(); for (let i = 0; i < n; i++) await g.summon('skeleton', { minion: true, hpMult: 0.6 }); await g.say(e, '衛兵！'); } },
    sword: atk('王之劍', 16),
    decree: { name: '王權', intent: 'defendBuff', act: async (g, e) => { for (const x of g.living()) await g.gainBlock(x, 15, { raw: true }); await g.apply(e, 'might', 2, e); } },
    raise: { name: '舉劍', intent: 'charge', act: async (g, e) => { e.mem.charged = true; await g.say(e, '跪下。'); } },
    execution: atk('處刑', 34),
  },
  onBreak: (g, e) => { e.mem.charged = false; },
  on: {
    damaged: async (g, e, ev) => {
      if (ev.unit === e && e.alive && !e.mem.p2 && e.hp <= e.maxHp / 2) {
        e.mem.p2 = true;
        await g.say(e, '王國……不會……陷落！');
        await g.apply(e, 'might', 2, e);
        e.poiseMax += 4;
        e.mem.ci = 0;
      }
    },
  },
  next: (g, e) => {
    if (e.chosen.length === 0) return 'command';
    if (e.mem.charged) { e.mem.charged = false; return 'execution'; }
    if (e.mem.p2) { const k = cyc(e, ['sword', 'decree', 'raise', 'x']); return k === 'x' ? (g.minionCount() === 0 ? 'command' : 'sword') : k; }
    const k = cyc(e, ['sword', 'decree', 'raise', 'x']);
    return k === 'x' ? (g.minionCount() === 0 ? 'command' : 'sword') : k;
  },
});
E('golem', {
  name: '鏽蝕魔像', kind: 'boss', act: 2, hp: [300, 300], poise: 16, sprite: 'golem',
  lore: '古代矮人鍛造的守衛。它的熔爐需要燃料——它燃燒的，是被偷走的白晝。',
  moves: {
    punch: atk('鐵拳', 15),
    steam: { name: '蒸汽', intent: 'defend', act: async (g, e) => { await g.gainBlock(e, 20, { raw: true }); } },
    heat1: { name: '過熱', intent: 'charge', act: async (g, e) => { e.mem.charge = 1; await g.say(e, '（熔爐溫度上升中……）'); } },
    heat2: { name: '熔爐臨界', intent: 'charge', act: async (g, e) => { e.mem.charge = 2; await g.say(e, '（警告：熔爐即將爆發）'); } },
    furnace: atk('熔爐爆發', 45),
    slam: atk('雙拳重擊', 9, 2),
  },
  onBreak: (g, e) => { e.mem.charge = 0; },
  next: (g, e) => {
    if (e.mem.charge === 2) { e.mem.charge = 0; return 'furnace'; }
    if (e.mem.charge === 1 && e.history[e.history.length - 1] === 'heat1') return 'heat2';
    e.mem.charge = 0;
    return cyc(e, ['punch', 'steam', 'slam', 'heat1']);
  },
});

// ================= 第三幕：星辰天頂 =================
E('starling', {
  name: '星靈', kind: 'normal', act: 3, hp: [40, 45], poise: 6, sprite: 'starling',
  lore: '星辰的碎屑凝聚而成的小精靈。它們會為守護者唱歌。',
  moves: {
    beam: atk('星光', 9),
    bless: { name: '祝福', intent: 'buff', act: async (g, e) => { const t = g.rng.pick(g.living()) || e; await g.apply(t, 'might', 2, e); await g.gainBlock(t, 8, { raw: true }); } },
  },
  next: (g, e) => wpick(g, e, [['beam', 60], ['bless', 40]]),
});
E('voideye', {
  name: '虛空之眼', kind: 'normal', act: 3, hp: [50, 55], poise: 6, sprite: 'voideye',
  lore: '凝視深淵的人，深淵也在凝視他。它最喜歡吸走你的力氣。',
  moves: {
    gaze: { name: '凝視深淵', intent: 'debuff', act: async (g, e) => { await g.apply(g.player, 'drained', 1, e); await g.apply(g.player, 'weak', 1, e); } },
    ray: atk('虛空射線', 14),
  },
  next: (g, e) => cyc(e, ['gaze', 'ray', 'ray']),
});
E('drakin', {
  name: '龍裔戰士', kind: 'normal', act: 3, hp: [60, 66], poise: 7, sprite: 'drakin',
  lore: '龍的後裔，以侍奉吞日龍為榮。牠們的吐息帶著太陽的餘溫。',
  moves: {
    breath: { name: '龍息', intent: 'attackDebuff', dmg: 8, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'burn', 3, e); } },
    axe: atk('戰斧', 18),
    scales: { name: '鱗甲', intent: 'defend', act: async (g, e) => { await g.gainBlock(e, 15, { raw: true }); } },
  },
  next: (g, e) => cyc(e, ['breath', 'axe', 'scales']),
});
E('clockwork', {
  name: '發條哨兵', kind: 'normal', act: 3, hp: [55, 58], poise: 7, sprite: 'clockwork',
  lore: '它的齒輪永遠轉向同一個方向。上弦、揮鋸、重錘——從不出錯。',
  moves: {
    wind: { name: '上弦', intent: 'defend', act: async (g, e) => { await g.gainBlock(e, 12, { raw: true }); } },
    saw: atk('齒輪鋸', 7, 2),
    hammer: atk('重錘', 20),
  },
  next: (g, e) => cyc(e, ['wind', 'saw', 'hammer']),
});
E('shadow', {
  name: '影之鏡像', kind: 'normal', act: 3, hp: [45, 48], poise: 6, sprite: '@shadow',
  lore: '你的影子。在沒有太陽的世界裡，影子終於自由了。',
  moves: {
    mimic: { name: '模仿', intent: 'attack', dmg: (g) => Math.max(6, Math.min(25, g.lastCardDamage || 6)) },
    stab: atk('影刺', 10),
    fade: { name: '隱沒', intent: 'buff', act: async (g, e) => { await g.apply(e, 'dodge', 1, e); } },
  },
  next: (g, e) => cyc(e, ['stab', 'mimic', 'fade', 'mimic']),
});
// 精英
E('chimera', {
  name: '奇美拉', kind: 'elite', act: 3, hp: [200, 206], poise: 14, sprite: 'chimera',
  lore: '三個頭，三種脾氣。獅頭想咬你，羊頭想撞你，蛇頭……只想讓你難受。',
  moves: {
    snake: { name: '蛇毒', intent: 'attackDebuff', dmg: 6, hits: 2, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'weak', 2, e); await g.apply(g.player, 'frail', 2, e); } },
    lion: atk('獅咬', 22),
    goat: { name: '羊角', intent: 'defendBuff', act: async (g, e) => { await g.apply(e, 'might', 3, e); await g.gainBlock(e, 15, { raw: true }); } },
  },
  next: (g, e) => cyc(e, ['snake', 'lion', 'goat', 'lion']),
});
E('warden', {
  name: '星之守衛', kind: 'elite', act: 3, hp: [180, 186], poise: 14, sprite: 'warden',
  lore: '天頂的守門人。它的盾上刻著一行字：「此門之後，故事終結。」',
  init: async (g, e) => { await g.apply(e, 'shieldAura', 6, e); },
  moves: {
    shield: { name: '星盾', intent: 'defend', act: async (g, e) => { for (const x of g.living()) await g.gainBlock(x, 20, { raw: true }); } },
    burst: atk('星爆', 9, 3),
    judge: atk('審判', 26),
  },
  next: (g, e) => cyc(e, ['shield', 'burst', 'judge']),
});
// 首領
E('dragon', {
  name: '吞日龍 索拉克', short: '索拉克', kind: 'boss', act: 3, hp: [460, 460], poise: 18, sprite: 'dragon',
  lore: '吞下太陽的巨龍。據說牠的肚子裡至今仍閃耀著白晝的光。',
  moves: {
    claw: atk('龍爪', 13, 2),
    breath: { name: '灼熱吐息', intent: 'attackDebuff', dmg: 12, act: async (g, e, m) => { await g.enemyAttack(e, m); await g.apply(g.player, 'burn', 4, e); } },
    scales: { name: '龍鱗', intent: 'defendBuff', act: async (g, e) => { await g.gainBlock(e, 25, { raw: true }); await g.apply(e, 'might', 2, e); } },
    devour: { name: '吞噬', intent: 'charge', act: async (g, e) => { e.mem.charged = true; await g.say(e, '……你們會像太陽一樣，被我吞下。'); } },
    eclipse: atk('日蝕', 48),
  },
  onBreak: (g, e) => { e.mem.charged = false; },
  on: {
    damaged: async (g, e, ev) => {
      if (ev.unit === e && e.alive && !e.mem.p2 && e.hp <= e.maxHp / 2) {
        e.mem.p2 = true;
        await g.say(e, '……牠腹中的光，正在甦醒！');
        await g.apply(e, 'might', 3, e);
        e.poiseMax += 4;
        e.mem.ci = 0;
      }
    },
  },
  next: (g, e) => {
    if (e.mem.charged) { e.mem.charged = false; return 'eclipse'; }
    if (e.mem.p2) return cyc(e, ['breath', 'claw', 'devour']);
    return cyc(e, ['claw', 'breath', 'scales', 'devour']);
  },
});

// ================= 第四幕：最後一頁 =================
E('phantom', {
  name: '遺忘的幻影', kind: 'normal', act: 4, hp: [36, 40], poise: 5, sprite: 'phantom', soul: null,
  lore: '被遺忘的故事角色們，徘徊在最後一頁的邊緣。',
  moves: {
    strike: atk('殘影之擊', 10),
    wail: { name: '哀鳴', intent: 'debuff', act: async (g, e) => { await g.apply(g.player, 'weak', 1, e); } },
  },
  next: (g, e) => cyc(e, ['strike', 'wail', 'strike']),
});
E('endlessnight', {
  name: '無盡之夜', kind: 'boss', act: 4, hp: [600, 600], poise: 20, sprite: 'endlessnight',
  lore: '一個不願結束的故事。',
  moves: {
    shade: atk('終章之影', 20, 2),
    rewrite: { name: '改寫', intent: 'debuff', act: async (g, e) => {
      const victims = g.rng.shuffle(g.hand.slice()).slice(0, 2);
      for (const v of victims) await g.exhaust(v);
      await g.addCards('s_blank', victims.length || 1, 'hand');
      await g.say(e, '這段故事，我重新寫過了。');
    } },
    longnight: { name: '長夜', intent: 'debuff', act: async (g, e) => { await g.apply(g.player, 'longNight', 1, e); await g.apply(g.player, 'weak', 2, e); } },
    memories: { name: '遺忘的故事', intent: 'summon', act: async (g, e) => { const n = 2 - g.minionCount(); for (let i = 0; i < n; i++) await g.summon('phantom', { minion: true }); } },
    retell: { name: '重述', intent: 'buff', act: async (g, e) => { await g.heal(e, 40); await g.gainBlock(e, 20, { raw: true }); await g.say(e, '不，故事不是這樣的……重來。'); } },
    dusk: { name: '黃昏', intent: 'charge', act: async (g, e) => { e.mem.charged = true; await g.say(e, '讓夜晚……永遠不要結束。'); } },
    nightfall: atk('永夜降臨', 70),
  },
  onBreak: (g, e) => { e.mem.charged = false; },
  on: {
    damaged: async (g, e, ev) => {
      if (ev.unit !== e || !e.alive) return;
      if (!e.mem.p2 && e.hp <= e.maxHp * 0.66) { e.mem.p2 = true; e.mem.ci = 0; await g.say(e, '你以為翻到最後一頁，故事就會結束嗎？'); }
      if (!e.mem.p3 && e.hp <= e.maxHp * 0.33) { e.mem.p3 = true; e.mem.ci = 0; e.poiseMax += 4; await g.apply(e, 'might', 4, e); await g.say(e, '……莉亞。爸爸只是……不想說再見。'); }
    },
  },
  next: (g, e) => {
    if (e.mem.charged) { e.mem.charged = false; return 'nightfall'; }
    if (e.mem.p3) return cyc(e, ['shade', 'dusk', 'longnight']);
    if (e.mem.p2) {
      const k = cyc(e, ['shade', 'memories', 'retell', 'dusk', 'rewrite']);
      if (k === 'retell') { if (e.mem.retold) return 'shade'; e.mem.retold = true; }
      return k;
    }
    return cyc(e, ['shade', 'rewrite', 'longnight', 'shade', 'memories']);
  },
});

// ================= 幕資料 =================
export const ACTS = {
  1: {
    name: '第一幕', title: '低語森林', bg: 'forest', music: 'forest',
    easy: [['slime', 'slime'], ['shroom', 'slime'], ['goblin'], ['wolf']],
    hard: [['slime', 'slime', 'shroom'], ['wolf', 'wolf'], ['goblin', 'owl'], ['sapling', 'shroom'], ['owl', 'owl'], ['goblin', 'goblin'], ['sapling', 'slime']],
    elites: [['ogre'], ['mothershroom'], ['stag']],
    bosses: ['treant', 'wolfking'],
  },
  2: {
    name: '第二幕', title: '沉睡王城', bg: 'castle', music: 'castle',
    easy: [['skeleton'], ['wisp', 'wisp'], ['bat', 'bat', 'bat'], ['gargoyle']],
    hard: [['skeleton', 'skeleton'], ['hexer', 'skeleton'], ['gargoyle', 'wisp'], ['mimic'], ['bat', 'bat', 'hexer'], ['wisp', 'wisp', 'wisp'], ['gargoyle', 'bat', 'bat']],
    elites: [['deathknight'], ['tome'], ['vampire']],
    bosses: ['hollowking', 'golem'],
  },
  3: {
    name: '第三幕', title: '星辰天頂', bg: 'stars', music: 'stars',
    easy: [['starling', 'starling'], ['voideye'], ['drakin'], ['clockwork']],
    hard: [['drakin', 'starling'], ['voideye', 'voideye'], ['clockwork', 'shadow'], ['shadow', 'shadow'], ['drakin', 'voideye'], ['starling', 'starling', 'starling'], ['clockwork', 'clockwork']],
    elites: [['chimera'], ['warden', 'starling', 'starling']],
    bosses: ['dragon'],
  },
  4: {
    name: '終幕', title: '最後一頁', bg: 'void', music: 'final',
    easy: [], hard: [], elites: [], bosses: ['endlessnight'],
  },
};

export const INTENT_NAMES = {
  attack: '攻擊', defend: '防禦', buff: '強化', debuff: '削弱', attackDebuff: '攻擊並削弱', attackDefend: '攻擊並防禦',
  attackBuff: '攻擊並強化', defendBuff: '防禦並強化', summon: '召喚', charge: '蓄力中！', sleep: '沉睡', unknown: '未知',
  heal: '治療', stun: '暈眩',
};
