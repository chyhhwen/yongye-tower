// 英雄
export const HEROES = {
  knight: {
    id: 'knight', name: '蕾娜', title: '餘燼騎士', hp: 88, gold: 99, relic: 'embercrest', color: 'red', sprite: 'knight',
    deck: ['k_strike', 'k_strike', 'k_strike', 'k_strike', 'k_strike', 'k_guard', 'k_guard', 'k_guard', 'k_guard', 'k_ashslash'],
    potion: 'p_ember',
    blurb: '破曉騎士團最後的騎士。劍中封存著一點不肯熄滅的火。',
    mechanic: '以護甲擋下攻擊來累積「餘燼」，再一口氣燃盡，打出毀滅性的重擊。擅長灼燒、防守反擊與破防。',
    style: '穩健・重擊・防守反擊',
  },
  mage: {
    id: 'mage', name: '米洛', title: '星語學徒', hp: 66, gold: 99, relic: 'starchart', color: 'blue', sprite: 'mage',
    deck: ['m_spark', 'm_spark', 'm_frost', 'm_frost', 'm_zap', 'm_starshield', 'm_starshield', 'm_starshield', 'm_starshield', 'm_triorb'],
    potion: 'p_arcana',
    blurb: '觀星台的見習法師。老師走進黑塔後就沒有回來。',
    mechanic: '火、冰、雷三種元素印記相遇時觸發「元素反應」：融爆、超導、過載。排好出牌順序，連鎖爆炸！',
    style: '連鎖・爆發・控場',
    unlock: '完成第一次冒險後解鎖',
  },
  rogue: {
    id: 'rogue', name: '綺拉', title: '影舞者', hp: 70, gold: 99, relic: 'shadowcloak', color: 'purple', sprite: 'rogue',
    deck: ['r_stab', 'r_stab', 'r_stab', 'r_stab', 'r_stab', 'r_evade', 'r_evade', 'r_evade', 'r_evade', 'r_rend'],
    potion: 'p_knives',
    blurb: '自稱要「偷走太陽」的盜賊。好像早就認識說書人。',
    mechanic: '大量 0 費飛刀與「連擊」構成刀刃風暴；多段攻擊最容易破防，配合「出血」讓敵人流乾。',
    style: '高速・連擊・出血',
    unlock: '首次擊敗第一幕首領後解鎖',
  },
};
export const HERO_ORDER = ['knight', 'mage', 'rogue'];
