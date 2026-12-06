// 測試用捷徑（網址加上 ?dev=畫面名稱）。不會寫入存檔。
import { newRun, startAct, genShop, genRewards, rollRelicTiered, addCard, addRelic, addPotion } from './game/run.js';
import { enterNode } from './game/flow.js';
import { availableNodes } from './game/map.js';
import { defaultMeta, levelFromXp } from './game/meta.js';
import { PROLOGUE, BEATS } from './data/story.js';
import { playDialog } from './ui/widgets.js';
import * as RunUI from './ui/screens/runscreens.js';
import { TRUE_ENDING } from './data/story.js';
import { screenEl } from './ui/dom.js';

export async function devStart(app, dev, p) {
  const list = (k) => (p.get(k) ? p.get(k).split(',').filter(Boolean) : []);
  if (p.get('meta') === 'full') {
    const m = defaultMeta();
    m.xp = 6000; m.level = levelFromXp(m.xp); m.seenPrologue = true; m.tutorialDone = true;
    m.heroes = { knight: true, mage: true, rogue: true };
    m.fateMax = 10; m.pages = [1, 2, 3, 4, 5]; m.runs = 12; m.wins = 2;
    for (const b of BEATS) m.beatsDone[b.id] = true;
    app.meta = m;
  } else if (p.get('meta') === 'new') {
    app.meta = defaultMeta();
  } else {
    app.meta.tutorialDone = !p.has('tutorial');
    app.meta.seenPrologue = true;
  }
  app.applyUnlocks();
  if (['title', 'hub', 'select', 'collection'].includes(dev)) return app.go(dev);
  if (dev === 'dialog') { await app.go('hub'); return playDialog(PROLOGUE); }

  const hero = p.get('hero') || 'knight';
  const run = newRun({ hero, fate: +(p.get('fate') || 0), seed: p.get('seed') || 'dev-seed', level: app.meta.level });
  app.run = run;
  const act = +(p.get('act') || 1);
  if (act > 1) startAct(run, act);
  for (const id of list('deck')) addCard(run, id, p.has('up'));
  for (const id of list('relics')) addRelic(run, id);
  for (const id of list('potions')) addPotion(run, id);
  if (p.get('gold')) run.gold = +p.get('gold');
  if (p.get('hp')) run.hp = +p.get('hp');
  const floor = +(p.get('floor') || -1);
  for (let f = 0; f <= floor; f++) { const av = availableNodes(run); if (!av.length) break; enterNode(run, av[0]); }
  run.phase = 'map';
  switch (dev) {
    case 'combat': {
      const ids = list('ids').length ? list('ids') : ['slime', 'slime'];
      run.phase = 'combat';
      run.pending = { ids, kind: p.get('kind') || 'normal' };
      return app.go('combat', run.pending);
    }
    case 'map': return app.go('map', { actIntro: p.has('intro') });
    case 'shop': run.phase = 'shop'; run.shop = genShop(run); return app.go('shop');
    case 'rest': run.phase = 'rest'; return app.go('rest');
    case 'event': run.phase = 'event'; run.pending = { event: p.get('id') || 'fairyring' }; return app.go('event');
    case 'reward': {
      run.phase = 'reward';
      const kind = p.get('kind') || 'elite';
      run.rewards = genRewards(run, kind, null);
      if (p.get('soul')) { const r = run.rewards.find((x) => x.type === 'cards'); if (r) r.soul = p.get('soul'); }
      return app.go('reward');
    }
    case 'treasure': run.phase = 'treasure'; run.pending = { relic: rollRelicTiered(run), gold: 30, opened: false }; return app.go('treasure');
    case 'blessing': run.phase = 'blessing'; return app.go('blessing');
    case 'summary': {
      Object.assign(run.stats, { floors: 30, kills: 41, elites: 3, bosses: 2, breaks: 17, reactions: 9, maxCombo: 7, maxHit: 58 });
      run.act = 2;
      run.floor = 13;
      return app.endRun(p.get('outcome') || 'lose', list('killer').length ? list('killer') : ['deathknight']);
    }
    case 'sunrise': return RunUI.sunrise(app, screenEl(), TRUE_ENDING);
    default: return app.go('map');
  }
}
