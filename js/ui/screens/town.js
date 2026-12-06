// 標題、燈火鎮、英雄選擇、圖鑑
import { CARDS, CLASS_NAMES } from '../../data/cards.js';
import { RELICS } from '../../data/relics.js';
import { ENEMIES } from '../../data/enemies.js';
import { HEROES, HERO_ORDER } from '../../data/heroes.js';
import { PROLOGUE, HERO_TALK, OWEN_IDLE, PAGES } from '../../data/story.js';
import { LEVEL_XP, MAX_LEVEL, UNLOCKS, ACHIEVEMENTS, nextBeat, heroStat } from '../../game/meta.js';
import { bgURL } from '../../gfx/bg.js';
import { iconURL } from '../../gfx/icons.js';
import { spriteURL, spriteSize } from '../../gfx/sprites.js';
import { h, img, tip, clear, modal, toast, confirmBox, sleep } from '../dom.js';
import { cardEl } from '../cardview.js';
import { playDialog, settingsModal, relicTips, spriteImg, fadeTransition, sortCards } from '../widgets.js';
import { FX } from '../fx.js';
import { Audio, sfx } from '../../audio/audio.js';

export const FATE_TEXT = [
  '標準難度。',
  '敵人生命 +10%。',
  '精英出現得更頻繁。',
  '一般敵人傷害 +10%。',
  '以 90% 生命開始冒險。',
  '擊敗首領後，只回復 75% 已損失的生命。',
  '精英生命與傷害 +15%。',
  '商店價格 +15%。',
  '首領生命與傷害 +10%。',
  '起始牌組加入詛咒「恐懼」。',
  '所有敵人架勢 +2。',
];

// ---------- 標題 ----------
export function title(app, root) {
  root.appendChild(img(bgURL('title'), 640, 360, 'bg'));
  FX.setAmbient('title');
  root.appendChild(h('div.logo', '永夜之塔'));
  root.appendChild(h('div.sublogo', '— 燈火與說書人 —'));
  root.appendChild(h('div.press', '點擊任意處開始'));
  root.appendChild(h('div.abs.muted', { style: { right: '6px', bottom: '4px' } }, 'v1.0'));
  let started = false;
  const go = async () => {
    if (started) return;
    started = true;
    Audio.init();
    sfx('click');
    Audio.play('title');
    if (!app.meta.seenPrologue) {
      await fadeTransition(async () => { clear(root); root.appendChild(img(bgURL('town'), 640, 360, 'bg')); root.appendChild(h('div.dim')); FX.setAmbient('town'); });
      await playDialog(PROLOGUE);
      app.meta.seenPrologue = true;
      app.save();
    }
    fadeTransition(() => app.go('hub'));
  };
  root.addEventListener('pointerup', go);
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ') go(); };
  document.addEventListener('keydown', key);
  return () => document.removeEventListener('keydown', key);
}

// ---------- 燈火鎮 ----------
export async function hub(app, root) {
  const meta = app.meta;
  root.appendChild(img(bgURL('town'), 640, 360, 'bg'));
  FX.setAmbient('town');
  Audio.play('town');
  // 等級
  const lv = meta.level;
  const cur = LEVEL_XP[lv] || 0;
  const nxt = LEVEL_XP[lv + 1];
  const pct = nxt ? Math.min(100, ((meta.xp - cur) / (nxt - cur)) * 100) : 100;
  const lvl = h('div.lvl.panel',
    h('div.row', h('span.gold-t', `燈火等級 ${lv}`), h('span.muted', { style: { marginLeft: 'auto' } }, nxt ? `${meta.xp - cur}/${nxt - cur}` : 'MAX')),
    h('div.xpbar', h('i', { style: { width: pct + '%' } })),
    h('div.muted', { style: { marginTop: '2px' } }, `永夜等級上限 ${meta.fateMax}・書頁 ${meta.pages.length}/7`));
  tip(lvl, () => {
    const nextU = UNLOCKS.find((u) => u.level > lv);
    return [{ title: '燈火等級', text: '每次冒險結束時依分數獲得經驗，升級會解鎖新卡牌、遺物與能力。' }, nextU ? { title: `下一個解鎖（等級 ${nextU.level}）`, text: `${nextU.title}：${nextU.desc}` } : { title: '已達最高等級' }];
  }, 'below');
  root.appendChild(lvl);

  // NPC
  const beat = nextBeat(meta);
  const npc = (id, x, label, onClick, scale = 2) => {
    const sz = spriteSize(id);
    const el = h('div.npc', { style: { left: x + 'px', top: 312 - sz.h * scale + 'px' } }, spriteImg(id, scale), h('div.tag', label));
    el.addEventListener('click', () => { sfx('click'); onClick(el); });
    root.appendChild(el);
    return el;
  };
  const owen = npc('storyteller', 196, '說書人 歐文', async () => {
    const b = nextBeat(meta);
    if (b) { await runBeat(app, b); return app.go('hub'); }
    await playDialog([['owen', OWEN_IDLE[Math.floor(Math.random() * OWEN_IDLE.length)]]], { dim: false });
  });
  if (beat) owen.appendChild(h('div.bang', '！'));
  npc('cat', 470, '貓商人 卡卡', async () => talk(app, 'cat', 'cat'));
  let hx = 290;
  for (const hid of HERO_ORDER) {
    if (!meta.heroes[hid]) continue;
    const sp = { knight: 'lena', mage: 'milo', rogue: 'kira' }[hid];
    npc(HEROES[hid].sprite, hx, `${HEROES[hid].name}・${HEROES[hid].title}`, async () => talk(app, hid, sp));
    hx += 56;
  }
  // 選單
  const hasRun = app.run && app.run.phase !== 'ended';
  const menu = h('div.menu', { style: { right: '12px', top: '12px', width: '132px' } });
  if (hasRun) {
    const r = app.run;
    menu.appendChild(h('button.btn.primary.big', { onclick: () => { sfx('click'); fadeTransition(() => app.continueRun()); } }, '繼續冒險'));
    menu.appendChild(h('div.muted', { style: { textAlign: 'center', marginTop: '-2px' } }, `${HEROES[r.hero].name}・第${Math.min(r.act, 4)}幕・永夜${r.fate}`));
    menu.appendChild(h('button.btn', { onclick: async () => {
      sfx('click');
      if (await confirmBox('開始新的冒險會放棄目前的進度。\n確定嗎？', '放棄並重新開始', '取消')) { app.endRun('lose'); }
    } }, '新的冒險'));
  } else {
    menu.appendChild(h('button.btn.primary.big', { onclick: () => { sfx('click'); fadeTransition(() => app.go('select')); } }, '登塔'));
  }
  menu.appendChild(h('button.btn', { onclick: () => { sfx('click'); fadeTransition(() => app.go('collection')); } }, '圖鑑'));
  menu.appendChild(h('button.btn', { onclick: () => { sfx('click'); settingsModal(app); } }, '設定'));
  root.appendChild(menu);
  root.appendChild(h('div.abs.muted', { style: { left: '8px', bottom: '6px' } }, '點擊鎮上的人物可以交談'));

  if (beat) {
    await sleep(500);
    if (app.screen === 'hub') { await runBeat(app, beat); if (app.screen === 'hub') app.go('hub'); }
  }
}

async function runBeat(app, b) {
  app.meta.beatsDone[b.id] = true;
  app.save();
  await playDialog(b.lines, { meta: app.meta });
}

async function talk(app, key, speaker) {
  const meta = app.meta;
  const list = (HERO_TALK[key] || []).filter((t) => t.cond(meta));
  if (!list.length) return;
  const i = (meta.talkIdx[key] || 0) % list.length;
  meta.talkIdx[key] = i + 1;
  app.save();
  await playDialog([[speaker, list[i].text]], { dim: false });
}

// ---------- 英雄選擇 ----------
export function select(app, root) {
  const meta = app.meta;
  root.appendChild(img(bgURL('town'), 640, 360, 'bg'));
  root.appendChild(h('div.dim'));
  FX.setAmbient('town');
  let hero = meta.heroes[meta.lastHero] ? meta.lastHero : 'knight';
  let fate = Math.min(meta.lastFate || 0, meta.fateMax);
  root.appendChild(h('div.abs.h3', { style: { left: '0', right: '0', top: '8px', textAlign: 'center', fontSize: '12px' } }, '選擇你的英雄'));
  const row = h('div.heroes');
  const cards = {};
  for (const id of HERO_ORDER) {
    const d = HEROES[id];
    const locked = !meta.heroes[id];
    const st = heroStat(meta, id);
    const c = h('div.herocard.panel' + (locked ? '.locked' : ''),
      spriteImg(d.sprite, 3),
      h('div.hn', locked ? '？？？' : d.name),
      h('div.ht', locked ? (d.unlock || '尚未解鎖') : `${d.title}・生命 ${d.hp}`),
      locked ? null : h('div.gold-t', d.style),
      locked ? null : h('div.hd', d.mechanic),
      locked ? null : h('div.muted', { style: { marginTop: 'auto' } }, `冒險 ${st.runs}・勝利 ${st.wins}${st.maxFate ? `・最高永夜 ${st.maxFate}` : ''}`));
    if (!locked) {
      c.addEventListener('click', () => { sfx('click'); hero = id; refresh(); });
      tip(c, () => [{ title: `起始遺物：${RELICS[d.relic].name}`, text: RELICS[d.relic].desc }], 'below');
    }
    cards[id] = c;
    row.appendChild(c);
  }
  root.appendChild(row);
  const fateNum = h('span.h2.gold-t', { style: { width: '30px', textAlign: 'center' } });
  const fateDesc = h('div', { style: { lineHeight: '14px', flex: '1' } });
  const minus = h('button.btn.small', { onclick: () => { if (fate > 0) { fate--; sfx('click'); refresh(); } } }, '◀');
  const plus = h('button.btn.small', { onclick: () => { if (fate < meta.fateMax) { fate++; sfx('click'); refresh(); } } }, '▶');
  const start = h('button.btn.primary.big', { onclick: () => { sfx('click'); Audio.init(); app.startRun(hero, fate); } }, '出發！');
  const back = h('button.btn', { onclick: () => { sfx('click'); fadeTransition(() => app.go('hub')); } }, '返回');
  root.appendChild(h('div.fate.panel', h('div.col', { style: { alignItems: 'center', gap: '0' } }, h('span.muted', '永夜等級'), h('div.row', minus, fateNum, plus)), fateDesc, h('div.col', start, back)));
  const refresh = () => {
    for (const [id, c] of Object.entries(cards)) c.classList.toggle('sel', id === hero);
    fateNum.textContent = fate;
    minus.classList.toggle('off', fate <= 0);
    plus.classList.toggle('off', fate >= meta.fateMax);
    if (fate === 0) fateDesc.innerHTML = `<span class="muted">${meta.fateMax > 0 ? '提高永夜等級會讓冒險更困難，但分數更高。' : '擊敗吞日龍後可以解鎖更高的永夜等級。'}</span>`;
    else fateDesc.innerHTML = `<span class="red-t">永夜 ${fate}：</span>${FATE_TEXT[fate]}<br><span class="muted">（包含所有較低等級的效果・分數 +${fate * 10}%）</span>`;
  };
  refresh();
}

// ---------- 圖鑑 ----------
export function collection(app, root) {
  const meta = app.meta;
  root.appendChild(img(bgURL('town'), 640, 360, 'bg'));
  root.appendChild(h('div.dim', { style: { background: 'rgba(24,20,37,.85)' } }));
  const wrap = h('div.coll');
  const tabs = h('div.tabs');
  const body = h('div.body.scroll.panel', { style: { padding: '4px' } });
  const T = [['cards', '卡牌'], ['relics', '遺物'], ['enemies', '魔物'], ['pages', '書頁'], ['ach', '成就'], ['stats', '紀錄']];
  let cur = 'cards';
  let cls = 'knight';
  const btns = {};
  for (const [k, label] of T) {
    btns[k] = h('button.btn.small', { onclick: () => { sfx('click'); cur = k; render(); } }, label);
    tabs.appendChild(btns[k]);
  }
  tabs.appendChild(h('div.grow'));
  tabs.appendChild(h('button.btn.small', { onclick: () => { sfx('click'); fadeTransition(() => app.go('hub')); } }, '返回城鎮'));
  wrap.append(tabs, body);
  root.appendChild(wrap);
  const render = () => {
    for (const [k, b] of Object.entries(btns)) b.classList.toggle('on', k === cur);
    clear(body);
    body.scrollTop = 0;
    if (cur === 'cards') {
      const sub = h('div.tabs', { style: { marginBottom: '4px' } });
      for (const c of ['knight', 'mage', 'rogue', 'neutral', 'soul', 'curse']) {
        const b = h('button.btn.small' + (c === cls ? '.on' : ''), { onclick: () => { cls = c; render(); } }, c === 'curse' ? '詛咒與狀態' : CLASS_NAMES[c]);
        sub.appendChild(b);
      }
      const list = Object.values(CARDS).filter((d) => (cls === 'curse' ? d.cls === 'curse' || d.cls === 'status' : d.cls === cls) && !(d.token && cls !== 'rogue'));
      const seen = list.filter((d) => meta.seen.cards[d.id]).length;
      sub.appendChild(h('span.muted', { style: { marginLeft: '8px' } }, `已發現 ${seen}/${list.length}`));
      body.appendChild(sub);
      const grid = h('div.cardgrid');
      for (const d of sortCards(list.map((x) => ({ id: x.id, up: false })))) {
        const w = h('div.cardwrap');
        if (meta.seen.cards[d.id] || CARDS[d.id].rarity === 'starter') w.appendChild(cardEl(d));
        else w.appendChild(h('div.card.static', h('div.frame', { style: { background: '#262b44' } }), h('div.center', { style: { position: 'absolute', inset: '0', fontSize: '24px', color: '#5a6988' } }, '？')));
        grid.appendChild(w);
      }
      body.appendChild(grid);
    } else if (cur === 'relics') {
      const groups = [['starter', '起始'], ['common', '普通'], ['uncommon', '罕見'], ['rare', '稀有'], ['boss', '首領'], ['shop', '商店'], ['event', '事件']];
      for (const [r, label] of groups) {
        const list = Object.values(RELICS).filter((d) => d.rarity === r);
        body.appendChild(h('div.h3', { style: { margin: '4px' } }, `${label}（${list.filter((d) => meta.seen.relics[d.id] || r === 'starter').length}/${list.length}）`));
        const g = h('div.grid-icons');
        for (const d of list) {
          const known = meta.seen.relics[d.id] || r === 'starter';
          const el = h('div.gicon' + (known ? '' : '.unk'), img(iconURL(d.icon), 36, 36));
          if (known) tip(el, () => relicTips(d.id), 'auto'); else tip(el, [{ title: '？？？', text: '尚未發現。' }], 'auto');
          g.appendChild(el);
        }
        body.appendChild(g);
      }
    } else if (cur === 'enemies') {
      const g = h('div.grid-icons', { style: { gap: '6px' } });
      for (const d of Object.values(ENEMIES)) {
        const known = meta.seen.enemies[d.id];
        const kills = meta.kills[d.id] || 0;
        const sid = d.sprite === '@shadow' ? 'knight' : d.sprite;
        const sz = spriteSize(sid);
        const sc = Math.max(1, Math.floor(64 / Math.max(sz.w, sz.h)));
        const im = img(spriteURL(d.sprite === '@shadow' ? '@shadow' : sid, 'knight'), sz.w * sc, sz.h * sc);
        if (!known) im.style.filter = 'brightness(0)';
        const el = h('div.gicon', { style: { width: '74px', height: '86px', flexDirection: 'column', gap: '2px' } }, im, h('div', { style: { fontSize: '12px', color: known ? '#fee761' : '#5a6988', whiteSpace: 'nowrap', overflow: 'hidden', maxWidth: '72px' } }, known ? (d.short || d.name) : '？？？'));
        tip(el, () => (known ? [{ title: d.name + (d.kind === 'elite' ? ' <span class="gold-t">精英</span>' : d.kind === 'boss' ? ' <span class="red-t">首領</span>' : ''), text: `${d.lore}<br><span class="muted">生命 ${d.hp[0]}${d.hp[1] !== d.hp[0] ? '～' + d.hp[1] : ''}・架勢 ${d.poise}・擊敗 ${kills} 次${d.soul ? `<br>魂魄：${meta.souls[d.soul] ? CARDS[d.soul].name : '未收集'}` : ''}</span>` }] : [{ title: '？？？', text: '尚未遭遇。' }]), 'auto');
        g.appendChild(el);
      }
      body.appendChild(g);
    } else if (cur === 'pages') {
      body.appendChild(h('div.muted', { style: { padding: '4px' } }, `書頁散落在塔中。收集全部 7 張，似乎就能知道永夜的真相……（${meta.pages.length}/7）`));
      for (const p of PAGES) {
        const has = meta.pages.includes(p.id);
        body.appendChild(h('div.list-row', h('div', { style: { width: '60px', color: has ? '#fee761' : '#5a6988' } }, p.title),
          h('div', { style: { flex: '1', whiteSpace: 'pre-wrap', lineHeight: '15px', color: has ? '#ead4aa' : '#5a6988' } }, has ? p.text : `？？？\n線索：${p.hint}`)));
      }
    } else if (cur === 'ach') {
      const done = ACHIEVEMENTS.filter((a) => meta.achievements[a.id]).length;
      body.appendChild(h('div.muted', { style: { padding: '4px' } }, `已達成 ${done}/${ACHIEVEMENTS.length}`));
      for (const a of ACHIEVEMENTS) {
        const ok = !!meta.achievements[a.id];
        body.appendChild(h('div.list-row', img(iconURL(ok ? 'medal:yellow' : 'medal:grey'), 18, 18), h('div.ach' + (ok ? '.done' : ''), { style: { width: '120px' } }, a.name), h('div', { style: { color: ok ? '#c0cbdc' : '#5a6988' } }, a.desc)));
      }
    } else if (cur === 'stats') {
      const t = meta.totals;
      const lines = [
        ['冒險次數', meta.runs], ['擊敗吞日龍', meta.wins], ['見證真結局', meta.trueWins], ['最遠抵達', `第 ${Math.min(4, meta.bestAct)} 幕`],
        ['累計擊敗敵人', t.kills], ['累計破防', t.breaks], ['累計元素反應', t.reactions], ['累計打出卡牌', t.cardsPlayed],
        ['收集魂魄', `${Object.keys(meta.souls).length} 種`], ['燈火等級', `${meta.level}（${meta.xp} 經驗）`],
      ];
      for (const [k, v] of lines) body.appendChild(h('div.list-row', h('div.muted', { style: { width: '120px' } }, k), h('div', String(v))));
      for (const id of HERO_ORDER) {
        if (!meta.heroes[id]) continue;
        const s = heroStat(meta, id);
        body.appendChild(h('div.list-row', h('div.gold-t', { style: { width: '120px' } }, HEROES[id].name), h('div', `冒險 ${s.runs}・勝利 ${s.wins}・最高永夜 ${s.maxFate}`)));
      }
    }
  };
  render();
}
void MAX_LEVEL; void toast; void modal;
