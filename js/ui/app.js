// 遊戲主控：畫面切換、冒險流程、存檔
import { CARDS } from '../data/cards.js';
import { RELICS } from '../data/relics.js';
import { POTIONS, setPotionFilter } from '../data/potions.js';
import { EVENTS, pickEvent } from '../data/events.js';
import { ACTS, ENEMIES } from '../data/enemies.js';
import { HEROES } from '../data/heroes.js';
import { NORMAL_ENDING, TRUE_GATE, TRUE_ENDING, BOSS_LINES, HERO_BOSS_REPLY, HERO_SPEAKER } from '../data/story.js';
import { Combat } from '../game/combat.js';
import { newRun, startAct, getRng, syncRngs, genShop, rollRelicTiered, addPotion, setUnlockFilter, runScore, addRelic } from '../game/run.js';
import { enterNode as enterNodeLogic, encounterFor, onCombatWon, afterBoss, goNextAct, makeEventCtx } from '../game/flow.js';
import { loadMeta, saveMeta, loadRun, saveRun, clearRun, loadSettings, saveSettings, finishRun, unlockFilterFor, hasPerk, markSeen, exportSave, importSave, resetAll, defaultMeta } from '../game/meta.js';
import { randomSeed } from '../engine/rng.js';
import { Speed, delay } from '../engine/util.js';
import { h, clear, screenEl, overlay, modal, toast, confirmBox, sleep, hideTips } from './dom.js';
import { FX, Settings } from './fx.js';
import { Audio, sfx } from '../audio/audio.js';
import { playDialog, fadeTransition, pickCards } from './widgets.js';
import { CombatView } from './screens/combat.js';
import * as Town from './screens/town.js';
import * as RunUI from './screens/runscreens.js';

export const app = {
  meta: null,
  run: null,
  settings: null,
  screen: null,
  cleanup: null,

  init() {
    this.meta = loadMeta();
    this.run = loadRun();
    this.settings = loadSettings();
    Speed.mult = this.settings.speed || 1;
    Settings.shake = this.settings.shake !== false;
    Audio.setVolume(this.settings.music, this.settings.sfx);
    this.applyUnlocks();
    if (this.run && (!this.run.v || !HEROES[this.run.hero])) this.run = null;
  },
  applyUnlocks() {
    const f = unlockFilterFor(this.meta);
    setUnlockFilter(f);
    setPotionFilter((p) => f.potions(p));
  },
  save() {
    saveMeta(this.meta);
    if (this.run) { syncRngs(this.run); saveRun(this.run); }
  },
  saveSettings() { saveSettings(this.settings); },
  inRun() { return !!this.run && this.run.phase !== 'ended'; },

  // ---------- 畫面切換 ----------
  async go(name, params = {}) {
    hideTips();
    if (this.cleanup) { try { this.cleanup(); } catch (e) { console.error(e); } this.cleanup = null; }
    const root = screenEl();
    clear(root);
    clear(overlay());
    root.style.transform = '';
    FX.setAmbient(null);
    FX.clear();
    this.screen = name;
    const fn = { title: Town.title, hub: Town.hub, select: Town.select, collection: Town.collection, map: RunUI.mapScreen, reward: RunUI.reward, shop: RunUI.shop, rest: RunUI.rest, event: RunUI.event, treasure: RunUI.treasure, blessing: RunUI.blessing, summary: RunUI.summary, combat: (a, r, p) => this.combatScreen(r, p) }[name];
    const token = (this.navToken = (this.navToken || 0) + 1);
    let res;
    try { res = fn(this, root, params); } catch (e) { console.error(e); return; }
    // 畫面函式可能是非同步的（例如等待劇情對話）；不要卡住畫面切換
    if (res && typeof res.then === 'function') {
      res.then((r) => { if (typeof r === 'function' && this.navToken === token) this.cleanup = r; }).catch((e) => console.error(e));
    } else if (typeof res === 'function') this.cleanup = res;
  },

  // ---------- 冒險 ----------
  startRun(hero, fate) {
    const lvlGold = hasPerk(this.meta, 'gold50') ? 50 : 0;
    this.applyUnlocks();
    const run = newRun({ hero, fate, seed: randomSeed(), level: this.meta.level, startGold: lvlGold });
    if (hasPerk(this.meta, 'potion')) addPotion(run, HEROES[hero].potion);
    this.meta.lastHero = hero;
    this.meta.lastFate = fate;
    this.run = run;
    for (const c of run.deck) markSeen(this.meta, 'cards', c.id);
    run.phase = 'blessing';
    this.save();
    this.go('blessing');
  },
  continueRun() {
    const run = this.run;
    if (!run) return this.go('hub');
    this.applyUnlocks();
    switch (run.phase) {
      case 'blessing': return this.go('blessing');
      case 'combat': return this.go('combat', run.pending);
      case 'reward': return this.go('reward');
      case 'event': return this.go('event');
      case 'shop': return this.go('shop');
      case 'rest': return this.go('rest');
      case 'treasure': return this.go('treasure');
      case 'ended': return this.go('summary');
      default: return this.go('map');
    }
  },
  toHub() {
    // 戰鬥中離開：只保留戰鬥開始前的存檔（回來時重新開始這場戰鬥）
    if (this.screen === 'combat') saveMeta(this.meta); else this.save();
    this.run = loadRun();
    fadeTransition(() => this.go('hub'));
  },
  async abandonRun() {
    if (!(await confirmBox('確定要放棄這次冒險嗎？\n（會直接進行結算）', '放棄', '取消'))) return;
    this.endRun('lose');
  },

  enterNode(id) {
    const run = this.run;
    if (!run || run.phase !== 'map') return; // 防止連點
    const node = enterNodeLogic(run, id);
    sfx('step');
    if (['monster', 'elite', 'boss'].includes(node.type)) {
      const enc = encounterFor(run, node);
      run.phase = 'combat';
      run.pending = { ids: enc.ids, kind: enc.kind };
      this.save();
      const spec = run.pending;
      return fadeTransition(() => this.go('combat', spec));
    }
    if (node.type === 'event') {
      const ctx = makeEventCtx(run, this.meta, {});
      const ev = pickEvent(ctx, getRng(run, 'event'));
      if (!ev) {
        // 沒有可用事件 → 改為戰鬥
        const ids = encounterFor(run, { type: 'monster' }).ids;
        run.phase = 'combat';
        run.pending = { ids, kind: 'normal' };
        this.save();
        const spec = run.pending;
        return fadeTransition(() => this.go('combat', spec));
      }
      run.eventsSeen.push(ev.id);
      run.phase = 'event';
      run.pending = { event: ev.id };
      this.save();
      return fadeTransition(() => this.go('event'));
    }
    if (node.type === 'shop') { run.phase = 'shop'; run.shop = genShop(run); this.save(); return fadeTransition(() => this.go('shop')); }
    if (node.type === 'rest') { run.phase = 'rest'; run.restDone = false; this.save(); return fadeTransition(() => this.go('rest')); }
    if (node.type === 'treasure') {
      run.phase = 'treasure';
      run.pending = { relic: rollRelicTiered(run, [50, 35, 15]), gold: 20 + getRng(run, 'reward').int(20), opened: false };
      this.save();
      return fadeTransition(() => this.go('treasure'));
    }
    return this.go('map');
  },
  finishNode() {
    const run = this.run;
    if (!run || run.phase === 'map' || run.phase === 'combat') return;
    run.phase = 'map';
    run.pending = null;
    run.rewards = null;
    this.save();
    fadeTransition(() => this.go('map'));
  },

  // ---------- 戰鬥 ----------
  async combatScreen(root, spec) {
    const run = this.run;
    const view = new CombatView(this, root, spec);
    const ui = {
      fx: (t, p) => view.fx(t, p),
      update: () => view.update(),
      choose: (g, o) => view.choose(g, o),
    };
    const kind = spec.kind || 'normal';
    const g = new Combat(run, spec.ids, { ui, kind, flags: spec.flags || {} });
    g.spawn();
    view.build(g);
    this.view = view;
    this.combat = g;
    for (const id of spec.ids) markSeen(this.meta, 'enemies', id);
    Audio.play(kind === 'boss' ? (run.act === 4 ? 'final' : 'boss') : ACTS[run.act].music);
    let ended = false;
    const done = new Promise((resolve) => { g.onEnd = async () => { ended = true; resolve(); }; });
    // 首領開場白
    const boot = async () => {
      await delay(200);
      if (kind === 'boss') {
        const bossId = spec.ids[0];
        const lines = [];
        if (BOSS_LINES[bossId]) lines.push([bossId === 'dragon' ? 'dragon' : 'narrator', BOSS_LINES[bossId]]);
        if (HERO_BOSS_REPLY[run.hero]) lines.push([HERO_SPEAKER[run.hero], HERO_BOSS_REPLY[run.hero]]);
        if (bossId !== 'dragon' && lines.length) lines[0] = ['narrator', `【${ENEMIES[bossId].name}】\n${BOSS_LINES[bossId]}`];
        await playDialog(lines, { dim: false });
      }
      await g.start();
      if (!this.meta.tutorialDone && !g.over && this.screen === 'combat') {
        this.meta.tutorialDone = true;
        saveMeta(this.meta);
        await view.tutorial();
      }
    };
    boot().catch((e) => console.error(e));
    this.cleanup = () => view.destroy();
    const finish = async () => {
      await done;
      await delay(300);
      if (g.won) {
        sfx('win');
        view.banner('勝利！', false);
        await delay(900);
        const { rewards, notes } = onCombatWon(run, this.meta, g, kind, spec.opts || {});
        for (const n of notes) if (n.type === 'page') this.pageFound(n.id);
        if (kind === 'boss') {
          run.rewards = rewards;
          run.phase = 'reward';
          run.afterReward = 'boss';
        } else {
          run.rewards = rewards;
          run.phase = 'reward';
          run.afterReward = null;
        }
        this.save();
        if (!rewards.length) return this.afterBossFlow();
        fadeTransition(() => this.go('reward'), { force: true });
      } else {
        await delay(600);
        this.endRun('lose', spec.ids);
      }
    };
    finish().catch((e) => console.error(e));
    void ended;
    return () => view.destroy();
  },

  rewardDone() {
    const run = this.run;
    if (run.afterReward === 'boss') { run.afterReward = null; run.rewards = null; this.afterBossFlow(); }
    else this.finishNode();
  },

  pageFound(n) {
    this.pendingPages = this.pendingPages || [];
    this.pendingPages.push(n);
    sfx('page');
    toast(`<span class="gold-t">獲得書頁！</span>（${this.meta.pages.length}/7）`);
  },

  // 首領戰後
  async afterBossFlow() {
    const run = this.run;
    const nxt = afterBoss(run, this.meta);
    if (nxt === 'nextAct') {
      goNextAct(run);
      run.pending = null;
      run.rewards = null;
      this.save();
      await fadeTransition(() => this.go('map', { actIntro: true }), { force: true });
    } else if (nxt === 'gate') {
      await fadeTransition(async () => { clear(screenEl()); });
      await playDialog(NORMAL_ENDING.slice(0, 3));
      await playDialog(TRUE_GATE);
      startAct(run, 4);
      run.hp = run.maxHp;
      run.phase = 'map';
      this.save();
      await fadeTransition(() => this.go('map', { actIntro: true }), { force: true });
    } else if (nxt === 'win') {
      await fadeTransition(async () => { clear(screenEl()); });
      Audio.play('title');
      await playDialog(NORMAL_ENDING);
      this.endRun('win');
    } else if (nxt === 'true') {
      await this.trueEnding();
      this.endRun('true');
    }
  },

  async trueEnding() {
    clear(screenEl());
    Audio.play('ending');
    await RunUI.sunrise(this, screenEl(), TRUE_ENDING);
  },

  endRun(outcome, killer) {
    const run = this.run;
    if (!run) return;
    const score = runScore(run, outcome);
    const res = finishRun(this.meta, run, outcome, score);
    run.phase = 'ended';
    run.outcome = outcome;
    run.score = score;
    run.result = res;
    run.killer = killer || null;
    this.applyUnlocks();
    saveMeta(this.meta);
    clearRun();
    fadeTransition(() => this.go('summary'), { force: true });
  },

  // ---------- 存檔管理 ----------
  exportModal() {
    const ta = h('textarea', { rows: 6, cols: 50, style: { width: '420px', height: '100px' } });
    ta.value = exportSave(this.meta);
    const m = modal([
      h('div.title', '匯出／匯入存檔'),
      h('div.muted', '複製下方文字即可備份進度；貼上別的存檔文字後按「匯入」即可還原。'),
      ta,
      h('div.row', { style: { justifyContent: 'center', gap: '6px' } },
        h('button.btn', { onclick: () => { ta.select(); try { navigator.clipboard.writeText(ta.value); toast('已複製'); } catch { document.execCommand('copy'); } } }, '複製'),
        h('button.btn.primary', { onclick: () => {
          try { const m2 = importSave(ta.value); this.meta = { ...defaultMeta(), ...m2 }; saveMeta(this.meta); this.applyUnlocks(); toast('匯入成功'); m.close(); this.go('hub'); } catch (e) { toast('<span class="red-t">存檔格式錯誤</span>'); }
        } }, '匯入'),
        h('button.btn', { onclick: () => m.close() }, '關閉')),
    ]);
  },
  async resetModal() {
    if (!(await confirmBox('確定要清除所有進度嗎？\n這個動作無法復原！', '清除', '取消'))) return;
    resetAll();
    this.meta = defaultMeta();
    this.run = null;
    this.applyUnlocks();
    this.go('title');
  },
};

export { CARDS, RELICS, POTIONS, EVENTS, sleep };
