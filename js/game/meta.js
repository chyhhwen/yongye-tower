import { CARDS } from '../data/cards.js';
import { RELICS } from '../data/relics.js';
import { POTIONS } from '../data/potions.js';
import { ENEMIES } from '../data/enemies.js';
import { BEATS } from '../data/story.js';

export const LEVEL_XP = [0, 0, 250, 600, 1050, 1600, 2250, 3000, 3850, 4800, 5850];
export const MAX_LEVEL = 10;

export const UNLOCKS = [
  { level: 2, title: '新卡牌', desc: '各職業新增 3 張強力卡牌', cards: Object.values(CARDS).filter((d) => d.lock === 2).map((d) => d.id) },
  { level: 3, title: '新遺物', desc: '獵人單眼鏡、洞悉之眼、雙子鏡、時之沙漏', relics: ['monocle', 'eye', 'mirror', 'hourglass'] },
  { level: 4, title: '新卡牌', desc: '各職業新增 2～3 張傳說級卡牌', cards: Object.values(CARDS).filter((d) => d.lock === 4).map((d) => d.id) },
  { level: 5, title: '新遺物', desc: '墜星碎片、聖杯、疾風披風、混沌契約', relics: ['starshard', 'chalice', 'windcape', 'pact'] },
  { level: 6, title: '說書人的祝福', desc: '冒險開始時的祝福多 1 個選項', perk: 'blessing4' },
  { level: 7, title: '新遺物', desc: '魔術師手套、勇者勳章、龍之心', relics: ['gloves', 'medal', 'dragonheart'] },
  { level: 8, title: '豐厚旅費', desc: '冒險開始時多 50 金幣', perk: 'gold50' },
  { level: 9, title: '新藥水', desc: '破勢藥劑、瓶中精靈', potions: ['p_poise', 'p_fairy'] },
  { level: 10, title: '燈火大師', desc: '冒險開始時攜帶職業專屬藥水', perk: 'potion' },
];

export function defaultMeta() {
  return {
    v: 1, xp: 0, level: 1, seenPrologue: false,
    heroes: { knight: true, mage: false, rogue: false },
    fateMax: 0, lastFate: 0, lastHero: 'knight',
    runs: 0, wins: 0, trueWins: 0, deaths: 0, bestAct: 1,
    heroStats: {},
    bossKills: { act1: 0, act2: 0, act3: 0 },
    seen: { enemies: {}, cards: {}, relics: {} },
    kills: {}, souls: {}, pages: [],
    achievements: {},
    beatsDone: {}, talkIdx: {},
    totals: { breaks: 0, reactions: 0, kills: 0, cardsPlayed: 0 },
  };
}

export function levelFromXp(xp) {
  let lv = 1;
  for (let i = 2; i <= MAX_LEVEL; i++) if (xp >= LEVEL_XP[i]) lv = i;
  return lv;
}

export function isCardUnlocked(meta, d) {
  return !d.lock || meta.level >= d.lock;
}
export function isRelicUnlocked(meta, d) {
  for (const u of UNLOCKS) if (u.relics && u.relics.includes(d.id) && meta.level < u.level) return false;
  return true;
}
export function isPotionUnlocked(meta, d) {
  for (const u of UNLOCKS) if (u.potions && u.potions.includes(d.id) && meta.level < u.level) return false;
  return true;
}
export function hasPerk(meta, perk) {
  return UNLOCKS.some((u) => u.perk === perk && meta.level >= u.level);
}

export function heroStat(meta, hero) {
  if (!meta.heroStats[hero]) meta.heroStats[hero] = { runs: 0, wins: 0, bestFloor: 0, maxFate: 0 };
  return meta.heroStats[hero];
}

export function markSeen(meta, kind, id) {
  if (!meta.seen[kind]) meta.seen[kind] = {};
  meta.seen[kind][id] = true;
}

export function nextBeat(meta) {
  for (const b of BEATS) {
    if (meta.beatsDone[b.id]) continue;
    if (b.cond(meta)) return b;
  }
  return null;
}

// ---------- 成就 ----------
export const ACHIEVEMENTS = [
  { id: 'first_run', name: '啟程', desc: '完成第一次冒險（無論成敗）。', check: (m) => m.runs >= 1 },
  { id: 'act2', name: '穿越森林', desc: '抵達第二幕。', check: (m) => m.bestAct >= 2 },
  { id: 'act3', name: '登上天頂', desc: '抵達第三幕。', check: (m) => m.bestAct >= 3 },
  { id: 'win', name: '黎明前夕', desc: '擊敗吞日龍。', check: (m) => m.wins >= 1 },
  { id: 'true', name: '然後，太陽升起了', desc: '見證真結局。', check: (m) => m.trueWins >= 1 },
  { id: 'all_heroes', name: '三人行', desc: '解鎖所有英雄。', check: (m) => m.heroes.mage && m.heroes.rogue },
  { id: 'win_all', name: '傳說的勇者們', desc: '用三位英雄各擊敗一次吞日龍。', check: (m) => ['knight', 'mage', 'rogue'].every((h) => (m.heroStats[h] || {}).wins >= 1) },
  { id: 'fate5', name: '永夜行者', desc: '在永夜等級 5 以上獲勝。', check: (m) => Object.values(m.heroStats).some((s) => s.maxFate >= 5) },
  { id: 'fate10', name: '燈火不滅', desc: '在永夜等級 10 獲勝。', check: (m) => Object.values(m.heroStats).some((s) => s.maxFate >= 10) },
  { id: 'pages', name: '書頁收集者', desc: '收集全部 7 張書頁。', check: (m) => m.pages.length >= 7 },
  { id: 'souls10', name: '魂魄獵人', desc: '收集 10 種魂魄。', check: (m) => Object.keys(m.souls).length >= 10 },
  { id: 'souls_all', name: '萬魂圖鑑', desc: '收集所有魂魄。', check: (m) => Object.keys(m.souls).length >= Object.values(ENEMIES).filter((e) => e.soul).length },
  { id: 'breaks100', name: '破陣者', desc: '累計使敵人破防 100 次。', check: (m) => m.totals.breaks >= 100 },
  { id: 'hit50', name: '一擊必殺', desc: '單次攻擊造成 50 點以上傷害。', run: (r) => r.stats.maxHit >= 50 },
  { id: 'hit120', name: '天崩地裂', desc: '單次攻擊造成 120 點以上傷害。', run: (r) => r.stats.maxHit >= 120 },
  { id: 'combo12', name: '連擊之王', desc: '一回合打出 12 張牌。', run: (r) => r.stats.maxCombo >= 12 },
  { id: 'react5', name: '元素交響曲', desc: '一回合觸發 5 次元素反應。', run: (r) => r.stats.maxTurnReactions >= 5 },
  { id: 'ember12', name: '餘燼滿盈', desc: '同時擁有 12 層餘燼。', run: (r) => r.stats.maxEmber >= 12 },
  { id: 'bleed40', name: '血流成河', desc: '一場戰鬥中施加 40 層以上出血。', run: (r) => r.stats.bleedApplied >= 40 },
  { id: 'rich', name: '暴發戶', desc: '同時持有 500 金幣。', run: (r) => r.gold >= 500 },
  { id: 'lowhp', name: '九死一生', desc: '以 5 點以下生命擊敗首領。', run: (r) => r.stats.lowHpBoss },
  { id: 'nodmg', name: '毫髮無傷', desc: '不受任何傷害擊敗首領。', run: (r) => r.stats.noDamageBoss > 0 },
  { id: 'slim', name: '精簡主義', desc: '牌組不超過 12 張時擊敗吞日龍。', run: (r, outcome) => outcome !== 'lose' && r.deck.length <= 12 },
];

export function checkAchievements(meta, run, outcome) {
  const got = [];
  for (const a of ACHIEVEMENTS) {
    if (meta.achievements[a.id]) continue;
    let ok = false;
    if (a.check) ok = a.check(meta);
    else if (a.run && run) ok = !!a.run(run, outcome);
    if (ok) { meta.achievements[a.id] = Date.now(); got.push(a); }
  }
  return got;
}

// ---------- 冒險結算 ----------
export function finishRun(meta, run, outcome, score) {
  const res = { xpBefore: meta.xp, levelBefore: meta.level, unlocks: [], heroUnlocks: [], fateUnlocked: false };
  meta.runs++;
  const hs = heroStat(meta, run.hero);
  hs.runs++;
  hs.bestFloor = Math.max(hs.bestFloor, (run.act - 1) * 16 + Math.max(0, run.floor + 1));
  if (outcome === 'lose') meta.deaths++;
  if (outcome === 'win' || outcome === 'true') {
    meta.wins++;
    hs.wins++;
    hs.maxFate = Math.max(hs.maxFate, run.fate);
    if (run.fate >= meta.fateMax && meta.fateMax < 10) { meta.fateMax = run.fate + 1; res.fateUnlocked = true; }
  }
  if (outcome === 'true') meta.trueWins++;
  meta.bestAct = Math.max(meta.bestAct, run.act);
  meta.totals.breaks += run.stats.breaks;
  meta.totals.reactions += run.stats.reactions;
  meta.totals.kills += run.stats.kills;
  meta.totals.cardsPlayed += run.stats.cardsPlayed;
  meta.xp += score;
  const newLevel = levelFromXp(meta.xp);
  for (const u of UNLOCKS) if (u.level > meta.level && u.level <= newLevel) res.unlocks.push(u);
  meta.level = newLevel;
  if (!meta.heroes.mage) { meta.heroes.mage = true; res.heroUnlocks.push('mage'); }
  if (!meta.heroes.rogue && meta.bossKills.act1 >= 1) { meta.heroes.rogue = true; res.heroUnlocks.push('rogue'); }
  res.achievements = checkAchievements(meta, run, outcome);
  return res;
}

// ---------- 存檔 ----------
const KEYS = { meta: 'yongye-meta-v1', run: 'yongye-run-v1', settings: 'yongye-settings-v1' };
function load(key) {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch { return null; }
}
function store(key, v) {
  try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* 忽略 */ }
}
export function loadMeta() {
  const m = load(KEYS.meta);
  const d = defaultMeta();
  if (!m) return d;
  const merged = { ...d, ...m };
  for (const k of ['heroes', 'bossKills', 'seen', 'totals']) merged[k] = { ...d[k], ...(m[k] || {}) };
  return merged;
}
export const saveMeta = (m) => store(KEYS.meta, m);
export const loadRun = () => load(KEYS.run);
export const saveRun = (r) => store(KEYS.run, r);
export const clearRun = () => store(KEYS.run, null);
export const loadSettings = () => ({ music: 0.5, sfx: 0.7, speed: 1, shake: true, ...(load(KEYS.settings) || {}) });
export const saveSettings = (s) => store(KEYS.settings, s);
export function exportSave(meta) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(meta))));
}
export function importSave(str) {
  const m = JSON.parse(decodeURIComponent(escape(atob(str.trim()))));
  if (!m || typeof m !== 'object' || !m.heroes) throw new Error('存檔格式錯誤');
  return m;
}
export function resetAll() {
  store(KEYS.meta, null);
  store(KEYS.run, null);
}
export function unlockFilterFor(meta) {
  return {
    cards: (d) => isCardUnlocked(meta, d),
    relics: (d) => isRelicUnlocked(meta, d),
    potions: (d) => isPotionUnlocked(meta, POTIONS[d.id] || d),
  };
}
export { RELICS };
