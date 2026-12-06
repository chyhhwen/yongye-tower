// 調色盤：一個字元對應一種顏色（'.' 為透明）
export const PAL = {
  k: '#181425', K: '#262b44', n: '#3a4466', g: '#5a6988', G: '#8b9bb4', l: '#c0cbdc', w: '#ffffff',
  r: '#e43b44', R: '#a22633', p: '#ff0044', o: '#f77622', y: '#feae34', Y: '#fee761',
  f: '#63c74d', F: '#3e8948', d: '#265c42', D: '#193c3e',
  b: '#124e89', B: '#0099db', c: '#2ce8f5', m: '#68386c', M: '#b55088', s: '#f6757a',
  e: '#e8b796', E: '#c28569', t: '#ead4aa', T: '#e4a672', u: '#b86f50', U: '#733e39', v: '#3e2731', x: '#be4a2f', X: '#d77643',
};

// 由暗到亮的色階（造型著色用）
export const RAMPS = {
  grey: ['n', 'g', 'G', 'l'],
  steel: ['K', 'g', 'G', 'l'],
  white: ['g', 'G', 'l', 'w'],
  bone: ['g', 'G', 'l', 'w'],
  dark: ['k', 'K', 'n', 'g'],
  shadow: ['k', 'k', 'K', 'n'],
  red: ['v', 'R', 'r', 's'],
  blood: ['v', 'R', 'R', 'r'],
  orange: ['x', 'o', 'y', 'Y'],
  fire: ['R', 'o', 'y', 'Y'],
  gold: ['U', 'u', 'y', 'Y'],
  yellow: ['u', 'y', 'Y', 'w'],
  green: ['D', 'd', 'F', 'f'],
  leaf: ['d', 'F', 'f', 'Y'],
  moss: ['D', 'd', 'F', 'F'],
  blue: ['K', 'b', 'B', 'c'],
  navy: ['k', 'K', 'b', 'B'],
  cyan: ['b', 'B', 'c', 'w'],
  ice: ['B', 'c', 'l', 'w'],
  purple: ['v', 'm', 'M', 's'],
  violet: ['k', 'v', 'm', 'M'],
  pink: ['m', 'M', 's', 't'],
  brown: ['v', 'U', 'u', 'T'],
  wood: ['v', 'U', 'U', 'u'],
  skin: ['U', 'E', 'e', 't'],
  sand: ['u', 'T', 't', 'w'],
  stone: ['K', 'n', 'g', 'G'],
  night: ['k', 'K', 'K', 'n'],
};

const cache = {};
export function rgb(ch) {
  if (cache[ch]) return cache[ch];
  const h = PAL[ch];
  if (!h) return null;
  const v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  cache[ch] = v;
  return v;
}
export const hex = (ch) => PAL[ch] || ch;
