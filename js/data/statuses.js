// 狀態效果定義
// hooks: (g, owner, stacks, ev)
// dur: 持續回合型，於擁有者回合結束時 -1
export const STATUS = {
  might: {
    name: '力量', glyph: '力', color: 'red', type: 'buff', canNeg: true,
    desc: (n) => (n >= 0 ? `每次攻擊命中的傷害 +${n}。` : `每次攻擊命中的傷害 ${n}。`),
  },
  guard: {
    name: '堅守', glyph: '守', color: 'blue', type: 'buff', canNeg: true,
    desc: (n) => `從卡牌獲得的護甲 ${n >= 0 ? '+' : ''}${n}。`,
  },
  weak: {
    name: '虛弱', glyph: '弱', color: 'grey', type: 'debuff', dur: true,
    desc: (n) => `造成的攻擊傷害減少 25%。剩餘 ${n} 回合。`,
  },
  exposed: {
    name: '破綻', glyph: '綻', color: 'pink', type: 'debuff', dur: true,
    desc: (n) => `受到的攻擊傷害增加 50%。剩餘 ${n} 回合。`,
  },
  frail: {
    name: '脆弱', glyph: '脆', color: 'brown', type: 'debuff', dur: true,
    desc: (n) => `從卡牌獲得的護甲減少 25%。剩餘 ${n} 回合。`,
  },
  burn: {
    name: '灼燒', glyph: '燃', color: 'orange', type: 'debuff',
    desc: (n) => `回合結束時失去 ${n} 點生命，然後層數 -1。`,
    hooks: {
      turnEnd: async (g, u, n, ev) => {
        if (ev.unit !== u || !u.alive) return;
        await g.loseHp(u, n, { kind: 'burn' });
        const eternal = !u.isPlayer && g.player.get('k_oath') > 0;
        if (!eternal && u.alive) g.addStatus(u, 'burn', -1);
      },
    },
  },
  bleed: {
    name: '出血', glyph: '血', color: 'crimson', type: 'debuff',
    desc: (n) => `每次受到攻擊命中時，額外失去 ${n} 點生命。回合結束時層數減半。`,
    hooks: {
      turnEnd: async (g, u, n, ev) => {
        if (ev.unit !== u) return;
        if (!u.isPlayer && g.player.get('r_bloodmoon') > 0) return;
        g.setStatus(u, 'bleed', Math.floor(n / 2));
      },
    },
  },
  stun: {
    name: '暈眩', glyph: '暈', color: 'yellow', type: 'debuff',
    desc: () => '架勢被擊破！跳過下一次行動。',
  },
  steady: {
    name: '穩固', glyph: '穩', color: 'grey', type: 'buff',
    desc: () => '剛從暈眩中恢復，這段期間架勢無法被削減。',
  },
  thorns: {
    name: '荊棘', glyph: '棘', color: 'green', type: 'buff',
    desc: (n) => `受到攻擊命中時，對攻擊者造成 ${n} 點傷害。`,
  },
  counter: {
    name: '反擊', glyph: '反', color: 'orange', type: 'buff',
    desc: (n) => `直到你的下回合，受到攻擊命中時對攻擊者造成 ${n} 點傷害。`,
    hooks: {
      turnStart: async (g, u, n, ev) => { if (ev.unit === u) g.setStatus(u, 'counter', 0); },
    },
  },
  regen: {
    name: '再生', glyph: '生', color: 'green', type: 'buff',
    desc: (n) => `回合結束時回復 ${n} 點生命，然後層數 -1。`,
    hooks: {
      turnEnd: async (g, u, n, ev) => {
        if (ev.unit !== u || !u.alive) return;
        await g.heal(u, n);
        g.addStatus(u, 'regen', -1);
      },
    },
  },
  ward: {
    name: '屏障', glyph: '障', color: 'cyan', type: 'buff',
    desc: (n) => `抵銷接下來 ${n} 次減益效果。`,
  },
  dodge: {
    name: '閃避', glyph: '閃', color: 'cyan', type: 'buff',
    desc: (n) => `完全閃避接下來 ${n} 次攻擊命中。`,
  },
  ember: {
    name: '餘燼', glyph: '燼', color: 'orange', type: 'buff',
    desc: (n) => `騎士劍中的火種，可被特定卡牌消耗以強化效果。目前 ${n} 層。`,
  },
  arcana: {
    name: '魔力', glyph: '魔', color: 'blue', type: 'buff', canNeg: true,
    desc: (n) => `元素反應的傷害 +${n}。`,
  },
  mightTemp: {
    name: '暫時力量', glyph: '勇', color: 'red', type: 'buff',
    desc: (n) => `回合結束時失去 ${n} 點力量。`,
    hooks: {
      turnEnd: async (g, u, n, ev) => {
        if (ev.unit !== u) return;
        g.addStatus(u, 'might', -n);
        g.setStatus(u, 'mightTemp', 0);
      },
    },
  },
  phase: {
    name: '虛化', glyph: '虛', color: 'cyan', type: 'buff', dur: true,
    desc: (n) => `受到的所有傷害減半。剩餘 ${n} 回合。`,
  },
  stoneskin: {
    name: '石膚', glyph: '石', color: 'grey', type: 'buff',
    desc: (n) => `回合結束時獲得 ${n} 點護甲。`,
    hooks: {
      turnEnd: async (g, u, n, ev) => { if (ev.unit === u && u.alive) await g.gainBlock(u, n, { raw: true }); },
    },
  },
  knifeBonus: {
    name: '鋒利', glyph: '鋒', color: 'grey', type: 'buff',
    desc: (n) => `飛刀傷害 +${n}。`,
  },
  energized: {
    name: '充能', glyph: '能', color: 'yellow', type: 'buff',
    desc: (n) => `下回合開始時額外獲得 ${n} 點能量。`,
  },
  drawUp: {
    name: '預備', glyph: '備', color: 'blue', type: 'buff',
    desc: (n) => `下回合多抽 ${n} 張牌。`,
  },
  drained: {
    name: '虛脫', glyph: '竭', color: 'purple', type: 'debuff',
    desc: (n) => `下回合少獲得 ${n} 點能量。`,
  },
  echo: {
    name: '回響', glyph: '響', color: 'cyan', type: 'buff',
    desc: (n) => `接下來 ${n} 張牌會打出兩次。`,
  },
  cloneAtk: {
    name: '影分身', glyph: '影', color: 'purple', type: 'buff',
    desc: (n) => `接下來 ${n} 張攻擊牌會額外打出一次。`,
  },
  nextBlock: {
    name: '延遲護甲', glyph: '盾', color: 'blue', type: 'buff',
    desc: (n) => `下回合開始時獲得 ${n} 點護甲。`,
    hooks: {
      turnStart: async (g, u, n, ev) => {
        if (ev.unit !== u) return;
        g.setStatus(u, 'nextBlock', 0);
        await g.gainBlock(u, n, { raw: true });
      },
    },
  },
  reactBonus: {
    name: '元素共鳴', glyph: '鳴', color: 'blue', type: 'buff',
    desc: (n) => `本回合元素反應傷害 +${n}。`,
    hooks: {
      turnEnd: async (g, u, n, ev) => { if (ev.unit === u) g.setStatus(u, 'reactBonus', 0); },
    },
  },
  vigor: {
    name: '蓄勢', glyph: '勢', color: 'red', type: 'buff',
    desc: (n) => `下一張攻擊牌每次命中的傷害 +${n}。`,
  },
  undead: {
    name: '不死', glyph: '骨', color: 'grey', type: 'buff',
    desc: () => '第一次死亡時，會以一半生命重新站起。',
  },
  asleep: {
    name: '沉睡', glyph: '睡', color: 'grey', type: 'neutral',
    desc: () => '正在沉睡。受到傷害時會驚醒。',
  },
  longNight: {
    name: '長夜', glyph: '夜', color: 'purple', type: 'debuff', dur: true,
    desc: (n) => `所有卡牌費用 +1。剩餘 ${n} 回合。`,
  },
  rage: {
    name: '憤怒', glyph: '怒', color: 'red', type: 'buff',
    desc: (n) => `每當受到攻擊，獲得 ${n} 點力量。`,
  },
  shieldAura: {
    name: '星之庇護', glyph: '護', color: 'yellow', type: 'buff',
    desc: (n) => `回合結束時，為所有同伴提供 ${n} 點護甲。`,
    hooks: {
      turnEnd: async (g, u, n, ev) => {
        if (ev.unit !== u || !u.alive) return;
        for (const e of g.living()) if (e !== u) await g.gainBlock(e, n, { raw: true });
      },
    },
  },
};

export function statusDef(id) {
  return STATUS[id];
}
