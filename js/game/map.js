import { RNG } from '../engine/rng.js';

export const FLOORS = 15;
export const LANES = 7;
export const NODE_NAMES = { monster: '戰鬥', elite: '精英', event: '奇遇', rest: '營火', shop: '商店', treasure: '寶箱', boss: '首領' };

function crosses(edges, a, b) {
  for (const [c, d] of edges) {
    if ((a < c && b > d) || (a > c && b < d)) return true;
  }
  return false;
}

export function generateMap(seed, act, fate = 0) {
  const rng = new RNG(`${seed}|map|${act}`);
  const nodes = {};
  const id = (f, l) => `${f}_${l}`;
  if (act === 4) {
    nodes['0_3'] = { id: '0_3', f: 0, l: 3, type: 'rest', next: ['boss'], jx: 0, jy: 0 };
    nodes.boss = { id: 'boss', f: FLOORS, l: 3, type: 'boss', next: [], jx: 0, jy: 0 };
    return { act, nodes, boss: 'boss' };
  }
  const edgesByFloor = Array.from({ length: FLOORS }, () => []);
  const starts = [];
  for (let p = 0; p < 6; p++) {
    let l = rng.int(LANES);
    if (p === 1) { let tries = 0; while (l === starts[0] && tries++ < 20) l = rng.int(LANES); }
    starts.push(l);
    for (let f = 0; f < FLOORS; f++) {
      const key = id(f, l);
      if (!nodes[key]) nodes[key] = { id: key, f, l, type: null, next: [], jx: rng.range(-4, 4), jy: rng.range(-5, 5) };
      if (f === FLOORS - 1) {
        if (!nodes[key].next.includes('boss')) nodes[key].next.push('boss');
        break;
      }
      const opts = rng.shuffle([l - 1, l, l + 1].filter((x) => x >= 0 && x < LANES));
      let nl = opts.find((x) => !crosses(edgesByFloor[f], l, x));
      if (nl === undefined) nl = l;
      if (!edgesByFloor[f].some(([a, b]) => a === l && b === nl)) edgesByFloor[f].push([l, nl]);
      const nk = id(f + 1, nl);
      if (!nodes[key].next.includes(nk)) nodes[key].next.push(nk);
      l = nl;
    }
  }
  nodes.boss = { id: 'boss', f: FLOORS, l: 3, type: 'boss', next: [], jx: 0, jy: 0 };

  // 父節點
  const parents = {};
  for (const n of Object.values(nodes)) for (const k of n.next) (parents[k] = parents[k] || []).push(n.id);

  const eliteW = fate >= 2 ? 26 : 16;
  const byFloor = (f) => Object.values(nodes).filter((n) => n.f === f).sort((a, b) => a.l - b.l);
  for (let f = 0; f < FLOORS; f++) {
    for (const n of byFloor(f)) {
      if (f === 0) { n.type = 'monster'; continue; }
      if (f === 8) { n.type = 'treasure'; continue; }
      if (f === FLOORS - 1) { n.type = 'rest'; continue; }
      const parentTypes = (parents[n.id] || []).map((p) => nodes[p].type);
      const siblingTypes = [];
      for (const p of parents[n.id] || []) for (const s of nodes[p].next) if (s !== n.id && nodes[s] && nodes[s].type) siblingTypes.push(nodes[s].type);
      let entries = [['monster', 45], ['event', 22]];
      if (f >= 5) entries.push(['elite', eliteW]);
      if (f >= 5 && f !== FLOORS - 2) entries.push(['rest', 12]);
      if (f >= 3) entries.push(['shop', 6]);
      entries = entries.filter(([t]) => {
        if (['elite', 'rest', 'shop'].includes(t) && parentTypes.includes(t)) return false;
        if (t !== 'monster' && siblingTypes.includes(t)) return false;
        return true;
      });
      if (!entries.length) entries = [['monster', 1]];
      n.type = rng.weighted(entries);
    }
  }
  return { act, nodes, boss: 'boss' };
}

export function availableNodes(run) {
  const map = run.map;
  if (!run.pos) return Object.values(map.nodes).filter((n) => n.f === 0).map((n) => n.id);
  const cur = map.nodes[run.pos];
  return cur ? cur.next.slice() : [];
}
