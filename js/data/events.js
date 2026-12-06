// 奇遇事件
// start(ctx) -> page; page = { text, options: [{ label, hint, disabled, go: async ctx => page|undefined }] }
export const EVENTS = {};
const EV = (id, d) => { d.id = id; EVENTS[id] = d; };
const leave = (label = '離開') => ({ label });
const end = (text, label = '繼續前進') => ({ text, options: [{ label }] });
const heroCall = (ctx) => ({ knight: '騎士小姐', mage: '小法師', rogue: '盜賊小姐' }[ctx.hero] || '旅人');

// ================= 第一幕 =================
EV('fairyring', {
  name: '精靈之環', acts: [1], art: 'fairy',
  start: (ctx) => ({
    text: '林間空地上，一圈發光的蘑菇圍成了完美的圓。圓心裡，幾個小小的光點正在跳舞。\n\n「人類！人類！要跟我們一起跳舞嗎？」',
    options: [
      { label: '一起跳舞', hint: `回復 ${Math.floor(ctx.run.maxHp * 0.25)} 點生命`, go: async (c) => {
        c.heal(Math.floor(c.run.maxHp * 0.25));
        return end('你跳了一整晚……還是說，只跳了一下下？\n沒有太陽，誰也說不準。\n\n你覺得身體輕盈了許多。');
      } },
      { label: '許下願望', hint: '獲得 1 張隨機稀有卡；獲得詛咒「遺憾」', go: async (c) => {
        const id = c.randomCard(['rare']);
        c.addCard(id);
        c.addCard('c_regret');
        return end('精靈們咯咯笑著答應了你的願望。\n\n「但是呀，願望總要付出一點什麼喔。」');
      } },
      leave(),
    ],
  }),
});

EV('shrine', {
  name: '遺忘的神龕', acts: [1, 2], art: 'shrine',
  start: (ctx) => ({
    text: '樹根糾纏的石龕裡，供奉著一尊面目模糊的女神像。\n祭壇上散落著幾枚生鏽的硬幣，那是很久以前的旅人留下的。',
    options: [
      { label: '祈禱', hint: '升級 1 張牌', go: async (c) => {
        const card = await c.pickDeck({ prompt: '選擇 1 張牌升級', filter: 'upgradable' });
        if (card) c.upgrade(card.uid);
        return end('女神像的眼睛似乎亮了一瞬。\n你感到手中的力量變得更加清晰。');
      } },
      { label: '拿走硬幣', hint: '獲得 65 金幣；獲得詛咒「恐懼」', go: async (c) => {
        c.gold(65);
        c.addCard('c_dread');
        return end('硬幣冰冷得刺骨。\n轉身離開時，你總覺得背後有一道視線。');
      } },
      leave(),
    ],
  }),
});

EV('oldknight', {
  name: '受傷的騎士', acts: [1], art: 'oldknight',
  start: (ctx) => {
    const lena = ctx.hero === 'knight';
    return {
      text: lena
        ? '一名身穿破曉騎士團盔甲的老騎士靠在樹下，腹部的傷口還在滲血。\n\n他抬起頭，愣住了：「蕾娜……？妳還活著……騎士團的大家，都以為妳……」'
        : '一名身穿破曉騎士團盔甲的老騎士靠在樹下，腹部的傷口還在滲血。\n\n「年輕人……你也是要去塔裡的嗎？」',
      options: [
        { label: '花 30 金幣替他治療', hint: '獲得遺物「騎士的護身符」', disabled: ctx.run.gold < 30 ? '金幣不足' : null, go: async (c) => {
          c.gold(-30);
          c.addRelic('knightcharm');
          return end(lena
            ? '你熟練地替他包紮。他看著妳，眼眶泛紅。\n\n「第一夜那天，守門的人是妳……我知道妳一直在責怪自己。不是妳的錯，蕾娜。」\n\n他把護身符塞進妳手裡。'
            : '他把一枚護身符塞進你手裡：\n「騎士團的人……就該互相照應。雖然你不是騎士，但你有騎士的心。」');
        } },
        { label: '聆聽他的故事', hint: '升級 1 張隨機攻擊牌', go: async (c) => {
          const ups = c.upgradeRandom(1, 'attack');
          return end('「第一個永夜……塔從地底升起時，我們騎士團就在山腳下。」\n「太陽像被什麼東西吞了下去。不是龍……龍是後來才出現的。」\n「在那之前，我聽見了一個聲音。像是有人……在念故事。」' + (ups.length ? `\n\n（${ups[0]} 獲得升級）` : ''));
        } },
        leave(),
      ],
    };
  },
});

EV('catmerchant', {
  name: '迷路的貓商人', acts: [1, 2, 3], art: 'cat',
  start: (ctx) => ({
    text: '一隻背著巨大背包的黑貓擋住了去路。\n\n「喵！客人！本店今日特價，神秘福袋只要 40 金幣喵！」',
    options: [
      { label: '買神秘福袋', hint: '花費 40 金幣：獲得 1 瓶藥水與 1 張無色卡', disabled: ctx.run.gold < 40 ? '金幣不足' : null, go: async (c) => {
        c.gold(-40);
        const p = c.randomPotion();
        const card = c.randomNeutral();
        c.addCard(card);
        return end(`袋子裡有：一瓶${p ? '藥水' : '……空瓶子'}、一張卡片，還有一根貓毛。\n\n「謝謝惠顧喵～」`);
      } },
      { label: '摸摸貓', hint: '回復 8 點生命', go: async (c) => {
        c.heal(8);
        return end('貓商人發出滿足的呼嚕聲。\n\n「這次免費喵。下次記得來店裡消費喵。」');
      } },
      leave(),
    ],
  }),
});

EV('lostgirl', {
  name: '提燈的小女孩', acts: [1], art: 'lia', weight: 2,
  start: (ctx) => ({
    text: `森林深處，一個提著小燈籠的女孩蹲在路邊。\n她抬起頭：「${heroCall(ctx)}，你有看到太陽嗎？爸爸說，太陽明天就會出來了。」\n\n她的燈籠裡沒有火，卻發著微弱的光。`,
    options: [
      { label: '陪她等一會兒', hint: '回復 12 點生命' + (ctx.hasPage(1) ? '' : '；獲得書頁'), go: async (c) => {
        c.heal(12);
        const p = c.findPage(1);
        return end('你們並肩坐著，看著永遠不會亮的天空。女孩哼起一首歌：\n「睡吧，睡吧，明天太陽會升起……」\n\n等你回過神時，她已經不見了。' + (p ? '\n地上只留下一張摺起來的紙。' : ''));
      } },
      { label: '送她回家', hint: '獲得遺物「莉亞的髮帶」' + (ctx.hasPage(1) ? '' : '；獲得書頁'), go: async (c) => {
        c.addRelic('ribbon');
        c.findPage(1);
        return end('「家？我家在燈火鎮。可是爸爸不讓我出門……他說外面太黑了。」\n\n她把頭上的紅髮帶解下來給你：\n「這個先借你，等太陽出來再還我喔。我叫莉亞！」\n\n話一說完，她就像燭火一樣，靜靜地熄滅了。');
      } },
    ],
  }),
});

EV('goblincamp', {
  name: '哥布林營地', acts: [1], art: 'goblin',
  start: () => ({
    text: '幾隻哥布林圍著營火，正興高采烈地分贓。\n牠們沒有發現你。贓物堆裡閃著金光。',
    options: [
      { label: '突襲營地', hint: '戰鬥：額外獲得 40 金幣', go: async (c) => c.fight(['goblin', 'goblin', 'goblin'], { bonusGold: 40 }) },
      { label: '偷偷摸走一點', hint: '50%：獲得 60 金幣；50%：被發現並戰鬥', go: async (c) => {
        if (c.rng.chance(0.5)) { c.gold(60); return end('你屏住呼吸，摸走了一袋金幣。\n哥布林們還在為誰拿最大塊的肉吵架。'); }
        return { text: '「嘎！有小偷！」\n一根棒子朝你的頭飛了過來。', options: [{ label: '戰鬥！', go: async (cc) => cc.fight(['goblin', 'goblin']) }] };
      } },
      leave('悄悄離開'),
    ],
  }),
});

// ================= 第二幕 =================
EV('library', {
  name: '沉睡圖書館', acts: [2], art: 'books', weight: 2,
  start: (ctx) => ({
    text: '一座被時間遺忘的圖書館。\n書架高聳入黑暗，書頁在無風中自己翻動，發出沙沙聲。\n\n最深處的一個書架上，擺著一本手寫的筆記，封面寫著：《給莉亞的故事》。',
    options: [
      { label: '閱讀魔法書', hint: '從 3 張卡中選 1 張加入牌組', go: async (c) => {
        const opts = [0, 1, 2].map(() => ({ id: c.randomCard(['uncommon', 'rare']), up: false }));
        const pick = await c.chooseCard(opts);
        if (pick) c.addCard(pick.id, pick.up);
        return end('書頁上的知識如流水般湧入腦海。');
      } },
      { label: '取下那本筆記', hint: '失去 6 點生命' + (ctx.hasPage(3) ? '' : '；獲得書頁'), go: async (c) => {
        c.damage(6);
        c.findPage(3);
        return end('你一碰到筆記，整排書架就轟然倒下。\n你從書堆裡爬出來，手中緊緊抓著一張撕下的書頁。\n\n筆跡很熟悉——燈火鎮的布告欄上，到處都是這種字。');
      } },
      leave(),
    ],
  }),
});

EV('ghostsmith', {
  name: '幽靈鐵匠', acts: [2], art: 'smith',
  start: () => ({
    text: '鐵砧旁站著一個半透明的矮人，正對著空氣揮錘。\n\n「客人？好久沒有客人了！自從太陽不見之後，連熔爐都懶得燒了。」\n「來吧！我的錘子還沒生鏽呢！」',
    options: [
      { label: '請他鍛造', hint: '隨機升級 2 張牌', go: async (c) => {
        const ups = c.upgradeRandom(2);
        return end(`叮！叮！叮！\n幽靈鐵匠滿意地吹了吹錘子。\n\n${ups.length ? `（${ups.join('、')} 獲得升級）` : '（但你的牌已經都升級過了）'}`);
      } },
      { label: '請他重鑄', hint: '變換 1 張牌', go: async (c) => {
        const card = await c.pickDeck({ prompt: '選擇 1 張牌重鑄', filter: 'any' });
        if (card) c.transform(card.uid);
        return end('「重鑄就是讓它變成它本來就該成為的樣子！」\n雖然你不太懂他的意思。');
      } },
      leave(),
    ],
  }),
});

EV('fountain', {
  name: '古老噴泉', acts: [2], art: 'fountain',
  start: (ctx) => ({
    text: '王城中庭的噴泉仍在流淌。\n泉水清澈得不可思議，倒映著一片根本不存在的藍天。',
    options: [
      { label: '飲用泉水', hint: ctx.run.deck.some((c) => c.id.startsWith('c_')) ? '移除牌組中所有詛咒' : '回復 20 點生命', go: async (c) => {
        const curses = c.run.deck.filter((x) => x.id.startsWith('c_'));
        if (curses.length) { for (const x of curses) c.remove(x.uid); return end('泉水滑過喉嚨，心中的陰霾一掃而空。'); }
        c.heal(20);
        return end('泉水甘甜。你覺得好多了。');
      } },
      { label: '投下金幣許願', hint: '花費 30 金幣：50% 獲得 1 件隨機遺物', disabled: ctx.run.gold < 30 ? '金幣不足' : null, go: async (c) => {
        c.gold(-30);
        if (c.rng.chance(0.5)) { const r = c.randomRelic('tiered'); return end(`泉底浮上來一個發光的東西。\n\n（獲得 ${r || '……什麼都沒有'}）`); }
        return end('硬幣沉了下去。\n泉水發出一聲像是嘆息的聲音。');
      } },
      leave(),
    ],
  }),
});

EV('mirror', {
  name: '魔鏡', acts: [2, 3], art: 'mirror',
  start: () => ({
    text: '走廊盡頭的鏡子裡，映出的不是你——\n而是另一個正對你微笑的你。\n\n「想要更多的自己嗎？」鏡中的你問道。',
    options: [
      { label: '伸手觸碰', hint: '複製牌組中的 1 張牌', go: async (c) => {
        const card = await c.pickDeck({ prompt: '選擇要複製的牌', filter: 'any' });
        if (card) c.addCard(card.id, card.up);
        return end('鏡面像水一樣蕩漾開來。\n當你抽回手時，手中多了一張一模一樣的牌。');
      } },
      { label: '打碎它', hint: '獲得 1 件罕見遺物；獲得詛咒「遺憾」', go: async (c) => {
        c.randomRelic('uncommon');
        c.addCard('c_regret');
        return end('鏡子碎了。\n碎片中，無數個你同時開口：「如果那時候……」\n\n你在碎片堆裡找到了一樣東西。');
      } },
      leave(),
    ],
  }),
});

EV('throne', {
  name: '空王座', acts: [2], art: 'throne',
  start: () => ({
    text: '王座廳空無一人。\n厚厚的灰塵覆蓋著一切，只有王座上的金冠閃閃發亮，彷彿昨天才被擦拭過。',
    options: [
      { label: '戴上王冠', hint: '獲得 120 金幣；獲得詛咒「王的重擔」', go: async (c) => {
        c.gold(120);
        c.addCard('c_burden');
        return end('王冠出奇地沉重。\n你聽見遠方傳來空殼國王的低語：「……現在，換你來扛了。」');
      } },
      { label: '向王座行禮', hint: '最大生命 +6', go: async (c) => {
        c.maxHp(6);
        return end('你向空王座深深一鞠躬。\n什麼也沒發生。但你感覺心裡踏實了一點。');
      } },
      leave(),
    ],
  }),
});

EV('prisoner', {
  name: '地牢的囚犯', acts: [2], art: 'prisoner',
  start: (ctx) => {
    const kira = ctx.hero === 'rogue';
    return {
      text: kira
        ? '地牢深處，鐵欄後傳來虛弱的聲音：「喂……綺拉？是妳嗎？妳真的回來救我了？」\n\n是以前盜賊公會的老搭檔，獨眼的「老鼠」。'
        : '地牢深處，鐵欄後傳來虛弱的聲音：\n「喂……外面的人……能幫我開個鎖嗎？我在這裡關了九十九個晚上了。」',
      options: [
        { label: '撬開鎖', hint: '失去 6 點生命；獲得 1 件罕見遺物', go: async (c) => {
          c.damage(6);
          c.randomRelic('uncommon');
          return end(kira
            ? '鎖上有陷阱，妳的手被劃了一刀。\n\n「老鼠」揉著手腕：「妳還在找那支筆嗎？說書人的筆……我勸妳別碰。寫下的東西會成真，連寫的人自己都逃不掉。」\n\n他把藏在牢裡的寶貝塞給妳，然後消失在黑暗中。'
            : '鎖上有陷阱，你的手被劃了一刀。\n囚犯道了謝，把一樣東西塞進你手裡，然後一溜煙地跑了。\n\n「下次還你人情！」');
        } },
        leave('假裝沒聽見'),
      ],
    };
  },
});

// ================= 第三幕 =================
EV('observatory', {
  name: '天頂觀星台', acts: [3], art: 'astrolabe', weight: 2,
  start: (ctx) => {
    const milo = ctx.hero === 'mage';
    return {
      text: milo
        ? '塔頂附近的觀星台。巨大的望遠鏡指向一片沒有太陽的天空。\n桌上散落著筆記——是老師的筆跡！\n\n「米洛，如果你讀到這個，代表你也爬上來了。聽好：星星不是星星，是字。」'
        : '塔頂附近的觀星台。巨大的望遠鏡指向一片沒有太陽的天空。\n桌上散落著某個法師的筆記，最上面一頁寫著：「星星不是星星，是字。」',
      options: [
        { label: '研讀筆記', hint: '升級 1 張牌' + (ctx.hasPage(5) ? '' : '；獲得書頁'), go: async (c) => {
          const card = await c.pickDeck({ prompt: '選擇 1 張牌升級', filter: 'upgradable' });
          if (card) c.upgrade(card.uid);
          c.findPage(5);
          return end(milo
            ? '「……這座塔是一個故事。寫故事的人就在山腳下，提著燈。」\n「米洛，不要恨他。他只是一個太愛女兒的父親。」\n\n筆記的最後一頁夾著一張撕下的紙。'
            : '「……這座塔是一個故事。寫故事的人就在山腳下，提著燈。」\n\n筆記裡夾著一張撕下的紙。');
        } },
        { label: '透過望遠鏡觀看', hint: '獲得 1 張隨機稀有卡', go: async (c) => {
          c.addCard(c.randomCard(['rare']));
          return end('星星排列成一行字：\n\n『然後，太陽再也沒有升起。』\n\n你揉了揉眼睛。字又變回了星星。');
        } },
        leave(),
      ],
    };
  },
});

EV('altar', {
  name: '太陽祭壇', acts: [3], art: 'sun',
  start: (ctx) => ({
    text: '一座供奉太陽的古老祭壇。\n祭壇中央的凹槽是空的，大小剛好放得下一顆太陽——如果太陽能縮小的話。',
    options: [
      { label: '獻上生命', hint: `失去 ${Math.floor(ctx.run.maxHp * 0.12)} 點最大生命；獲得 1 件稀有遺物`, go: async (c) => {
        c.maxHp(-Math.floor(c.run.maxHp * 0.12));
        c.randomRelic('rare');
        return end('祭壇吸走了你的一部分生命，回贈你一份光。');
      } },
      { label: '獻上 100 金幣', hint: '獲得 1 件罕見遺物並回復 15 點生命', disabled: ctx.run.gold < 100 ? '金幣不足' : null, go: async (c) => {
        c.gold(-100);
        c.randomRelic('uncommon');
        c.heal(15);
        return end('金幣在祭壇上融化成光。\n祭壇微微發熱，像是在道謝。');
      } },
      leave(),
    ],
  }),
});

EV('dragonegg', {
  name: '溫熱的蛋', acts: [3], art: 'egg',
  start: () => ({
    text: '巢穴裡有一顆溫熱的蛋，蛋殼上流動著金色的紋路。\n它在你靠近時輕輕晃了一下。',
    options: [
      { label: '帶走它', hint: '獲得遺物「幼龍」', go: async (c) => {
        c.addRelic('dragonling');
        return end('蛋殼裂開，一隻小龍探出頭，打了個帶火星的噴嚏。\n牠似乎把你當成了媽媽。');
      } },
      { label: '吃掉它', hint: '最大生命 +12', go: async (c) => {
        c.maxHp(12);
        return end('……很好吃。\n你有一點罪惡感。');
      } },
      leave(),
    ],
  }),
});

EV('starbridge', {
  name: '星之橋', acts: [3], art: 'star',
  start: () => ({
    text: '一座由星光編織的橋，橫跨無底的深淵。\n橋面閃爍不定，時有時無。',
    options: [
      { label: '冒險跨越', hint: '50%：隨機升級 2 張牌；50%：失去 12 點生命', go: async (c) => {
        if (c.rng.chance(0.5)) { const ups = c.upgradeRandom(2); return end(`你在星光間跳躍，彷彿身體也變成了光。\n\n${ups.length ? `（${ups.join('、')} 獲得升級）` : ''}`); }
        c.damage(12);
        return end('腳下的星光突然熄滅。\n你狼狽地抓住橋緣，好不容易才爬上對岸。');
      } },
      leave('繞遠路'),
    ],
  }),
});

EV('wanderer', {
  name: '戴面具的旅人', acts: [3], art: 'wanderer',
  start: () => ({
    text: '一個戴著金色面具的旅人坐在路邊。\n\n「你要去殺那條龍嗎？」他的聲音低沉又溫柔。\n「……牠只是在守護一個不願醒來的夢罷了。」',
    options: [
      { label: '用一張牌交換', hint: '從牌組移除 1 張牌，獲得 1 件隨機遺物', go: async (c) => {
        const card = await c.pickDeck({ prompt: '選擇要交出的牌', filter: 'any' });
        if (card) { c.remove(card.uid); c.randomRelic('tiered'); }
        return end('「公平交易。」\n他收下了牌，面具下似乎露出了笑容。\n\n「如果你見到那個提燈的人……替我告訴他，夠了。」');
      } },
      { label: '詢問他的身分', hint: '聆聽', go: async () => end('「我？我只是一個守門的。守著一扇不該打開，也不該永遠關上的門。」\n\n他站起身，金色的鱗片從斗篷下一閃而過。') },
      leave(),
    ],
  }),
});

// ================= 任意幕 =================
EV('storyteller', {
  name: '營火旁的說書人', acts: [1, 2, 3], art: 'storyteller', weight: 3,
  cond: (ctx) => ctx.meta.wins >= 1 && !ctx.hasPage(7),
  start: () => ({
    text: '黑暗中有一團營火。\n火邊坐著一個你再熟悉不過的身影——說書人歐文。\n但他明明應該在燈火鎮才對。\n\n「啊，是你。坐吧，我給你講個故事。」',
    options: [
      { label: '聆聽故事', hint: '獲得書頁', go: async (c) => {
        c.findPage(7);
        return end('「從前從前，有一個說書人。他的女兒病得很重。」\n「醫生說她看不到明天的太陽。於是說書人想：那就不要有明天吧。」\n\n「……很蠢的故事，對吧？」\n火熄滅了。他也不見了。只剩下一張紙。');
      } },
      { label: '質問他', hint: '獲得書頁與遺物「說書人的羽毛筆」', go: async (c) => {
        c.findPage(7);
        c.addRelic('quill');
        return end('「你為什麼在這裡？」\n\n他笑了笑：「我一直都在這裡。這座塔……就是我的故事啊。」\n\n他把羽毛筆放在你手裡：「拿去吧。也許……你能寫出我寫不出的結局。」');
      } },
    ],
  }),
});

EV('gambler', {
  name: '擲骰子的小惡魔', acts: [1, 2, 3], art: 'imp',
  start: (ctx) => ({
    text: '一個長著小角的惡魔蹲在路邊擲骰子。\n\n「來賭一把？贏了翻倍，輸了……嘿嘿嘿。」',
    options: [
      { label: '賭 50 金幣', hint: '45%：贏得 100 金幣', disabled: ctx.run.gold < 50 ? '金幣不足' : null, go: async (c) => {
        c.gold(-50);
        if (c.rng.chance(0.45)) { c.gold(100); return end('骰子停在了六點！\n「嘖，算你走運。」'); }
        return end('骰子停在了一點。\n「嘿嘿嘿，謝啦～」');
      } },
      { label: '賭上生命', hint: '50%：獲得 1 件遺物；50%：失去 10 點生命', go: async (c) => {
        if (c.rng.chance(0.5)) { c.randomRelic('tiered'); return end('「什麼？！又是六點？！」\n小惡魔不甘願地交出了一件寶物。'); }
        c.damage(10);
        return end('骰子停在了一點。\n小惡魔用叉子戳了你一下，笑得在地上打滾。');
      } },
      leave(),
    ],
  }),
});

EV('chest', {
  name: '可疑的寶箱', acts: [2, 3], art: 'chest',
  start: () => ({
    text: '路中央擺著一個寶箱。\n周圍沒有陷阱，沒有守衛，什麼都沒有。\n\n……太可疑了。',
    options: [
      { label: '直接打開', hint: '50%：獲得遺物；50%：寶箱怪！', go: async (c) => {
        if (c.rng.chance(0.5)) { c.randomRelic('tiered'); return end('寶箱裡真的有寶物！\n有時候，事情就是這麼簡單。'); }
        return { text: '寶箱張開了滿是尖牙的大嘴！', options: [{ label: '戰鬥！', go: async (cc) => cc.fight(['mimic'], { awake: true }) }] };
      } },
      { label: '先踢一腳', hint: '寶箱怪會醒來；普通寶箱裡有 45 金幣', go: async (c) => {
        if (c.rng.chance(0.5)) { c.gold(45); return end('只是個普通的寶箱。\n你撿起金幣，對著寶箱道了歉。'); }
        return { text: '「嘎喀！」寶箱跳了起來，氣得滿臉通紅。', options: [{ label: '戰鬥！', go: async (cc) => cc.fight(['mimic'], { awake: true }) }] };
      } },
      leave(),
    ],
  }),
});

export function pickEvent(ctx, rng) {
  const act = ctx.run.act;
  const seen = new Set(ctx.run.eventsSeen);
  const pool = Object.values(EVENTS).filter((e) => e.acts.includes(act) && !seen.has(e.id) && (!e.cond || e.cond(ctx)));
  if (!pool.length) return null;
  return rng.weighted(pool.map((e) => [e, e.weight || 1]));
}
