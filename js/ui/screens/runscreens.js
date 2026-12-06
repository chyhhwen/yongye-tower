// 冒險中的畫面：地圖、獎勵、商店、營火、奇遇、寶箱、祝福、結算、日出
import { CARDS, canUpgrade } from '../../data/cards.js';
import { RELICS, relicMod } from '../../data/relics.js';
import { POTIONS } from '../../data/potions.js';
import { EVENTS } from '../../data/events.js';
import { ACTS, ENEMIES } from '../../data/enemies.js';
import { HEROES } from '../../data/heroes.js';
import { PAL } from '../../gfx/palette.js';
import { FLOORS, NODE_NAMES, availableNodes } from '../../game/map.js';
import {
  getRng, addCard, addRelic, addPotion, removeCard, upgradeCard, transformCard, randomClassCardId,
  restHealAmount, healRun, BLESSINGS, rollBlessings,
} from '../../game/run.js';
import { claimReward, makeEventCtx, canUpgradeAny } from '../../game/flow.js';
import { LEVEL_XP, hasPerk, markSeen, levelFromXp } from '../../game/meta.js';
import { bgURL } from '../../gfx/bg.js';
import { iconURL, NODE_ICON } from '../../gfx/icons.js';
import { spriteURL, spriteSize } from '../../gfx/sprites.js';
import { h, img, tip, clear, overlay, toast, confirmBox, sleep, rectOf } from '../dom.js';
import { cardEl } from '../cardview.js';
import { hud, relicTips, potionTips, potionIcon, pickCards, chooseOne, playDialog, spriteImg, fadeTransition } from '../widgets.js';
import { FX, floatNum, bigText } from '../fx.js';
import { Audio, sfx } from '../../audio/audio.js';

const ambientFor = (bg) => ({ forest: 'forest', castle: 'castle', stars: 'stars', void: 'void' }[bg] || 'forest');

function actBackdrop(root, run, darkness = 0.55) {
  const act = ACTS[run.act];
  root.appendChild(img(bgURL(act.bg), 640, 360, 'bg'));
  root.appendChild(h('div.dim', { style: { background: `rgba(24,20,37,${darkness})` } }));
  FX.setAmbient(ambientFor(act.bg));
}

// ================= 地圖 =================
const COL_W = 66;
const X0 = 46;
const ROW_H = 41;
const Y0 = 36;

function nodePos(run, n) {
  if (run.act === 4) return n.type === 'boss' ? { x: 430, y: 160 } : { x: 210, y: 175 };
  if (n.type === 'boss') return { x: X0 + FLOORS * COL_W + 26, y: 160 };
  return { x: X0 + n.f * COL_W + n.jx, y: Y0 + n.l * ROW_H + n.jy };
}

export function mapScreen(app, root, params = {}) {
  const run = app.run;
  const act = ACTS[run.act];
  actBackdrop(root, run, 0.62);
  Audio.play(run.act === 4 ? 'rest' : 'map');
  const bar = hud(app);
  root.appendChild(bar);
  const map = h('div.map');
  const track = h('div.track');
  const trackW = run.act === 4 ? 640 : X0 + FLOORS * COL_W + 90;
  track.style.width = trackW + 'px';
  map.appendChild(track);
  root.appendChild(map);
  const nodes = run.map.nodes;
  const avail = new Set(availableNodes(run));
  const visited = new Set(run.visited);

  // 路線
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', trackW);
  svg.setAttribute('height', 338);
  track.appendChild(svg);
  for (const n of Object.values(nodes)) {
    const a = nodePos(run, n);
    for (const k of n.next) {
      const m = nodes[k];
      if (!m) continue;
      const b = nodePos(run, m);
      const walked = visited.has(n.id) && visited.has(m.id) && run.visited.indexOf(m.id) === run.visited.indexOf(n.id) + 1;
      const open = run.pos === n.id && avail.has(m.id);
      const line = document.createElementNS(NS, 'line');
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ra = 12;
      const rb = m.type === 'boss' ? 30 : 12;
      line.setAttribute('x1', a.x + (dx / len) * ra);
      line.setAttribute('y1', a.y + (dy / len) * ra);
      line.setAttribute('x2', b.x - (dx / len) * rb);
      line.setAttribute('y2', b.y - (dy / len) * rb);
      line.setAttribute('stroke', walked ? PAL.Y : open ? PAL.t : PAL.g);
      line.setAttribute('stroke-width', walked ? 3 : 2);
      line.setAttribute('stroke-dasharray', walked ? '' : '3 4');
      line.setAttribute('shape-rendering', 'crispEdges');
      if (!walked && !open) line.setAttribute('opacity', '0.6');
      svg.appendChild(line);
    }
  }
  // 節點
  for (const n of Object.values(nodes)) {
    const p = nodePos(run, n);
    const isBoss = n.type === 'boss';
    const el = h('div.mnode' + (isBoss ? '.boss' : ''), { style: { left: p.x + 'px', top: p.y + 'px' } });
    if (isBoss) {
      const sid = ENEMIES[run.boss].sprite;
      const sz = spriteSize(sid);
      const sc = Math.min(1, 64 / Math.max(sz.w, sz.h));
      const im = img(spriteURL(sid), Math.round(sz.w * sc), Math.round(sz.h * sc));
      im.style.width = Math.round(sz.w * sc) + 'px';
      im.style.height = Math.round(sz.h * sc) + 'px';
      im.style.filter = avail.has(n.id) ? 'drop-shadow(0 0 3px #e43b44)' : 'brightness(.55) drop-shadow(0 0 2px #e43b44)';
      el.style.width = '64px';
      el.style.height = '64px';
      el.style.margin = '-32px 0 0 -32px';
      el.appendChild(im);
    } else {
      el.appendChild(img(iconURL(NODE_ICON[n.type]), 18, 18));
    }
    if (visited.has(n.id)) el.classList.add('visited');
    else if (run.pos && !avail.has(n.id) && n.f <= (nodes[run.pos]?.f ?? -1)) el.classList.add('past');
    if (run.pos === n.id) el.classList.add('cur');
    if (avail.has(n.id)) {
      el.classList.add('avail');
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (moved) return;
        app.enterNode(n.id);
      });
    } else if (!visited.has(n.id) && run.pos && n.f <= (nodes[run.pos]?.f ?? -1)) el.classList.add('past');
    tip(el, () => [{ title: isBoss ? `首領：${ENEMIES[run.boss].name}` : NODE_NAMES[n.type], text: nodeHint(n.type) }], 'auto');
    track.appendChild(el);
  }
  // 圖例
  const legend = h('div.legend.panel', { style: { display: 'flex', gap: '8px', right: 'auto', left: '50%', transform: 'translateX(-50%)', bottom: '4px', padding: '2px 8px' } });
  for (const t of ['monster', 'elite', 'event', 'rest', 'shop', 'treasure']) legend.appendChild(h('div', img(iconURL(NODE_ICON[t]), 14, 14), NODE_NAMES[t]));
  map.appendChild(legend);
  map.appendChild(h('div.actname.panel', { style: { padding: '2px 8px', bottom: '4px' } }, h('span.gold-t', `${act.name}・${act.title}`), h('span.muted', run.fate ? `　永夜 ${run.fate}` : '')));

  // 捲動
  const maxScroll = Math.max(0, trackW - 640);
  let scroll = 0;
  const setScroll = (v, anim = true) => {
    scroll = Math.max(0, Math.min(maxScroll, v));
    track.style.transition = anim ? '' : 'none';
    track.style.transform = `translateX(${-scroll}px)`;
  };
  const curX = run.pos ? nodePos(run, nodes[run.pos]).x : 0;
  setScroll(params.actIntro ? 0 : curX - 200, false);
  let moved = false;
  let dragStart = null;
  map.addEventListener('pointerdown', (e) => { dragStart = { x: e.clientX, s: scroll }; moved = false; });
  map.addEventListener('pointermove', (e) => {
    if (!dragStart) return;
    const dx = (e.clientX - dragStart.x) / (rectOf(map).w ? map.getBoundingClientRect().width / 640 : 1);
    if (Math.abs(dx) > 6) moved = true;
    if (moved) setScroll(dragStart.s - dx, false);
  });
  const endDrag = () => { dragStart = null; setTimeout(() => { moved = false; }, 0); };
  map.addEventListener('pointerup', endDrag);
  map.addEventListener('pointerleave', endDrag);
  map.addEventListener('wheel', (e) => { e.preventDefault(); setScroll(scroll + (e.deltaY + e.deltaX) * 0.6, false); }, { passive: false });
  if (maxScroll > 0) {
    map.appendChild(h('button.btn.small.scrollbtn', { style: { left: '4px' }, onclick: (e) => { e.stopPropagation(); setScroll(scroll - 300); } }, '◀'));
    map.appendChild(h('button.btn.small.scrollbtn', { style: { right: '4px' }, onclick: (e) => { e.stopPropagation(); setScroll(scroll + 300); } }, '▶'));
  }
  const onKey = (e) => {
    if (e.key === 'ArrowRight') setScroll(scroll + 120);
    if (e.key === 'ArrowLeft') setScroll(scroll - 120);
  };
  document.addEventListener('keydown', onKey);

  // 幕開場
  if (params.actIntro) {
    const card = h('div.abs.center', { style: { inset: '0', flexDirection: 'column', background: 'rgba(13,11,20,.75)', zIndex: 30, transition: 'opacity .8s', pointerEvents: 'none' } },
      h('div.gold-t', { style: { fontSize: '24px', lineHeight: '26px' } }, act.name),
      h('div.outline-t', { style: { fontSize: '48px', lineHeight: '52px', color: '#fff' } }, act.title));
    root.appendChild(card);
    sfx('page');
    setTimeout(() => { card.style.opacity = '0'; }, 1600);
    setTimeout(() => card.remove(), 2500);
    if (maxScroll > 0 && !run.pos) setTimeout(() => setScroll(0), 50);
  }
  return () => document.removeEventListener('keydown', onKey);
}

function nodeHint(type) {
  return {
    monster: '與一般魔物戰鬥。',
    elite: '與強大的精英戰鬥。獎勵包含遺物。',
    event: '未知的奇遇。可能是好事，也可能不是。',
    rest: '在營火旁休息回復生命，或鍛造升級卡牌。',
    shop: '貓商人的店。可以購買卡牌、遺物、藥水，或移除卡牌。',
    treasure: '寶箱！裡面有遺物。',
    boss: '本幕的首領。',
  }[type] || '';
}

// ================= 戰利品 =================
export function reward(app, root) {
  const run = app.run;
  const meta = app.meta;
  actBackdrop(root, run, 0.6);
  const bar = hud(app);
  root.appendChild(bar);
  const box = h('div.rewards.panel');
  root.appendChild(box);
  const rewards = run.rewards || [];
  const render = () => {
    clear(box);
    box.appendChild(h('div.h2.gold-t', { style: { textAlign: 'center' } }, '戰利品'));
    for (const r of rewards) {
      let icon;
      let label;
      let tipItems = null;
      if (r.type === 'gold') { icon = 'coin:yellow'; label = `${r.amount} 金幣`; }
      else if (r.type === 'potion') { icon = `potion:${POTIONS[r.id].color}`; label = POTIONS[r.id].name; tipItems = () => potionTips(r.id); }
      else if (r.type === 'relic') { icon = RELICS[r.id].icon; label = RELICS[r.id].name; tipItems = () => relicTips(r.id); }
      else if (r.type === 'cards') { icon = 'book:blue'; label = r.soul ? '選擇一張卡牌 <span class="blue-t">（有魂魄！）</span>' : '選擇一張卡牌'; }
      else if (r.type === 'bossRelic') { icon = 'crown:yellow'; label = '選擇一件首領遺物'; }
      const el = h('div.ritem' + (r.taken ? '.done' : ''), img(iconURL(icon), 18, 18), h('span', { html: label }));
      if (tipItems) tip(el, tipItems, 'right');
      el.addEventListener('click', () => take(r, el));
      box.appendChild(el);
    }
    box.appendChild(h('button.btn.primary', { style: { marginTop: '6px' }, onclick: () => proceed() }, rewards.every((r) => r.taken) ? '繼續前進' : '略過剩下的獎勵'));
  };
  const take = async (r, el) => {
    if (r.taken) return;
    if (r.type === 'cards') {
      const list = r.cards.map((c) => ({ ...c }));
      if (r.soul) list.push({ id: r.soul, up: false, _label: '魂魄' });
      const c = await chooseOne(list, { title: r.soul ? '選擇一張卡牌（藍色的是魂魄卡）' : '選擇一張卡牌' });
      if (!c) return;
      claimReward(run, meta, r, { id: c.id, up: c.up });
      sfx('card');
      if (CARDS[c.id].cls === 'soul') toast('<span class="blue-t">捕獲魂魄！</span>已記錄於圖鑑');
    } else if (r.type === 'bossRelic') {
      const id = await chooseRelic(r.choices);
      if (!id) return;
      claimReward(run, meta, r, id);
      sfx('unlock');
    } else {
      if (!claimReward(run, meta, r)) { sfx('error'); toast('藥水欄已滿'); return; }
      sfx(r.type === 'gold' ? 'gold' : r.type === 'relic' ? 'unlock' : 'potion');
      const rc = rectOf(el);
      FX.burst(rc.x + 14, rc.cy, 14, { colors: ['Y', 'w', 'y'], speed: 80, life: 0.5 });
    }
    app.save();
    bar.update();
    render();
  };
  const proceed = async () => {
    const left = rewards.filter((r) => !r.taken && (r.type !== 'potion' || run.potions.includes(null)));
    if (left.length && !(await confirmBox('還有未領取的獎勵。\n確定要離開嗎？', '離開', '再看看'))) return;
    sfx('click');
    app.rewardDone();
  };
  render();
}

export function chooseRelic(ids) {
  return new Promise((resolve) => {
    const row = h('div.row', { style: { gap: '10px', justifyContent: 'center', padding: '6px' } });
    for (const id of ids) {
      const d = RELICS[id];
      const el = h('div.panel', { style: { width: '150px', padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
        img(iconURL(d.icon), 48, 48), h('div.gold-t', d.name), h('div', { style: { lineHeight: '14px', textAlign: 'center' } }, d.desc));
      el.addEventListener('click', () => { m.close(id); });
      el.addEventListener('pointerenter', () => { el.style.boxShadow = '0 0 0 2px #fee761'; });
      el.addEventListener('pointerleave', () => { el.style.boxShadow = ''; });
      row.appendChild(el);
    }
    const m = (() => {
      const ov = overlay();
      const wrap = h('div.modal', h('div.box.panel', h('div.title', '選擇一件首領遺物'), row,
        h('div.row', { style: { justifyContent: 'center' } }, h('button.btn', { onclick: () => m.close(null) }, '暫時不選'))));
      ov.appendChild(wrap);
      return { close: (v) => { wrap.remove(); resolve(v); } };
    })();
  });
}

// ================= 商店 =================
export function shop(app, root) {
  const run = app.run;
  const meta = app.meta;
  root.appendChild(img(bgURL('shop'), 640, 360, 'bg'));
  FX.setAmbient('shop');
  Audio.play('shop');
  const bar = hud(app);
  root.appendChild(bar);
  const s = run.shop;
  const wrap = h('div.shop');
  root.appendChild(wrap);
  const cat = h('div.abs', { style: { left: '14px', top: '200px' } }, spriteImg('cat', 3));
  wrap.appendChild(cat);
  const say = h('div.speech', { style: { left: '8px', top: '150px', bottom: 'auto', transform: 'none', maxWidth: '118px', whiteSpace: 'normal' } }, '歡迎光臨喵！');
  wrap.appendChild(say);
  const talk = (t) => { say.textContent = t; };
  const coin = () => img(iconURL('coin:yellow'), 12, 12);

  const buy = (item, el, after) => {
    if (item.sold) return;
    if (run.gold < item.price) { sfx('error'); talk(['錢不夠喵……', '再去打幾隻怪物吧喵。', '本店不賒帳喵！'][Math.floor(Math.random() * 3)]); return; }
    if (item.kind === 'potion' && !run.potions.includes(null)) { sfx('error'); talk('你的藥水欄滿了喵。'); return; }
    run.gold -= item.price;
    item.sold = true;
    if (item.kind === 'card') { addCard(run, item.id, item.up); markSeen(meta, 'cards', item.id); }
    if (item.kind === 'relic') { addRelic(run, item.id); markSeen(meta, 'relics', item.id); }
    if (item.kind === 'potion') addPotion(run, item.id);
    sfx('gold');
    const r = rectOf(el);
    FX.burst(r.cx, r.cy, 16, { colors: ['Y', 'y', 'w'], speed: 90, life: 0.5 });
    talk(['謝謝惠顧喵！', '眼光不錯喵～', '這個很適合你喵。', '喵哈哈，成交！'][Math.floor(Math.random() * 4)]);
    if (after) after();
    app.save();
    render();
  };

  const render = () => {
    bar.update();
    wrap.querySelectorAll('.shelf').forEach((x) => x.remove());
    // 卡牌（兩排）
    const cardItem = (it) => {
      const el = h('div.item' + (it.sold ? '.sold' : '') + (run.gold < it.price ? '.no' : ''), { style: { width: '96px' } });
      const holder = h('div', { style: { position: 'relative', width: '96px', height: '132px' } });
      holder.appendChild(cardEl({ id: it.id, up: it.up }, { tipSide: 'auto' }));
      el.appendChild(holder);
      el.appendChild(h('div.price', coin(), String(it.price)));
      if (it.sale && !it.sold) el.appendChild(h('div.sale', { style: { top: 'auto', bottom: '-1px', right: '4px' } }, '特價'));
      el.addEventListener('click', () => buy(it, el));
      return el;
    };
    const shelf1 = h('div.shelf', { style: { left: '134px', top: '4px', gap: '4px' } });
    for (const it of s.cards.slice(0, 5)) shelf1.appendChild(cardItem(it));
    wrap.appendChild(shelf1);
    const shelf1b = h('div.shelf', { style: { left: '134px', top: '170px', gap: '4px' } });
    for (const it of s.cards.slice(5)) shelf1b.appendChild(cardItem(it));
    wrap.appendChild(shelf1b);
    // 遺物
    const shelf2 = h('div.shelf', { style: { left: '346px', top: '178px', gap: '10px' } });
    for (const it of s.relics) {
      const d = RELICS[it.id];
      const el = h('div.item' + (it.sold ? '.sold' : '') + (run.gold < it.price ? '.no' : ''), h('div.gicon', { style: { width: '46px', height: '46px' } }, img(iconURL(d.icon), 36, 36)), h('div.price', coin(), String(it.price)));
      tip(el, () => relicTips(it.id), 'below');
      el.addEventListener('click', () => buy(it, el));
      shelf2.appendChild(el);
    }
    wrap.appendChild(shelf2);
    // 藥水
    const shelf3 = h('div.shelf', { style: { left: '346px', top: '256px', gap: '10px' } });
    for (const it of s.potions) {
      const el = h('div.item' + (it.sold ? '.sold' : '') + (run.gold < it.price ? '.no' : ''), h('div.gicon', { style: { width: '40px', height: '46px' } }, img(potionIcon(it.id), 32, 32)), h('div.price', coin(), String(it.price)));
      tip(el, () => potionTips(it.id), 'below');
      el.addEventListener('click', () => buy(it, el));
      shelf3.appendChild(el);
    }
    wrap.appendChild(shelf3);
    // 移除服務
    const shelf4 = h('div.shelf', { style: { left: '532px', top: '256px' } });
    const rm = h('div.item' + (s.removed ? '.sold' : '') + (run.gold < s.removeCost ? '.no' : ''),
      h('div.gicon', { style: { width: '46px', height: '46px' } }, img(iconURL('scroll:red'), 36, 36)), h('div.price', coin(), String(s.removeCost)));
    tip(rm, [{ title: '移除服務', text: '從牌組中移除 1 張卡牌。<br><span class="muted">每次使用後價格提高。</span>' }], 'below');
    rm.addEventListener('click', async () => {
      if (s.removed) return;
      if (run.gold < s.removeCost) { sfx('error'); talk('錢不夠喵……'); return; }
      const c = await pickCards(run.deck, { title: '選擇要移除的卡牌' });
      if (!c) return;
      run.gold -= s.removeCost;
      removeCard(run, c.uid);
      run.cardRemovals++;
      s.removed = true;
      sfx('gold');
      talk('這張牌我就收下了喵。');
      app.save();
      render();
    });
    shelf4.appendChild(rm);
    wrap.appendChild(shelf4);
  };
  render();
  wrap.appendChild(h('button.btn.primary', { style: { position: 'absolute', left: '22px', bottom: '8px', zIndex: 2 }, onclick: () => { sfx('click'); app.finishNode(); } }, '離開商店'));
  wrap.appendChild(h('div.abs.muted', { style: { left: '346px', top: '164px' } }, '遺物'));
  wrap.appendChild(h('div.abs.muted', { style: { left: '346px', top: '242px' } }, '藥水'));
  wrap.appendChild(h('div.abs.muted', { style: { left: '532px', top: '242px' } }, '移除卡牌'));
}

// ================= 營火 =================
export function rest(app, root) {
  const run = app.run;
  root.appendChild(img(bgURL('rest'), 640, 360, 'bg'));
  FX.setAmbient('rest');
  Audio.play('rest');
  const bar = hud(app);
  root.appendChild(bar);
  // 營火與英雄
  const fire = h('div.abs', { style: { left: '296px', top: '258px' } }, img(iconURL('campfire:orange'), 48, 48));
  fire.firstChild.style.width = '48px';
  fire.firstChild.style.height = '48px';
  root.appendChild(fire);
  const hero = h('div.abs', { style: { left: '196px', top: '214px' } }, spriteImg(HEROES[run.hero].sprite, 3));
  root.appendChild(hero);
  const panel = h('div.panel', { style: { position: 'absolute', left: '380px', top: '70px', width: '220px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' } });
  root.appendChild(panel);
  const heal = restHealAmount(run);
  const upMod = relicMod(run, 'restUpgrade');
  const render = () => {
    clear(panel);
    panel.appendChild(h('div.h2.gold-t', { style: { textAlign: 'center' } }, '營火'));
    if (run.restDone) {
      panel.appendChild(h('div', { style: { textAlign: 'center', lineHeight: '15px' } }, run.restMsg || '火焰溫暖地燃燒著。'));
      panel.appendChild(h('button.btn.primary', { onclick: () => { sfx('click'); app.finishNode(); } }, '繼續前進'));
      return;
    }
    panel.appendChild(h('div.muted', { style: { textAlign: 'center' } }, '在火堆旁做些什麼？'));
    const restBtn = h('button.btn.green', { onclick: () => doRest() }, h('span', `休息（回復 ${heal} 點生命）`));
    if (heal <= 0) { restBtn.classList.add('off'); restBtn.title = '你無法在營火回復生命'; }
    panel.appendChild(restBtn);
    const smith = h('button.btn.blue', { onclick: () => doSmith() }, '鍛造（升級 1 張牌）');
    if (!canUpgradeAny(run)) smith.classList.add('off');
    panel.appendChild(smith);
    if (upMod) panel.appendChild(h('div.muted', { style: { lineHeight: '14px' } }, '長明蠟燭：休息時也會隨機升級 1 張牌。'));
  };
  const finish = (msg) => {
    run.restDone = true;
    run.restMsg = msg;
    app.save();
    bar.update();
    render();
  };
  const doRest = () => {
    if (heal <= 0) { sfx('error'); return; }
    const got = healRun(run, heal);
    let msg = `你在火堆旁小睡了一會兒。\n回復了 ${got} 點生命。`;
    if (upMod) {
      const pool = run.deck.filter((c) => canUpgrade(c));
      if (pool.length) { const c = getRng(run, 'misc').pick(pool); upgradeCard(run, c.uid); msg += `\n「${CARDS[c.id].name}」升級了！`; }
    }
    sfx('heal');
    FX.burst(230, 250, 24, { colors: ['f', 'Y', 'w'], speed: 50, g: -80, life: 1, jx: 30 });
    floatNum(230, 210, `+${got}`, 'f', 'big');
    finish(msg);
  };
  const doSmith = async () => {
    if (!canUpgradeAny(run)) { sfx('error'); return; }
    const c = await pickCards(run.deck.filter((x) => canUpgrade(x)), { title: '選擇要升級的卡牌', preview: 'upgrade', okText: '升級' });
    if (!c) return;
    upgradeCard(run, c.uid);
    sfx('clang');
    FX.burst(320, 270, 30, { colors: ['Y', 'w', 'o'], speed: 160, life: 0.6 });
    finish(`你把「${CARDS[c.id].name}」放進火裡鍛打。\n它變得更強了！`);
  };
  render();
}

// ================= 奇遇 =================
const EVENT_ART = {
  fairy: { icon: 'mushroom:pink', glow: '#63c74d' }, shrine: { icon: 'candle:yellow', glow: '#feae34' }, oldknight: { sprite: 'knight', filter: 'grayscale(.75) brightness(.9)' },
  cat: { sprite: 'cat' }, lia: { sprite: 'lia' }, goblin: { sprite: 'goblin' }, books: { icon: 'book:blue', glow: '#2ce8f5' },
  smith: { icon: 'hammer:cyan', glow: '#2ce8f5' }, fountain: { icon: 'drop:cyan', glow: '#0099db' }, mirror: { icon: 'mirror:cyan', glow: '#c0cbdc' },
  throne: { icon: 'crown:yellow', glow: '#fee761' }, prisoner: { icon: 'mask:grey' }, astrolabe: { icon: 'astrolabe:yellow', glow: '#fee761' },
  sun: { icon: 'sun:yellow', glow: '#feae34' }, egg: { icon: 'egg:orange', glow: '#f77622' }, star: { icon: 'star:yellow', glow: '#fee761' },
  wanderer: { icon: 'mask:yellow', glow: '#feae34' }, storyteller: { sprite: 'storyteller' }, imp: { icon: 'scales:purple', glow: '#b55088' },
  chest: { icon: 'chest:yellow' },
};

export function event(app, root) {
  const run = app.run;
  const meta = app.meta;
  const ev = EVENTS[run.pending?.event];
  if (!ev || run.pending.done) { app.finishNode(); return; }
  const act = ACTS[run.act];
  root.appendChild(img(bgURL(act.bg), 640, 360, 'bg'));
  root.appendChild(h('div.dim', { style: { background: 'rgba(24,20,37,.7)' } }));
  FX.setAmbient(ambientFor(act.bg));
  Audio.play(run.act === 4 ? 'rest' : 'map');
  const bar = hud(app);
  root.appendChild(bar);
  const wrap = h('div.event');
  const pic = h('div.pic.panel', img(bgURL(act.bg), 500, 300, 'bgimg'));
  const art = EVENT_ART[ev.art] || { icon: 'question:white' };
  let artEl;
  if (art.sprite) artEl = spriteImg(art.sprite, 4);
  else { artEl = img(iconURL(art.icon), 96, 96); artEl.style.width = '96px'; artEl.style.height = '96px'; }
  artEl.classList.add('art');
  artEl.style.animation = 'idle 2.4s ease-in-out infinite';
  if (art.filter) artEl.style.filter = art.filter;
  if (art.glow) artEl.style.filter = `drop-shadow(0 0 6px ${art.glow})`;
  pic.appendChild(artEl);
  const txt = h('div.txt.panel');
  wrap.append(pic, txt);
  root.appendChild(wrap);

  const ctx = makeEventCtx(run, meta, {
    pickDeck: (o) => pickCards(o.cards, { title: o.prompt, preview: o.filter === 'upgradable' ? 'upgrade' : null, cancellable: false }),
    chooseCard: (list) => chooseOne(list, { skip: true }),
    onPage: (n) => app.pageFound(n),
  });
  let busy = false;
  const show = (page) => {
    clear(txt);
    txt.appendChild(h('div.etitle', ev.name));
    const body = h('div.body');
    txt.appendChild(body);
    typeText(body, page.text || '');
    const opts = h('div.opts');
    for (const o of page.options || [{ label: '離開' }]) {
      const b = h('button.btn.opt', h('span', o.label), o.hint ? h('span.hint', `［${o.hint}］`) : null);
      if (o.disabled) { b.classList.add('off'); b.appendChild(h('span.red-t', { style: { marginLeft: '4px' } }, `（${o.disabled}）`)); }
      b.addEventListener('click', async () => {
        if (busy || o.disabled) return;
        busy = true;
        sfx('click');
        if (!o.go) { finishEvent(); return; }
        const hpBefore = run.hp;
        const goldBefore = run.gold;
        let res;
        try { res = await o.go(ctx); } catch (e) { console.error(e); res = undefined; }
        run.pending.done = true;
        app.save();
        bar.update();
        if (run.hp < hpBefore) { sfx('hurt'); FX.flash('R', 0.15, 0.3); FX.shake(4); }
        else if (run.hp > hpBefore) sfx('heal');
        if (run.gold > goldBefore) sfx('gold');
        if (res && res.fight) {
          // 進入戰鬥：保持鎖定，避免在淡出期間又點到其他選項
          run.phase = 'combat';
          const kind = res.opts.kind || 'normal';
          const spec = { ids: res.fight, kind, flags: { ...res.opts }, opts: res.opts };
          run.pending = spec;
          app.save();
          fadeTransition(() => app.go('combat', spec), { force: true });
          return;
        }
        if (!res) { finishEvent(); return; }
        busy = false;
        show(res);
      });
      opts.appendChild(b);
    }
    txt.appendChild(opts);
  };
  const finishEvent = () => { app.finishNode(); };
  show(ev.start(ctx));
}

function typeText(el, text) {
  el.textContent = '';
  let i = 0;
  const t = setInterval(() => {
    i += 2;
    el.textContent = text.slice(0, i);
    if (i >= text.length) clearInterval(t);
  }, 16);
  el.addEventListener('click', () => { clearInterval(t); el.textContent = text; }, { once: true });
}

// ================= 寶箱 =================
export function treasure(app, root) {
  const run = app.run;
  const meta = app.meta;
  actBackdrop(root, run, 0.55);
  const bar = hud(app);
  root.appendChild(bar);
  const p = run.pending || {};
  const chest = img(iconURL(p.opened ? 'chest:grey' : 'chest:yellow'), 112, 112);
  chest.style.width = '112px';
  chest.style.height = '112px';
  const holder = h('div.abs', { style: { left: '264px', top: '130px', cursor: p.opened ? 'default' : 'pointer' } }, chest);
  root.appendChild(holder);
  const info = h('div.abs', { style: { left: '0', right: '0', top: '258px', textAlign: 'center' } });
  root.appendChild(info);
  const next = h('button.btn.primary', { style: { position: 'absolute', left: '280px', top: '300px', width: '80px' }, onclick: () => { sfx('click'); app.finishNode(); } }, '繼續前進');
  const showLoot = () => {
    clear(info);
    if (p.relic) {
      const row = h('div.row', { style: { justifyContent: 'center', gap: '6px' } }, img(iconURL(RELICS[p.relic].icon), 24, 24), h('span.gold-t', RELICS[p.relic].name), h('span.muted', `＋ ${p.gold} 金幣`));
      tip(row, () => relicTips(p.relic), 'above');
      info.appendChild(row);
      info.appendChild(h('div', { style: { marginTop: '2px' } }, RELICS[p.relic].desc));
    } else info.appendChild(h('div.gold-t', `${p.gold} 金幣`));
    root.appendChild(next);
  };
  if (p.opened) { showLoot(); return; }
  info.appendChild(h('div.press', { style: { position: 'static' } }, '點擊打開寶箱'));
  holder.addEventListener('click', () => {
    if (p.opened) return;
    p.opened = true;
    if (p.relic) { addRelic(run, p.relic); markSeen(meta, 'relics', p.relic); }
    run.gold += p.gold;
    run.stats.goldEarned += p.gold;
    app.save();
    sfx('chest');
    setTimeout(() => sfx('unlock'), 200);
    chest.src = iconURL('chest:grey');
    holder.style.cursor = 'default';
    FX.flash('Y', 0.2, 0.4);
    FX.burst(320, 180, 60, { colors: ['Y', 'y', 'w', 'o'], speed: 220, size: [2, 4], life: 1, g: 200 });
    FX.ring(320, 186, 'Y', 90, 0.5, 3);
    bar.update();
    showLoot();
  });
}

// ================= 祝福 =================
export async function blessing(app, root) {
  const run = app.run;
  const meta = app.meta;
  root.appendChild(img(bgURL('town'), 640, 360, 'bg'));
  root.appendChild(h('div.dim'));
  FX.setAmbient('town');
  Audio.play('town');
  const bar = hud(app);
  root.appendChild(bar);
  root.appendChild(h('div.abs', { style: { left: '120px', top: '150px' } }, spriteImg('storyteller', 4)));
  if (!run.blessings) {
    run.blessings = rollBlessings(run, hasPerk(meta, 'blessing4') ? 4 : 3);
    app.save();
  }
  const panel = h('div.panel', { style: { position: 'absolute', left: '290px', top: '60px', width: '300px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' } });
  root.appendChild(panel);
  panel.appendChild(h('div.h2.gold-t', { style: { textAlign: 'center' } }, '說書人的祝福'));
  panel.appendChild(h('div', { style: { lineHeight: '15px', textAlign: 'center', whiteSpace: 'pre-wrap' } }, '「出發之前，挑一份禮物帶上吧。\n……故事裡的勇者，總不能空手上路。」'));
  let busy = false;
  for (const k of run.blessings) {
    const b = BLESSINGS[k];
    const btn = h('button.btn.opt', { style: { justifyContent: 'center' } }, b.text);
    btn.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      sfx('click');
      const ok = await applyBlessing(app, k);
      if (!ok) { busy = false; return; }
      sfx('buff');
      FX.burst(440, 160, 30, { colors: ['Y', 'w', 'y'], speed: 120, life: 0.8 });
      run.phase = 'map';
      run.blessings = null;
      app.save();
      fadeTransition(() => app.go('map', { actIntro: true }));
    });
    panel.appendChild(btn);
  }
}

async function applyBlessing(app, k) {
  const run = app.run;
  const meta = app.meta;
  const b = BLESSINGS[k];
  if (b.apply) {
    const relicsBefore = run.relics.length;
    const deckBefore = run.deck.length;
    b.apply(run);
    for (const r of run.relics.slice(relicsBefore)) markSeen(meta, 'relics', r.id);
    for (const c of run.deck.slice(deckBefore)) markSeen(meta, 'cards', c.id);
    if (run.relics.length > relicsBefore) toast(`獲得遺物「${RELICS[run.relics[run.relics.length - 1].id].name}」`);
    if (run.deck.length > deckBefore) toast(`獲得卡牌「${CARDS[run.deck[run.deck.length - 1].id].name}」`);
    return true;
  }
  if (b.needsCard === 'remove') {
    const c = await pickCards(run.deck, { title: '選擇要移除的卡牌' });
    if (!c) return false;
    removeCard(run, c.uid);
    return true;
  }
  if (b.needsCard === 'upgrade') {
    const c = await pickCards(run.deck.filter((x) => canUpgrade(x)), { title: '選擇要升級的卡牌', preview: 'upgrade' });
    if (!c) return false;
    upgradeCard(run, c.uid);
    return true;
  }
  if (b.needsCard === 'transform2') {
    const cs = await pickCards(run.deck, { title: '選擇 2 張牌變換', count: 2 });
    if (!cs) return false;
    const got = [];
    for (const c of cs) { const n = transformCard(run, c.uid); if (n) { markSeen(meta, 'cards', n.id); got.push(CARDS[n.id].name); } }
    if (got.length) toast(`變換成：${got.join('、')}`);
    return true;
  }
  if (b.needsCard === 'chooseUncommon') {
    const rng = getRng(run, 'misc');
    const ids = [];
    for (let i = 0; i < 12 && ids.length < 3; i++) { const id = randomClassCardId(run, rng, ['uncommon']); if (id && !ids.includes(id)) ids.push(id); }
    const c = await chooseOne(ids.map((id) => ({ id, up: false })), { title: '選擇一張罕見卡', skipText: '返回' });
    if (!c) return false;
    addCard(run, c.id);
    markSeen(meta, 'cards', c.id);
    return true;
  }
  return true;
}

// ================= 結算 =================
export async function summary(app, root) {
  const run = app.run;
  if (!run || !run.result) { app.go('hub'); return; }
  const meta = app.meta;
  const res = run.result;
  const bgName = run.outcome === 'true' ? 'title' : run.outcome === 'win' ? 'stars' : ACTS[run.act].bg;
  root.appendChild(img(bgURL(bgName), 640, 360, 'bg'));
  root.appendChild(h('div.dim', { style: { background: 'rgba(24,20,37,.78)' } }));
  FX.setAmbient(run.outcome === 'lose' ? null : 'stars');
  Audio.play(run.outcome === 'lose' ? 'rest' : 'ending');
  const box = h('div.summary.panel');
  root.appendChild(box);
  const head = { lose: ['冒險結束', '#e43b44'], win: ['黎明……未至', '#fee761'], true: ['日出', '#feae34'] }[run.outcome];
  box.appendChild(h('div.big', { style: { color: head[1] } }, head[0]));
  const hero = HEROES[run.hero];
  let where = run.act === 4 ? '終幕' : `第 ${run.act} 幕 第 ${Math.max(0, run.floor + 1)} 層`;
  if (run.outcome === 'lose' && run.killer) where += `・敗給了${ENEMIES[run.killer[0]] ? ENEMIES[run.killer[0]].name : '???'}`;
  box.appendChild(h('div', { style: { textAlign: 'center' } }, `${hero.name}・${hero.title}　${where}${run.fate ? `　永夜 ${run.fate}` : ''}`));
  const s = run.stats;
  const lines = h('div.col', { style: { gap: '1px', padding: '0 20px' } });
  const add = (k, v, dim) => lines.appendChild(h('div.scoreline', h('span' + (dim ? '.muted' : ''), k), h('span', String(v))));
  add(`踏過的樓層 ×5`, s.floors * 5);
  add(`擊敗的敵人 ×2（${s.kills}）`, s.kills * 2);
  add(`擊敗的精英 ×15（${s.elites}）`, s.elites * 15);
  add(`擊敗的首領 ×50（${s.bosses}）`, s.bosses * 50);
  if (run.outcome === 'win') add('擊敗吞日龍', 200);
  if (run.outcome === 'true') add('見證日出', 450);
  if (run.fate) add(`永夜等級加成`, `×${(1 + run.fate * 0.1).toFixed(1)}`);
  lines.appendChild(h('div.scoreline', { style: { borderTop: '1px solid #5a6988', paddingTop: '2px', color: '#fee761' } }, h('span', '總分（獲得經驗）'), h('span', String(run.score))));
  box.appendChild(lines);
  const misc = [];
  if (s.breaks) misc.push(`破防 ${s.breaks} 次`);
  if (s.reactions) misc.push(`元素反應 ${s.reactions} 次`);
  if (s.maxCombo > 1) misc.push(`最高連擊 ${s.maxCombo}`);
  if (s.maxHit) misc.push(`最高單擊 ${s.maxHit}`);
  if (run.soulsCaptured.length) misc.push(`魂魄 ${run.soulsCaptured.length}`);
  if (run.pagesFound.length) misc.push(`書頁 ${run.pagesFound.length}`);
  if (misc.length) box.appendChild(h('div.muted', { style: { textAlign: 'center' } }, misc.join('・')));
  // 經驗條
  const lvlText = h('span.gold-t');
  const xpBar = h('div.xpbar', { style: { flex: '1' } }, h('i', { style: { width: '0%', transition: 'none' } }));
  box.appendChild(h('div.row', { style: { gap: '6px', padding: '0 20px' } }, lvlText, xpBar));
  const news = h('div.col.scroll', { style: { gap: '2px', alignItems: 'center', flex: '1', minHeight: '20px', overflowY: 'auto' } });
  box.appendChild(news);
  const btn = h('button.btn.primary', { style: { alignSelf: 'center', flex: 'none' }, onclick: () => { sfx('click'); app.run = null; fadeTransition(() => app.go('hub')); } }, '回到燈火鎮');
  box.appendChild(btn);
  // 動畫
  const setXp = (xp) => {
    const lv = levelFromXp(xp);
    const cur = LEVEL_XP[lv] || 0;
    const nxt = LEVEL_XP[lv + 1];
    lvlText.textContent = `燈火等級 ${lv}`;
    xpBar.firstChild.style.width = (nxt ? Math.min(100, ((xp - cur) / (nxt - cur)) * 100) : 100) + '%';
    return lv;
  };
  let lv = setXp(res.xpBefore);
  await sleep(500);
  const steps = 40;
  for (let i = 1; i <= steps; i++) {
    if (app.screen !== 'summary') return;
    const xp = Math.round(res.xpBefore + (run.score * i) / steps);
    const nl = setXp(xp);
    if (nl > lv) { sfx('levelup'); FX.burst(320, 250, 30, { colors: ['Y', 'c', 'w'], speed: 140, life: 0.7 }); lv = nl; }
    await sleep(25);
  }
  const notes = [];
  for (const u of res.unlocks || []) notes.push(`<span class="gold-t">解鎖！</span>等級 ${u.level}：${u.title}（${u.desc}）`);
  for (const hid of res.heroUnlocks || []) notes.push(`<span class="gold-t">新英雄加入！</span>${HEROES[hid].name}・${HEROES[hid].title}`);
  if (res.fateUnlocked) notes.push(`<span class="red-t">永夜等級 ${meta.fateMax} 已解鎖</span>`);
  for (const a of res.achievements || []) notes.push(`<span class="blue-t">成就達成！</span>${a.name}`);
  for (const n of notes) {
    if (app.screen !== 'summary') return;
    news.appendChild(h('div', { html: n, style: { animation: 'pop .3s', flex: 'none' } }));
    news.scrollTop = news.scrollHeight;
    sfx('unlock');
    await sleep(350);
  }
}

// ================= 真結局：日出 =================
export async function sunrise(app, root, lines) {
  clear(root);
  root.appendChild(img(bgURL('void'), 640, 360, 'bg'));
  FX.setAmbient('void');
  const idx = lines.findIndex((l) => l[1] === '光。');
  await playDialog(lines.slice(0, idx));
  const f = h('div.fade-white', { style: { opacity: '0', transition: 'opacity 1.6s' } });
  overlay().appendChild(f);
  f.getBoundingClientRect();
  f.style.opacity = '1';
  sfx('page');
  await sleep(1700);
  clear(root);
  FX.setAmbient(null);
  FX.clear();
  const sc = sunriseScene();
  root.appendChild(sc.el);
  f.style.opacity = '0';
  setTimeout(() => f.remove(), 1700);
  await sleep(600);
  sc.rise();
  await playDialog(lines.slice(idx), { dim: false });
  await sleep(400);
}

function sunriseScene() {
  const W = 320;
  const H = 180;
  const sky = document.createElement('canvas');
  sky.width = W; sky.height = H;
  const c = sky.getContext('2d');
  const bands = ['#262b44', '#3a4466', '#68386c', '#b55088', '#f6757a', '#f77622', '#feae34', '#fee761'];
  const bh = 150 / bands.length;
  for (let i = 0; i < bands.length; i++) {
    c.fillStyle = bands[i];
    c.fillRect(0, Math.round(i * bh), W, Math.ceil(bh) + 1);
    if (i < bands.length - 1) {
      c.fillStyle = bands[i + 1];
      const y0 = Math.round((i + 1) * bh) - 3;
      for (let y = 0; y < 3; y++) for (let x = (y % 2); x < W; x += 2) if ((x + y * 3) % (y + 2) === 0) c.fillRect(x, y0 + y, 1, 1);
    }
  }
  c.fillStyle = '#fee761';
  c.fillRect(0, 150, W, 30);
  const hills = document.createElement('canvas');
  hills.width = W; hills.height = H;
  const g = hills.getContext('2d');
  const ridge = (base, amp, freq, phase, col) => {
    g.fillStyle = col;
    for (let x = 0; x < W; x++) {
      const y = Math.round(base + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 2) * amp * 0.35);
      g.fillRect(x, y, 1, H - y);
    }
  };
  ridge(138, 6, 0.03, 1, '#3e2731');
  ridge(152, 5, 0.045, 3, '#262b44');
  ridge(162, 3, 0.02, 0, '#181425');
  // 坐在山坡上的父女
  const fig = (x, y, hgt, col) => { g.fillStyle = col; g.fillRect(x, y - hgt, 4, hgt); g.fillRect(x - 1, y - hgt - 4, 6, 5); };
  fig(196, 158, 10, '#181425');
  fig(203, 159, 7, '#181425');
  g.fillStyle = '#feae34';
  g.fillRect(208, 152, 2, 3);
  const sun = document.createElement('canvas');
  sun.width = 64; sun.height = 64;
  const s = sun.getContext('2d');
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.hypot(x - 31.5, y - 31.5);
    if (d < 18) { s.fillStyle = d < 14 ? '#ffffff' : '#fee761'; s.fillRect(x, y, 1, 1); }
    else if (d < 30 && (x + y) % 2 === 0 && d < 22 + ((x * 7 + y * 3) % 8)) { s.fillStyle = 'rgba(254,231,97,.45)'; s.fillRect(x, y, 1, 1); }
  }
  const el = h('div.abs', { style: { inset: '0', overflow: 'hidden' } });
  const mk = (cv, w, hh) => { cv.style.position = 'absolute'; cv.style.width = w + 'px'; cv.style.height = hh + 'px'; cv.style.imageRendering = 'pixelated'; return cv; };
  el.appendChild(mk(sky, 640, 360));
  const sunEl = mk(sun, 128, 128);
  sunEl.style.left = '256px';
  sunEl.style.top = '300px';
  sunEl.style.transition = 'top 9s cubic-bezier(.2,.6,.3,1)';
  el.appendChild(sunEl);
  el.appendChild(mk(hills, 640, 360));
  return { el, rise: () => { sunEl.style.top = '120px'; } };
}
void sleep; void bigText; void POTIONS;
